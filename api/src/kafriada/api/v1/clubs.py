"""Clubs: signing one up or registering one (CLB-01) and reading its dashboard (CLB-02).

A club signs up through the public route, which creates its representative's account
too. Coordinators and administrators may also register one. Reading one is
scoped to that club: ``Requires(..., scope="club")`` reads ``club_id`` from the path
and matches it against the caller's own grants, so an administrator of one club is
refused another's, whatever they type into the address.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field, StrictInt

from kafriada.api.client import client_ip
from kafriada.api.client import request_id as header_request_id
from kafriada.api.security import Public, Requires, current_principal
from kafriada.api.throttle import Throttle
from kafriada.api.v1.athletes import PRIVACY_NOTICE_VERSION
from kafriada.contexts.access import service as access
from kafriada.contexts.clubs import service, signup
from kafriada.contexts.clubs.profile import ClubProfile

router = APIRouter(tags=["clubs"])


def _detail(message: str, field: str | None = None) -> dict[str, str | None]:
    return {"message": message, "field": field}


class ClubProfileIn(BaseModel):
    """The club's record beyond name, sport, area and phone. See contexts/clubs/profile.py."""

    short_name: str = Field(max_length=40)
    type: str = Field(max_length=20)
    category: str | None = Field(default=None, max_length=10)
    age_groups: list[str] = Field(default_factory=list, max_length=5)
    levels: list[str] = Field(default_factory=list, max_length=4)
    formation: str | None = Field(default=None, max_length=60)
    trophies: str | None = Field(default=None, max_length=1000)
    year_founded: StrictInt
    ground_name: str = Field(max_length=200)
    ground_address: str = Field(max_length=300)
    town: str = Field(max_length=100)
    club_email: str = Field(max_length=254)
    official2_name: str = Field(max_length=200)
    official2_role: str = Field(max_length=40)
    official2_phone: str = Field(max_length=30)
    cac_number: str | None = Field(default=None, max_length=60)
    affiliation: str | None = Field(default=None, max_length=200)
    colours: str | None = Field(default=None, max_length=100)
    website: str | None = Field(default=None, max_length=300)

    def to_profile(self) -> ClubProfile:
        data = self.model_dump(include=set(ClubProfileIn.model_fields))
        data["age_groups"] = tuple(data["age_groups"])
        data["levels"] = tuple(data["levels"])
        return ClubProfile(**data)


class RegisterClubRequest(ClubProfileIn):
    name: str = Field(max_length=200)
    sport: str = Field(max_length=40)
    lga_id: str = Field(max_length=40)
    contact_phone: str = Field(max_length=30)
    confirm_duplicate: bool = False


class ClubSignUpRequest(RegisterClubRequest):
    rep_first_name: str = Field(max_length=60)
    rep_surname: str = Field(max_length=60)
    rep_role: str = Field(max_length=40)
    rep_phone: str = Field(max_length=30)
    rep_email: str = Field(max_length=254)
    password: str = Field(max_length=1024)
    accept_privacy_notice: bool


class SignedUpResponse(BaseModel):
    club_id: UUID
    name: str
    # Masked, for the confirm screen's "we sent a code to" line.
    email: str


class RegisteredResponse(BaseModel):
    club_id: UUID
    name: str


class RosterRowOut(BaseModel):
    roster_id: UUID
    full_name: str
    kuid: str
    position: str | None
    state: str
    jersey_no: int | None


class OfficialOut(BaseModel):
    official_id: UUID
    full_name: str
    role: str
    title: str | None


class DashboardResponse(BaseModel):
    club_id: UUID
    name: str
    sport: str
    type: str
    year_founded: int | None
    lga_name: str
    contact_phone: str
    status: str
    verified: bool
    stage: int
    player_limit: int
    players: int
    verified_players: int
    invites_out: int
    roster: list[RosterRowOut]
    officials: list[OfficialOut]
    created_at: datetime
    # The club's full record (see contexts/clubs/profile.py). Fields are null for a
    # club registered before they were asked for.
    profile: dict[str, object] | None = None


@router.post(
    "/clubs",
    response_model=RegisteredResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Requires("club.create"), Throttle("register_club")],
    summary="An administrator registers a club and becomes its administrator",
)
async def register_club(body: RegisterClubRequest, request: Request) -> RegisteredResponse:
    return await _register(body, request, lga_id=body.lga_id)


@router.post(
    "/lgas/{lga_id}/clubs",
    response_model=RegisteredResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Requires("club.create", scope="lga"), Throttle("register_club")],
    summary="A coordinator registers a club in their own LGA",
)
async def register_club_in_lga(
    lga_id: str, body: RegisterClubRequest, request: Request
) -> RegisteredResponse:
    # The area comes from the path the scope check approved, never from the body.
    return await _register(body, request, lga_id=lga_id)


async def _register(body: RegisterClubRequest, request: Request, *, lga_id: str) -> RegisteredResponse:
    principal = current_principal(request)
    try:
        made = await run_in_threadpool(
            service.register_club,
            principal.user_id,
            principal.full_name,
            name=body.name,
            sport=body.sport,
            lga_id=lga_id,
            contact_phone=body.contact_phone,
            profile=body.to_profile(),
            confirm_duplicate=body.confirm_duplicate,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        code = status.HTTP_409_CONFLICT if exc.code == "duplicate" else status.HTTP_422_UNPROCESSABLE_ENTITY
        raise HTTPException(code, detail=_detail(exc.message, exc.field)) from None
    return RegisteredResponse(club_id=made.club_id, name=made.name)


@router.post(
    "/clubs/register",
    response_model=SignedUpResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Public("a club signs up before it has an account"),
        Throttle("register_club"),
    ],
    summary="Sign up a club: the representative's account and the club together",
)
async def sign_up_club(body: ClubSignUpRequest, request: Request) -> SignedUpResponse:
    if not body.accept_privacy_notice:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=_detail("Please confirm the declaration and accept the privacy notice.",
                           "accept_privacy_notice"),
        )
    rep = signup.Representative(
        first_name=body.rep_first_name, surname=body.rep_surname, role=body.rep_role,
        phone=body.rep_phone, email=body.rep_email, password=body.password,
        consent_notice_version=PRIVACY_NOTICE_VERSION,
    )
    try:
        made = await run_in_threadpool(
            signup.sign_up,
            rep,
            name=body.name,
            sport=body.sport,
            lga_id=body.lga_id,
            contact_phone=body.contact_phone,
            profile=body.to_profile(),
            confirm_duplicate=body.confirm_duplicate,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        code = status.HTTP_409_CONFLICT if exc.code == "duplicate" else status.HTTP_422_UNPROCESSABLE_ENTITY
        raise HTTPException(code, detail=_detail(exc.message, exc.field)) from None
    return SignedUpResponse(
        club_id=made.club_id, name=made.name, email=access.mask_email(body.rep_email.strip().lower())
    )


@router.get(
    "/clubs/{club_id}",
    response_model=DashboardResponse,
    dependencies=[Requires("club.read_scoped", scope="club")],
    summary="A club's dashboard: numbers and roster",
)
def club_dashboard(club_id: str) -> DashboardResponse:
    try:
        found = service.dashboard(UUID(club_id))
    except ValueError:
        found = None
    if found is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=_detail("No such club."))
    return DashboardResponse(
        **{f: getattr(found, f) for f in DashboardResponse.model_fields if f not in ("roster", "officials")},
        roster=[RosterRowOut(**{f: getattr(r, f) for f in RosterRowOut.model_fields}) for r in found.roster],
        officials=[OfficialOut(**{f: getattr(o, f) for f in OfficialOut.model_fields}) for o in found.officials],
    )


def _uuid(value: str, message: str) -> UUID:
    try:
        return UUID(value)
    except ValueError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=_detail(message)) from None


def _refuse(exc: service.Refused) -> HTTPException:
    codes = {
        "missing": status.HTTP_404_NOT_FOUND,
        "no_athlete": status.HTTP_404_NOT_FOUND,
        "duplicate": status.HTTP_409_CONFLICT,
        "not_approved": status.HTTP_409_CONFLICT,
        "full": status.HTTP_409_CONFLICT,
    }
    return HTTPException(
        codes.get(exc.code, status.HTTP_422_UNPROCESSABLE_ENTITY),
        detail=_detail(exc.message, exc.field),
    )


class PlayerMatchOut(BaseModel):
    full_name: str
    kuid: str
    position: str | None
    lga_name: str
    verified: bool
    current_club: str | None
    state: str


class InviteRequest(BaseModel):
    kuid: str = Field(max_length=60)


class MembershipOut(BaseModel):
    roster_id: UUID
    club_id: UUID
    club_name: str
    sport: str
    lga_name: str
    verified_club: bool


class MyClubsResponse(BaseModel):
    current: MembershipOut | None
    invitations: list[MembershipOut]


@router.get(
    "/clubs/{club_id}/players/find",
    response_model=PlayerMatchOut,
    dependencies=[Requires("club.manage_roster", scope="club"), Throttle("find_player")],
    summary="Find one athlete by exact KAFRIADA ID or phone number, to invite",
)
def find_player(club_id: str, q: str = "") -> PlayerMatchOut:
    found = service.find_player(_uuid(club_id, "No such club."), q[:60])
    if found is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=_detail("No athlete matches that."))
    return PlayerMatchOut(**{f: getattr(found, f) for f in PlayerMatchOut.model_fields})


@router.post(
    "/clubs/{club_id}/invitations",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("club.manage_roster", scope="club")],
    summary="Invite an athlete to the club; they must accept before they are on the roster",
)
async def invite_player(club_id: str, body: InviteRequest, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.invite_player,
            _uuid(club_id, "No such club."),
            principal.user_id,
            principal.full_name,
            body.kuid,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None


@router.delete(
    "/clubs/{club_id}/roster/{roster_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("club.manage_roster", scope="club")],
    summary="Remove a player from the roster, or withdraw an invitation",
)
async def remove_player(club_id: str, roster_id: str, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.remove_player,
            _uuid(club_id, "No such club."),
            _uuid(roster_id, "That player is not on this club's roster."),
            principal.user_id,
            principal.full_name,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None


class JerseyRequest(BaseModel):
    jersey_no: int | None = Field(default=None, ge=1, le=99, strict=True)


class OfficialRequest(BaseModel):
    full_name: str = Field(max_length=200)
    role: str = Field(max_length=40)
    title: str | None = Field(default=None, max_length=100)


class OfficialAdded(BaseModel):
    official_id: UUID


@router.put(
    "/clubs/{club_id}/roster/{roster_id}/jersey",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("club.manage_roster", scope="club")],
    summary="Give a player a jersey number, or clear it (null)",
)
async def set_jersey(club_id: str, roster_id: str, body: JerseyRequest, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.set_jersey,
            _uuid(club_id, "No such club."),
            _uuid(roster_id, "That player is not on this club's roster."),
            body.jersey_no,
            principal.user_id,
            principal.full_name,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None


@router.post(
    "/clubs/{club_id}/officials",
    status_code=status.HTTP_201_CREATED,
    response_model=OfficialAdded,
    dependencies=[Requires("club.manage_roster", scope="club")],
    summary="List an official: chairman, secretary, team manager, coach, technical director or other",
)
async def add_official(club_id: str, body: OfficialRequest, request: Request) -> OfficialAdded:
    principal = current_principal(request)
    try:
        made = await run_in_threadpool(
            service.add_official,
            _uuid(club_id, "No such club."),
            body.full_name,
            body.role,
            body.title,
            principal.user_id,
            principal.full_name,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None
    return OfficialAdded(official_id=made)


@router.delete(
    "/clubs/{club_id}/officials/{official_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("club.manage_roster", scope="club")],
    summary="Remove an official from the club's list",
)
async def remove_official(club_id: str, official_id: str, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.remove_official,
            _uuid(club_id, "No such club."),
            _uuid(official_id, "That official is not listed for this club."),
            principal.user_id,
            principal.full_name,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None


def _membership(m: service.Membership) -> MembershipOut:
    return MembershipOut(**{f: getattr(m, f) for f in MembershipOut.model_fields})


@router.get(
    "/athletes/me/clubs",
    response_model=MyClubsResponse,
    dependencies=[Requires("athlete.read_self")],
    summary="The caller's current club and the invitations waiting for an answer",
)
def my_clubs(request: Request) -> MyClubsResponse:
    found = service.my_clubs(current_principal(request).user_id)
    return MyClubsResponse(
        current=_membership(found.current) if found.current else None,
        invitations=[_membership(m) for m in found.invitations],
    )


@router.post(
    "/athletes/me/invitations/{roster_id}/accept",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("athlete.update_self")],
    summary="Accept an invitation; any current club membership ends",
)
async def accept_invitation(roster_id: str, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.accept_invitation,
            principal.user_id,
            _uuid(roster_id, "We could not find that invitation."),
            principal.full_name,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None


@router.post(
    "/athletes/me/invitations/{roster_id}/decline",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("athlete.update_self")],
    summary="Decline an invitation",
)
async def decline_invitation(roster_id: str, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.decline_invitation,
            principal.user_id,
            _uuid(roster_id, "We could not find that invitation."),
            principal.full_name,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None


@router.post(
    "/admin/clubs/{club_id}/approve",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("club.approve")],
    summary="Approve a club so it can build a roster",
)
async def approve_club(club_id: str, request: Request) -> None:
    await _set_status(club_id, "approved", request)


@router.post(
    "/admin/clubs/{club_id}/suspend",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("club.approve")],
    summary="Suspend a club",
)
async def suspend_club(club_id: str, request: Request) -> None:
    await _set_status(club_id, "suspended", request)


async def _set_status(club_id: str, new_status: str, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.set_status,
            _uuid(club_id, "No such club."),
            principal.user_id,
            principal.full_name,
            new_status,
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None


class UpdateClubRequest(ClubProfileIn):
    name: str = Field(max_length=200)
    contact_phone: str = Field(max_length=30)


@router.put(
    "/clubs/{club_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("club.manage_roster", scope="club")],
    summary="Edit the club's name, contact number and founding year",
)
async def update_club(club_id: str, body: UpdateClubRequest, request: Request) -> None:
    principal = current_principal(request)
    try:
        await run_in_threadpool(
            service.update_details,
            _uuid(club_id, "No such club."),
            principal.user_id,
            principal.full_name,
            name=body.name,
            contact_phone=body.contact_phone,
            profile=body.to_profile(),
            request_id=header_request_id(request),
            ip_address=client_ip(request),
        )
    except service.Refused as exc:
        raise _refuse(exc) from None
