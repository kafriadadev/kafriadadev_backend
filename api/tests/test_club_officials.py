"""Jersey numbers and club officials (CEO minutes 7.2, 7.3).

What must hold: a number belongs to one active player in a team, only an active player
gets one, a club only ever numbers its own players and lists its own officials, and a
removed official stays on record instead of being deleted.
"""

from __future__ import annotations

import os
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from kafriada.contexts.access import service as access
from kafriada.main import create_app
from tests._access_helpers import audit_actions, bearer, make_user, sql
from tests._payment_helpers import new_athlete
from tests.test_club_roster import invite, join, new_club, roster_id

pytestmark = [
    pytest.mark.db,
    pytest.mark.skipif(not os.environ.get("DATABASE_URL_APP"), reason="needs DATABASE_URL_APP"),
]


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(create_app())


@pytest.fixture(scope="module")
def root() -> dict[str, str]:
    uid, _ = make_user("Officials approver", grants=[("super_admin", "global", None)])
    return bearer(access.issue_session(uid, method="test").token)


def jersey(client: TestClient, headers: dict[str, str], club: str, roster: str, number: object):  # type: ignore[no-untyped-def]
    return client.put(f"/v1/clubs/{club}/roster/{roster}/jersey", headers=headers, json={"jersey_no": number})


def dashboard(client: TestClient, headers: dict[str, str], club: str) -> dict:  # type: ignore[type-arg]
    got = client.get(f"/v1/clubs/{club}", headers=headers)
    assert got.status_code == 200, got.text
    return dict(got.json())


# -- jersey numbers -----------------------------------------------------------
def test_a_number_goes_to_one_active_player_and_shows_on_the_roster(client: TestClient, root: dict[str, str]) -> None:
    admin, club = new_club(client, root)
    first, second = new_athlete("Number one"), new_athlete("Number two")
    join(client, admin, club, first)
    join(client, admin, club, second)
    r1, r2 = roster_id(club, first), roster_id(club, second)

    assert jersey(client, admin.headers, club, r1, 9).status_code == 204
    taken = jersey(client, admin.headers, club, r2, 9)
    assert taken.status_code == 409
    assert taken.json()["error"]["message"]["field"] == "jersey_no"
    assert jersey(client, admin.headers, club, r2, 10).status_code == 204

    numbers = {row["kuid"]: row["jersey_no"] for row in dashboard(client, admin.headers, club)["roster"]}
    assert numbers == {first.kuid: 9, second.kuid: 10}
    assert "club.jersey_set" in audit_actions(club)

    # Clearing frees the number for someone else.
    assert jersey(client, admin.headers, club, r1, None).status_code == 204
    assert jersey(client, admin.headers, club, r2, 9).status_code == 204


def test_out_of_range_numbers_and_loose_types_are_refused(client: TestClient, root: dict[str, str]) -> None:
    admin, club = new_club(client, root)
    player = new_athlete("Range")
    join(client, admin, club, player)
    r = roster_id(club, player)
    for bad in (0, 100, -1, "7", 7.5, True):
        assert jersey(client, admin.headers, club, r, bad).status_code == 422, bad


def test_an_invited_player_gets_no_number(client: TestClient, root: dict[str, str]) -> None:
    admin, club = new_club(client, root)
    player = new_athlete("Not yet")
    assert invite(client, admin, club, player).status_code == 204
    assert jersey(client, admin.headers, club, roster_id(club, player), 4).status_code == 404


def test_a_club_cannot_number_another_clubs_player(client: TestClient, root: dict[str, str]) -> None:
    admin_a, club_a = new_club(client, root)
    admin_b, club_b = new_club(client, root)
    player = new_athlete("Elsewhere")
    join(client, admin_b, club_b, player)
    theirs = roster_id(club_b, player)
    # The path names club A, which admin A runs; the roster row is club B's.
    assert jersey(client, admin_a.headers, club_a, theirs, 5).status_code == 404
    # And admin A cannot use club B's path at all.
    assert jersey(client, admin_a.headers, club_b, theirs, 5).status_code == 403
    assert sql("SELECT jersey_no FROM identity.roster_members WHERE id = :r", r=theirs)[0]["jersey_no"] is None


def test_a_number_held_by_a_released_player_is_free_again(client: TestClient, root: dict[str, str]) -> None:
    admin, club = new_club(client, root)
    leaving, arriving = new_athlete("Leaving"), new_athlete("Arriving")
    join(client, admin, club, leaving)
    join(client, admin, club, arriving)
    assert jersey(client, admin.headers, club, roster_id(club, leaving), 7).status_code == 204
    gone = client.delete(f"/v1/clubs/{club}/roster/{roster_id(club, leaving)}", headers=admin.headers)
    assert gone.status_code == 204
    assert jersey(client, admin.headers, club, roster_id(club, arriving), 7).status_code == 204


# -- officials ----------------------------------------------------------------
def test_officials_are_listed_in_role_order_and_removal_keeps_the_record(
    client: TestClient, root: dict[str, str]
) -> None:
    admin, club = new_club(client, root)
    add = lambda body: client.post(f"/v1/clubs/{club}/officials", headers=admin.headers, json=body)  # noqa: E731
    coach = add({"full_name": "  Musa   Abdullahi ", "role": "head_coach"})
    assert coach.status_code == 201, coach.text
    assert add({"full_name": "Hauwa Sani", "role": "chairman"}).status_code == 201
    assert add({"full_name": "Kabiru Lawan", "role": "other", "title": "Kit manager"}).status_code == 201

    listed = dashboard(client, admin.headers, club)["officials"]
    assert [(o["full_name"], o["role"], o["title"]) for o in listed] == [
        ("Hauwa Sani", "chairman", None),
        ("Musa Abdullahi", "head_coach", None),
        ("Kabiru Lawan", "other", "Kit manager"),
    ]

    official = coach.json()["official_id"]
    assert client.delete(f"/v1/clubs/{club}/officials/{official}", headers=admin.headers).status_code == 204
    assert client.delete(f"/v1/clubs/{club}/officials/{official}", headers=admin.headers).status_code == 404
    assert [o["full_name"] for o in dashboard(client, admin.headers, club)["officials"]] == ["Hauwa Sani", "Kabiru Lawan"]
    (row,) = sql("SELECT removed_at IS NOT NULL AS gone FROM identity.club_officials WHERE id = :o", o=official)
    assert row["gone"] is True
    assert {"club.official_added", "club.official_removed"} <= set(audit_actions(club))


def test_official_input_is_checked(client: TestClient, root: dict[str, str]) -> None:
    admin, club = new_club(client, root)
    add = lambda body: client.post(f"/v1/clubs/{club}/officials", headers=admin.headers, json=body)  # noqa: E731
    assert add({"full_name": "A", "role": "chairman"}).json()["error"]["message"]["field"] == "full_name"
    assert add({"full_name": "Ali Musa", "role": "president"}).json()["error"]["message"]["field"] == "role"
    assert add({"full_name": "Ali Musa", "role": "other"}).json()["error"]["message"]["field"] == "title"
    # A title on a named role is dropped, not stored.
    made = add({"full_name": "Ali Musa", "role": "secretary", "title": "General secretary"})
    assert made.status_code == 201
    (row,) = sql("SELECT title FROM identity.club_officials WHERE id = :o", o=made.json()["official_id"])
    assert row["title"] is None


def test_a_club_cannot_touch_another_clubs_officials(client: TestClient, root: dict[str, str]) -> None:
    admin_a, club_a = new_club(client, root)
    admin_b, club_b = new_club(client, root)
    theirs = client.post(
        f"/v1/clubs/{club_b}/officials", headers=admin_b.headers, json={"full_name": "Their Chair", "role": "chairman"}
    ).json()["official_id"]
    assert client.delete(f"/v1/clubs/{club_a}/officials/{theirs}", headers=admin_a.headers).status_code == 404
    assert client.delete(f"/v1/clubs/{club_b}/officials/{theirs}", headers=admin_a.headers).status_code == 403
    assert client.post(
        f"/v1/clubs/{club_b}/officials", headers=admin_a.headers, json={"full_name": "Intruder", "role": "secretary"}
    ).status_code == 403
    assert client.delete(f"/v1/clubs/{club_a}/officials/{uuid4()}", headers=admin_a.headers).status_code == 404
    assert [o["full_name"] for o in dashboard(client, admin_b.headers, club_b)["officials"]] == ["Their Chair"]


def test_officials_cannot_be_deleted_by_the_app_role() -> None:
    with pytest.raises(Exception, match="permission denied"):
        sql("DELETE FROM identity.club_officials WHERE false")
