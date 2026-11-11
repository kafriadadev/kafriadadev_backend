"""Athlete stage three: identity document, payment, assessment, decision.

Stage two must be approved first; nothing reaches a reviewer unpaid or without the
document; the reviewer is the athlete's LGA reviewer and never decides their own record;
approval records the assessment and the public profile shows it; the document is gone
30 days after approval. (Migration 0019.)
"""

from __future__ import annotations

import os
from collections.abc import Iterator
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import DBAPIError

from kafriada.contexts.media import service as media
from kafriada.contexts.payments.rules import Purpose, new_reference
from kafriada.contexts.payments.settlement import settle_charge
from kafriada.db.engine import money_transaction
from kafriada.main import create_app
from tests._access_helpers import sql
from tests._media_helpers import (
    LGA,
    OTHER_LGA,
    athlete_with_files,
    make_jpeg,
    pay,
    request_id_of,
    review_url,
    reviewer,
    use_local_store,
)
from tests._payment_helpers import charge_success_event, new_athlete

pytestmark = [
    pytest.mark.db,
    pytest.mark.skipif(
        not (os.environ.get("DATABASE_URL_APP") and os.environ.get("DATABASE_URL_MONEY")
             and os.environ.get("DATABASE_URL_MIGRATE")),
        reason="needs the app, money and migrate database URLs",
    ),
]

STAGE3_PRICE = 2_500_000
METRICS = {"sprint_30m": "4.6", "vertical_jump": "52", "endurance": "11.5", "accuracy": "78"}


@pytest.fixture(scope="module")
def client() -> Iterator[TestClient]:
    with TestClient(create_app()) as c:
        yield c


@pytest.fixture(autouse=True)
def store(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):  # type: ignore[no-untyped-def]
    return use_local_store(monkeypatch, tmp_path)


def stage_two(client: TestClient, name: str = "Stage"):  # type: ignore[no-untyped-def]
    who = athlete_with_files(client, name)
    pay(who)
    done = client.post(review_url(request_id_of(who)) + "/approve", headers=reviewer().headers)
    assert done.status_code == 200, done.text
    return who


def add_document(client: TestClient, who) -> UUID:  # type: ignore[no-untyped-def]
    data = make_jpeg((600, 400), gps=False)
    slot = client.post(
        "/v1/verification/stage-three/document",
        json={"content_type": "image/jpeg", "size_bytes": len(data)},
        headers=who.headers,
    )
    assert slot.status_code == 201, slot.text
    media_id = slot.json()["media_id"]
    assert client.put(f"/v1/verification/uploads/{media_id}/content", content=data, headers=who.headers).status_code == 204
    assert client.post(f"/v1/verification/uploads/{media_id}/confirm", headers=who.headers).status_code == 204
    return UUID(media_id)


def pay_stage_three(who) -> str:  # type: ignore[no-untyped-def]
    ref = new_reference()
    with money_transaction(reason="test fixture: stage three payment") as session:
        from sqlalchemy import text

        session.execute(
            text("INSERT INTO money.payments (reference, purpose, expected_kobo, paid_by) "
                 "VALUES (:r, :p, :e, :u)"),
            {"r": ref, "p": Purpose.STAGE3_ATHLETE.value, "e": STAGE3_PRICE, "u": who.user_id},
        )
    assert settle_charge(charge_success_event(ref, amount_kobo=STAGE3_PRICE)).outcome.value == "settled"
    return ref


def stage3_request(who) -> UUID:  # type: ignore[no-untyped-def]
    (row,) = sql("SELECT r.id FROM identity.athlete_stage3_requests r JOIN identity.athletes a "
                 "ON a.id = r.athlete_id WHERE a.user_id = :u", u=who.user_id)
    return UUID(str(row["id"]))


def url(request_id: UUID, lga: str = LGA) -> str:
    return f"/v1/lgas/{lga}/stage-three/{request_id}"


def under_review(client: TestClient, name: str = "Three"):  # type: ignore[no-untyped-def]
    who = stage_two(client, name)
    add_document(client, who)
    pay_stage_three(who)
    return who, stage3_request(who)


class TestGettingIn:
    def test_stage_two_comes_first(self, client: TestClient) -> None:
        who = new_athlete("Early")
        assert client.get("/v1/verification/stage-three", headers=who.headers).json()["eligible"] is False
        refused = client.post(
            "/v1/verification/stage-three/document",
            json={"content_type": "image/jpeg", "size_bytes": 100},
            headers=who.headers,
        )
        assert refused.status_code == 409 and "stage two" in refused.text

    def test_payment_needs_the_document_and_settling_moves_it_to_review(self, client: TestClient, monkeypatch) -> None:  # type: ignore[no-untyped-def]
        from kafriada.contexts.payments import service as payments
        from kafriada.contexts.payments.provider import FakeProvider

        monkeypatch.setattr(payments, "build_provider", lambda _s=None: FakeProvider())
        who = stage_two(client, "Payer")
        body = {"purpose": "stage3_athlete"}
        assert client.post("/v1/payments", json=body, headers=who.headers).status_code == 409

        add_document(client, who)
        overview = client.get("/v1/verification/stage-three", headers=who.headers).json()
        assert overview["state"] == "draft" and overview["ready_to_pay"] is True
        assert overview["price_kobo"] == STAGE3_PRICE
        quote = client.get("/v1/payments/quote?purpose=stage3_athlete", headers=who.headers).json()
        assert quote["amount_kobo"] == STAGE3_PRICE
        started = client.post("/v1/payments", json=body, headers=who.headers)
        assert started.status_code == 201 and started.json()["amount_kobo"] == STAGE3_PRICE

        pay_stage_three(who)
        assert client.get("/v1/verification/stage-three", headers=who.headers).json()["state"] == "under_review"

    def test_the_database_refuses_review_without_payment(self, client: TestClient) -> None:
        who = stage_two(client, "Unpaid")
        add_document(client, who)
        with pytest.raises(DBAPIError):
            sql("UPDATE identity.athlete_stage3_requests SET status = 'under_review' WHERE id = :r",
                r=stage3_request(who))


class TestTheReviewer:
    def test_queue_case_and_document_stay_in_the_lga(self, client: TestClient) -> None:
        who, request_id = under_review(client, "Queued")
        boss = reviewer()
        queue = client.get(f"/v1/lgas/{LGA}/stage-three/queue", headers=boss.headers).json()
        assert str(request_id) in [q["request_id"] for q in queue]
        case = client.get(url(request_id), headers=boss.headers).json()
        assert case["kuid"] == who.kuid and len(case["measures"]) >= 3
        served = client.get(url(request_id) + "/document", headers=boss.headers)
        assert served.status_code == 200 and served.headers["cache-control"] == "private, no-store"

        elsewhere = reviewer(OTHER_LGA)
        assert client.get(url(request_id, OTHER_LGA), headers=elsewhere.headers).status_code == 404

    def test_approval_needs_the_assessment_and_shows_it_publicly(self, client: TestClient) -> None:
        who, request_id = under_review(client, "Approved")
        boss = reviewer()
        too_few = client.post(url(request_id) + "/approve", json={"metrics": {"sprint_30m": "4.6"}},
                              headers=boss.headers)
        assert too_few.status_code == 422
        out_of_range = client.post(url(request_id) + "/approve",
                                   json={"metrics": {**METRICS, "sprint_30m": "0.5"}}, headers=boss.headers)
        assert out_of_range.status_code == 422 and out_of_range.json()["error"]["message"]["field"] == "sprint_30m"

        done = client.post(url(request_id) + "/approve", json={"metrics": METRICS}, headers=boss.headers)
        assert done.status_code == 200, done.text
        profile = client.get(f"/v1/public/athletes/{who.kuid}").json()
        assert profile["stage"] == 3 and profile["metrics"]["vertical_jump"] == "52"
        assert profile["career_history"]

    def test_rejection_goes_back_without_paying_again(self, client: TestClient) -> None:
        who, request_id = under_review(client, "Rejected")
        boss = reviewer()
        assert client.post(url(request_id) + "/reject", json={"reason": "Document is blurred."},
                           headers=boss.headers).status_code == 200
        overview = client.get("/v1/verification/stage-three", headers=who.headers).json()
        assert overview["state"] == "rejected" and overview["reason"] == "Document is blurred."
        add_document(client, who)
        assert client.post("/v1/verification/stage-three/resubmit", headers=who.headers).status_code == 204
        assert client.get("/v1/verification/stage-three", headers=who.headers).json()["state"] == "under_review"
        assert client.get(f"/v1/public/athletes/{who.kuid}").json()["stage"] == 2

    def test_a_reviewer_never_decides_their_own_record(self, client: TestClient) -> None:
        who, request_id = under_review(client, "Self")
        sql("INSERT INTO ops.user_roles (user_id, role_code, scope_kind, scope_id, reason) "
            "VALUES (:u, 'lga_coordinator', 'lga', :l, 'test')", u=who.user_id, l=LGA)
        assert client.get(url(request_id), headers=who.headers).status_code == 404
        assert client.post(url(request_id) + "/approve", json={"metrics": METRICS},
                           headers=who.headers).status_code == 404

    def test_decisions_are_append_only(self, client: TestClient) -> None:
        _, request_id = under_review(client, "Ledger")
        client.post(url(request_id) + "/approve", json={"metrics": METRICS}, headers=reviewer().headers)
        with pytest.raises(DBAPIError):
            sql("UPDATE identity.athlete_stage3_decisions SET reason = 'x' WHERE request_id = :r", r=request_id)


class TestPublicStages:
    def test_stage_one_and_two_read_as_such(self, client: TestClient) -> None:
        fresh = new_athlete("One")
        body = client.get(f"/v1/public/athletes/{fresh.kuid}").json()
        assert body["stage"] == 1 and body["career_history"] is None and body["metrics"] is None
        two = stage_two(client, "Two")
        body = client.get(f"/v1/public/athletes/{two.kuid}").json()
        assert body["stage"] == 2 and body["awards"] == "Top scorer 2024" and body["metrics"] is None


class TestTheDocumentDoesNotOutliveItsPurpose:
    def test_removed_thirty_days_after_approval(self, client: TestClient, store) -> None:  # type: ignore[no-untyped-def]
        _, request_id = under_review(client, "Purged")
        client.post(url(request_id) + "/approve", json={"metrics": METRICS}, headers=reviewer().headers)
        (doc,) = sql("SELECT m.id, m.derivative_key FROM identity.media_files m JOIN "
                     "identity.athlete_stage3_requests r ON m.id = r.document_media_id WHERE r.id = :r",
                     r=request_id)

        def backdate(days: int) -> None:
            sql("UPDATE identity.athlete_stage3_requests SET decided_at = now() - make_interval(days => :d) "
                "WHERE id = :r", d=days, r=request_id)

        backdate(29)
        media.purge_expired_documents(store=store)
        assert store.head(str(doc["derivative_key"])) is not None
        backdate(31)
        media.purge_expired_documents(store=store)
        assert store.head(str(doc["derivative_key"])) is None

    def test_a_rejected_request_keeps_its_document(self, client: TestClient, store) -> None:  # type: ignore[no-untyped-def]
        _, request_id = under_review(client, "Kept")
        client.post(url(request_id) + "/reject", json={"reason": "Unclear"}, headers=reviewer().headers)
        sql("UPDATE identity.athlete_stage3_requests SET decided_at = now() - interval '90 days' WHERE id = :r",
            r=request_id)
        (doc,) = sql("SELECT m.derivative_key FROM identity.media_files m JOIN "
                     "identity.athlete_stage3_requests r ON m.id = r.document_media_id WHERE r.id = :r",
                     r=request_id)
        media.purge_expired_documents(store=store)
        assert store.head(str(doc["derivative_key"])) is not None
