"""Athlete stages two and three: stage two's career history and awards, and stage three's
identity document, queue and decision.

* **The athlete** (``verification.submit_self``) saves their details, opens a slot for
  their document (the bytes then go through ``/verification/uploads/{id}/content`` and
  ``.../confirm``, the same as the photo) and reads where stage three stands. Payment is
  ``POST /v1/payments`` with ``purpose: stage3_athlete``.
* **A reviewer** (``verification.review``, scoped to an LGA) sees that LGA's queue, never
  their own record, and approves with the assessment figures or rejects with a reason.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request, Response, status
from pydantic import BaseModel, Field

from kafriada.api.client import client_ip
from kafriada.api.client import request_id as header_request_id
from kafriada.api.security import Public, Requires, current_principal
from kafriada.api.throttle import Throttle
from kafriada.api.v1.verification import NOT_FOUND, UploadResponse, _media_refused
from kafriada.clock import age_on
from kafriada.contexts.media import service as media
from kafriada.contexts.verification import service, stage3

router = APIRouter(tags=["verification"])


def _detail(message: str, field: str | None = None) -> dict[str, str | None]:
    return {"message": message, "field": field}


def _refused(exc: service.Refused | stage3.Refused) -> HTTPException:
    field = getattr(exc, "field", None)
    if exc.code in ("invalid", "metrics", "reason") or field:
        return HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=_detail(exc.message, field))
    code = status.HTTP_404_NOT_FOUND if exc.code == "no_athlete" else status.HTTP_409_CONFLICT
    return HTTPException(code, detail=_detail(exc.message))


# ---------------------------------------------------------------------------
# Stage two's career history and awards
# ---------------------------------------------------------------------------
class StageTwoDetailsResponse(BaseModel):
    career_history: str | None
    awards: str | None
    editable: bool


class StageTwoDetailsRequest(BaseModel):
    career_history: str = Field(max_length=service.MAX_HISTORY_CHARS + 100)
    awards: str = Field(default="", max_length=service.MAX_AWARDS_CHARS + 100)


@router.get(
    "/verification/details",
    response_model=StageTwoDetailsResponse,
    dependencies=[Requires("verification.submit_self")],
    summary="The caller's career history and awards, for stage two",
)
def my_stage_two_details(request: Request) -> StageTwoDetailsResponse:
    found = service.stage_two_details(current_principal(request).user_id)
    if found is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=_detail("No athlete record."))
    return StageTwoDetailsResponse(
        career_history=found.career_history, awards=found.awards, editable=found.editable
    )


@router.put(
    "/verification/details",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("verification.submit_self")],
    summary="Save the caller's career history and awards",
)
def save_stage_two_details(body: StageTwoDetailsRequest, request: Request) -> Response:
    try:
        service.save_stage_two_details(current_principal(request).user_id, body.career_history, body.awards)
    except service.Refused as exc:
        raise _refused(exc) from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Stage three, the athlete
# ---------------------------------------------------------------------------
class StageThreeResponse(BaseModel):
    state: str
    eligible: bool
    document: str | None
    reason: str | None
    price_kobo: int
    paid: bool
    ready_to_pay: bool
    submitted_at: datetime | None


class DocumentRequest(BaseModel):
    content_type: str = Field(min_length=1, max_length=100)
    size_bytes: int


@router.get(
    "/verification/stage-three",
    response_model=StageThreeResponse,
    dependencies=[Requires("verification.submit_self")],
    summary="Where the caller's stage-three request stands",
)
def my_stage_three(request: Request) -> StageThreeResponse:
    found = stage3.overview(current_principal(request).user_id)
    if found is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=_detail("No athlete record."))
    return StageThreeResponse(**{f: getattr(found, f) for f in StageThreeResponse.model_fields})


@router.post(
    "/verification/stage-three/document",
    response_model=UploadResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Requires("verification.submit_self"), Throttle("media_upload")],
    summary="Open a slot for the caller's identity document",
)
def open_stage_three_document(body: DocumentRequest, request: Request) -> UploadResponse:
    try:
        slot = stage3.begin_document(current_principal(request).user_id, body.content_type, body.size_bytes)
    except stage3.Refused as exc:
        raise _refused(exc) from None
    except media.MediaRefused as exc:
        raise _media_refused(exc) from None
    return UploadResponse(media_id=slot.media_id, upload_url=slot.upload_url)


@router.post(
    "/verification/stage-three/resubmit",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Requires("verification.submit_self")],
    summary="Send a rejected stage-three request back for review — no new payment",
)
def resubmit_stage_three(request: Request) -> Response:
    try:
        stage3.resubmit(current_principal(request).user_id)
    except stage3.Refused as exc:
        raise _refused(exc) from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Stage three, the reviewer
# ---------------------------------------------------------------------------
class MetricResponse(BaseModel):
    key: str
    label: str
    unit: str
    low: str
    high: str


class StageThreeQueueItem(BaseModel):
    request_id: UUID
    kuid: str
    full_name: str
    submitted_at: datetime


class StageThreeCaseResponse(BaseModel):
    request_id: UUID
    kuid: str
    full_name: str
    age: int
    status: str
    submitted_at: datetime | None
    measures: list[MetricResponse]


class ApproveRequest(BaseModel):
    metrics: dict[str, str | None]


class RejectRequest(BaseModel):
    reason: str = Field(min_length=1, max_length=stage3.MAX_REASON_CHARS)


class DecisionResponse(BaseModel):
    outcome: str


def _measures() -> list[MetricResponse]:
    return [
        MetricResponse(key=k, label=label, unit=unit, low=str(low), high=str(high))
        for k, (label, unit, low, high) in stage3.METRICS.items()
    ]


@router.get(
    "/lgas/{lga_id}/stage-three/queue",
    response_model=list[StageThreeQueueItem],
    dependencies=[Requires("verification.review", scope="lga")],
    summary="Stage-three requests waiting in one LGA, oldest first",
)
def stage_three_queue(lga_id: str, request: Request) -> list[StageThreeQueueItem]:
    return [
        StageThreeQueueItem(request_id=i.request_id, kuid=i.kuid, full_name=i.full_name, submitted_at=i.submitted_at)
        for i in stage3.queue(current_principal(request), lga_id)
    ]


@router.get(
    "/lgas/{lga_id}/stage-three/{request_id}",
    response_model=StageThreeCaseResponse,
    dependencies=[Requires("verification.review", scope="lga")],
    summary="One stage-three case, and the assessment measures to record",
)
def stage_three_case(lga_id: str, request_id: UUID, request: Request) -> StageThreeCaseResponse:
    try:
        found = stage3.case(current_principal(request), lga_id, request_id)
    except stage3.NotFound:
        raise NOT_FOUND from None
    return StageThreeCaseResponse(
        request_id=found.request_id, kuid=found.kuid, full_name=found.full_name,
        age=age_on(found.date_of_birth),  # type: ignore[arg-type]
        status=found.status, submitted_at=found.submitted_at, measures=_measures(),
    )


@router.get(
    "/lgas/{lga_id}/stage-three/{request_id}/document",
    dependencies=[Requires("verification.review", scope="lga")],
    response_class=Response,
    summary="The safe copy of the identity document being decided on",
)
def stage_three_document(lga_id: str, request_id: UUID, request: Request) -> Response:
    try:
        data = stage3.document(current_principal(request), lga_id, request_id)
    except stage3.NotFound:
        raise NOT_FOUND from None
    return Response(
        content=data,
        media_type="image/jpeg",
        # An identity document must not sit in a shared cache or a proxy.
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )


@router.post(
    "/lgas/{lga_id}/stage-three/{request_id}/approve",
    response_model=DecisionResponse,
    dependencies=[Requires("verification.review", scope="lga")],
    summary="Approve with the assessment figures: the athlete is verified",
)
def approve_stage_three(lga_id: str, request_id: UUID, body: ApproveRequest, request: Request) -> DecisionResponse:
    try:
        stage3.approve(
            current_principal(request), lga_id, request_id, dict(body.metrics),
            request_ip=client_ip(request), request_id_header=header_request_id(request),
        )
    except stage3.NotFound:
        raise NOT_FOUND from None
    except stage3.Refused as exc:
        raise _refused(exc) from None
    return DecisionResponse(outcome="approved")


@router.post(
    "/lgas/{lga_id}/stage-three/{request_id}/reject",
    response_model=DecisionResponse,
    dependencies=[Requires("verification.review", scope="lga")],
    summary="Reject with a reason the athlete will read verbatim",
)
def reject_stage_three(lga_id: str, request_id: UUID, body: RejectRequest, request: Request) -> DecisionResponse:
    try:
        stage3.reject(
            current_principal(request), lga_id, request_id, body.reason,
            request_ip=client_ip(request), request_id_header=header_request_id(request),
        )
    except stage3.NotFound:
        raise NOT_FOUND from None
    except stage3.Refused as exc:
        raise _refused(exc) from None
    return DecisionResponse(outcome="rejected")


@router.get(
    "/public/assessment-measures",
    response_model=list[MetricResponse],
    dependencies=[Public("the names and units of the stage-three measures; no personal data")],
    summary="Labels and units for the stage-three assessment",
)
def assessment_measures() -> list[MetricResponse]:
    return _measures()
