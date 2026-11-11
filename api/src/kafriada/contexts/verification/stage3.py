"""Athlete stage three (GDOC 4.4.3, 5.2.5): an identity document, a payment, an assessment.

    draft --paid--> under_review --approve (with the assessment)--> approved
                        |  ^
                     reject  +-- resubmit (against the same payment)
                        v
                    rejected

Only an athlete approved at stage two can start. Nothing reaches a reviewer without a
re-encoded identity document and a settled payment. The reviewer is the athlete's LGA
reviewer (``verification.review``), never on their own record. Approval records the
StatVest assessment figures; a rejection needs a reason, shown verbatim, and the athlete
sends it back without paying again. The document is deleted 30 days after approval, as
at stage two. ``mark_paid`` runs inside the ledger transaction.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal, InvalidOperation
from uuid import UUID

import structlog
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from kafriada.contexts.access.service import Principal
from kafriada.contexts.audit.service import Actor, record
from kafriada.contexts.media import service as media
from kafriada.contexts.media.store import ObjectStore
from kafriada.contexts.payments.rules import Purpose, expected_amount_kobo
from kafriada.db.engine import transaction
from kafriada.outbox.service import queue_notification
from kafriada.settings import get_settings

log = structlog.get_logger(__name__)

MAX_REASON_CHARS = 1_000

# The assessment, as the officer records it. Key -> (label, unit, lowest, highest).
METRICS: dict[str, tuple[str, str, Decimal, Decimal]] = {
    "sprint_30m": ("30 m sprint", "s", Decimal("2"), Decimal("15")),
    "acceleration_10m": ("10 m acceleration", "s", Decimal("1"), Decimal("6")),
    "vertical_jump": ("Vertical jump", "cm", Decimal("5"), Decimal("120")),
    "endurance": ("Endurance (beep test level)", "level", Decimal("1"), Decimal("21")),
    "agility": ("Agility run", "s", Decimal("5"), Decimal("40")),
    "balance": ("Balance", "/10", Decimal("0"), Decimal("10")),
    "strength": ("Strength", "/10", Decimal("0"), Decimal("10")),
    "reaction_time": ("Reaction time", "ms", Decimal("80"), Decimal("1000")),
    "accuracy": ("Sport-specific accuracy", "%", Decimal("0"), Decimal("100")),
    "match_fitness": ("Match fitness", "/100", Decimal("0"), Decimal("100")),
}

_NOT_EDITABLE = {
    "under_review": "Your stage-three request is being checked and cannot be changed now.",
    "approved": "You are already verified at stage three.",
}


class Refused(Exception):
    def __init__(self, message: str, *, code: str, field: str | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.field = field


class NotFound(Exception):
    """Not there, or not the caller's to see. Deliberately the same."""


@dataclass(frozen=True, slots=True)
class Overview:
    # none | draft | under_review | approved | rejected
    state: str
    eligible: bool  # approved at stage two
    document: str | None  # pending | uploaded | ready | unreadable
    reason: str | None
    price_kobo: int
    paid: bool
    ready_to_pay: bool
    submitted_at: datetime | None


def _athlete(session: Session, user_id: UUID) -> tuple[UUID, bool] | None:
    row = session.execute(
        text(
            """
            SELECT a.id, EXISTS (SELECT 1 FROM identity.verification_requests v
                                  WHERE v.athlete_id = a.id AND v.status = 'approved') AS stage_two
              FROM identity.athletes a WHERE a.user_id = :u
            """
        ),
        {"u": user_id},
    ).one_or_none()
    return (row.id, row.stage_two) if row else None


def overview(user_id: UUID) -> Overview | None:
    price = expected_amount_kobo(Purpose.STAGE3_ATHLETE, get_settings())
    with transaction() as session:
        found = _athlete(session, user_id)
        if found is None:
            return None
        athlete_id, stage_two = found
        row = session.execute(
            text(
                """
                SELECT r.id, r.status, r.submitted_at, dm.status AS document,
                       EXISTS (SELECT 1 FROM money.payments p WHERE p.id = r.payment_id
                                  AND p.status = 'success') AS paid
                  FROM identity.athlete_stage3_requests r
                  LEFT JOIN identity.media_files dm ON dm.id = r.document_media_id
                 WHERE r.athlete_id = :a
                """
            ),
            {"a": athlete_id},
        ).one_or_none()
        reason = None
        if row is not None and row.status == "rejected":
            reason = session.execute(
                text(
                    "SELECT reason FROM identity.athlete_stage3_decisions "
                    "WHERE request_id = :r AND decision = 'rejected' ORDER BY id DESC LIMIT 1"
                ),
                {"r": row.id},
            ).scalar_one_or_none()
    state = row.status if row else "none"
    document = row.document if row else None
    return Overview(
        state=state,
        eligible=stage_two,
        document=document,
        reason=reason,
        price_kobo=price,
        paid=bool(row and row.paid),
        ready_to_pay=stage_two and state == "draft" and document == "ready",
        submitted_at=row.submitted_at if row else None,
    )


def begin_document(
    user_id: UUID, content_type: str, size_bytes: int, *, store: ObjectStore | None = None
) -> media.Slot:
    """Open a slot for the caller's identity document, on their stage-three request."""
    with transaction() as session:
        found = _athlete(session, user_id)
        if found is None:
            raise Refused("Only a registered athlete can be verified.", code="no_athlete")
        athlete_id, stage_two = found
        if not stage_two:
            raise Refused("Complete stage two first.", code="not_stage_two")
        current = session.execute(
            text("SELECT status FROM identity.athlete_stage3_requests WHERE athlete_id = :a"),
            {"a": athlete_id},
        ).scalar_one_or_none()
    if current in _NOT_EDITABLE:
        raise Refused(_NOT_EDITABLE[current], code="not_editable")

    slot = media.open_slot(athlete_id, "document", content_type, size_bytes, store=store)
    for _ in range(2):  # a concurrent first upload may create the draft under us
        try:
            with transaction() as session:
                status = session.execute(
                    text(
                        "SELECT status FROM identity.athlete_stage3_requests "
                        "WHERE athlete_id = :a FOR UPDATE"
                    ),
                    {"a": athlete_id},
                ).scalar_one_or_none()
                if status is None:
                    session.execute(
                        text(
                            "INSERT INTO identity.athlete_stage3_requests (athlete_id, document_media_id) "
                            "VALUES (:a, :m)"
                        ),
                        {"a": athlete_id, "m": slot.media_id},
                    )
                elif status in _NOT_EDITABLE:
                    raise Refused(_NOT_EDITABLE[status], code="not_editable")
                else:
                    session.execute(
                        text(
                            "UPDATE identity.athlete_stage3_requests SET document_media_id = :m "
                            "WHERE athlete_id = :a"
                        ),
                        {"m": slot.media_id, "a": athlete_id},
                    )
            return slot
        except IntegrityError:
            log.info("athlete_stage3_draft_race")
            continue
    raise Refused("Please try again.", code="busy")


def ready_for_payment(session: Session, user_id: UUID) -> bool:
    """A stage-two athlete with a draft whose document is re-encoded? (Read by payment start.)"""
    return bool(
        session.execute(
            text(
                """
                SELECT EXISTS (
                    SELECT 1 FROM identity.athlete_stage3_requests r
                      JOIN identity.athletes a ON a.id = r.athlete_id
                      JOIN identity.media_files dm ON dm.id = r.document_media_id AND dm.status = 'ready'
                     WHERE a.user_id = :u AND r.status = 'draft'
                       AND EXISTS (SELECT 1 FROM identity.verification_requests v
                                    WHERE v.athlete_id = a.id AND v.status = 'approved')
                )
                """
            ),
            {"u": user_id},
        ).scalar_one()
    )


def mark_paid(session: Session, payment_id: UUID) -> UUID | None:
    """A stage-three payment settled: move the athlete's draft to review.

    Runs in the LEDGER transaction and must never fail it: "no match" is a logged
    alarm upstream, not an error here.
    """
    request_id: UUID | None = session.execute(
        text(
            """
            UPDATE identity.athlete_stage3_requests r
               SET status = 'under_review', payment_id = :p, submitted_at = now()
              FROM money.payments pay
              LEFT JOIN identity.athletes payer ON payer.user_id = pay.paid_by
             WHERE pay.id = :p AND pay.purpose = 'stage3_athlete'
               AND r.athlete_id = COALESCE(pay.on_behalf_of, payer.id)
               AND r.status = 'draft' AND r.document_media_id IS NOT NULL
            RETURNING r.id
            """
        ),
        {"p": payment_id},
    ).scalar_one_or_none()
    if request_id is None:
        return None
    record(
        session,
        actor=Actor.system("payment_settled"),
        action="athlete_stage3.submitted",
        subject_type="athlete_stage3",
        subject_id=str(request_id),
        metadata={"payment_id": str(payment_id)},
    )
    return request_id


def resubmit(user_id: UUID) -> None:
    """Send a rejected request back for review. Covered by the first payment."""
    with transaction() as session:
        row = session.execute(
            text(
                """
                SELECT r.id, r.status, dm.status AS document
                  FROM identity.athlete_stage3_requests r
                  JOIN identity.athletes a ON a.id = r.athlete_id
                  LEFT JOIN identity.media_files dm ON dm.id = r.document_media_id
                 WHERE a.user_id = :u
                 FOR UPDATE OF r
                """
            ),
            {"u": user_id},
        ).one_or_none()
        if row is None or row.status != "rejected":
            raise Refused("There is nothing to send back for review.", code="not_rejected")
        if row.document != "ready":
            raise Refused("Add your document first, and wait until it is ready.", code="files_not_ready")
        session.execute(
            text(
                "UPDATE identity.athlete_stage3_requests "
                "SET status = 'under_review', submitted_at = now() WHERE id = :r"
            ),
            {"r": row.id},
        )
        record(
            session,
            actor=Actor(user_id=user_id, label="athlete", role="athlete"),
            action="athlete_stage3.resubmitted",
            subject_type="athlete_stage3",
            subject_id=str(row.id),
        )


# ---------------------------------------------------------------------------
# The reviewer (verification.review, scoped to the athlete's LGA)
# ---------------------------------------------------------------------------
@dataclass(frozen=True, slots=True)
class QueueItem:
    request_id: UUID
    kuid: str
    full_name: str
    submitted_at: datetime


@dataclass(frozen=True, slots=True)
class Case:
    request_id: UUID
    kuid: str
    full_name: str
    date_of_birth: object
    status: str
    submitted_at: datetime | None
    document: str | None
    document_media_id: UUID | None


def queue(reviewer: Principal, lga_id: str) -> list[QueueItem]:
    with transaction() as session:
        rows = session.execute(
            text(
                """
                SELECT r.id, a.kuid, u.full_name, r.submitted_at
                  FROM identity.athlete_stage3_requests r
                  JOIN identity.athletes a ON a.id = r.athlete_id
                  JOIN ops.users u ON u.id = a.user_id
                  JOIN identity.media_files dm ON dm.id = r.document_media_id AND dm.status = 'ready'
                 WHERE r.status = 'under_review' AND a.current_lga_id = :lga AND a.user_id <> :me
                 ORDER BY r.submitted_at
                 LIMIT 100
                """
            ),
            {"lga": lga_id, "me": reviewer.user_id},
        ).all()
    return [QueueItem(r.id, r.kuid, r.full_name, r.submitted_at) for r in rows]


def _case(session: Session, reviewer: Principal, lga_id: str, request_id: UUID, *, lock: bool) -> Case:
    row = session.execute(
        text(
            f"""
            SELECT r.id, r.status, r.submitted_at, r.document_media_id, dm.status AS document,
                   a.kuid, a.date_of_birth, u.full_name, a.user_id
              FROM identity.athlete_stage3_requests r
              JOIN identity.athletes a ON a.id = r.athlete_id
              JOIN ops.users u ON u.id = a.user_id
              LEFT JOIN identity.media_files dm ON dm.id = r.document_media_id
             WHERE r.id = :r AND a.current_lga_id = :lga
             {"FOR UPDATE OF r" if lock else ""}
            """  # noqa: S608 — a fixed choice of two literals
        ),
        {"r": request_id, "lga": lga_id},
    ).one_or_none()
    # Outside the LGA, or the reviewer's own record: not there.
    if row is None or row.user_id == reviewer.user_id:
        raise NotFound()
    return Case(row.id, row.kuid, row.full_name, row.date_of_birth, row.status, row.submitted_at,
                row.document, row.document_media_id)


def case(reviewer: Principal, lga_id: str, request_id: UUID) -> Case:
    with transaction() as session:
        return _case(session, reviewer, lga_id, request_id, lock=False)


def document(reviewer: Principal, lga_id: str, request_id: UUID, *, store: ObjectStore | None = None) -> bytes:
    """The document, only while the case waits for a decision."""
    found = case(reviewer, lga_id, request_id)
    if found.status != "under_review" or found.document != "ready" or found.document_media_id is None:
        raise NotFound()
    data = media.read_derivative(found.document_media_id, store=store)
    if data is None:
        raise NotFound()
    return data


def clean_metrics(raw: dict[str, object]) -> dict[str, str]:
    """The assessment as entered: known keys, numbers in range, at least three."""
    kept: dict[str, str] = {}
    for key, value in raw.items():
        if key not in METRICS:
            raise Refused("That is not one of the assessment measures.", code="metrics", field=key)
        if value is None or str(value).strip() == "":
            continue
        label, _unit, low, high = METRICS[key]
        try:
            number = Decimal(str(value).strip())
        except InvalidOperation:
            raise Refused(f"Enter {label.lower()} as a number.", code="metrics", field=key) from None
        if not number.is_finite() or not low <= number <= high:
            raise Refused(f"Enter {label.lower()} between {low} and {high}.", code="metrics", field=key)
        kept[key] = str(number.normalize())
    if len(kept) < 3:
        raise Refused("Record at least three measures from the assessment.", code="metrics", field="metrics")
    return kept


def _decide(
    reviewer: Principal, lga_id: str, request_id: UUID, decision: str, *,
    reason: str | None, metrics: dict[str, str] | None,
    request_ip: str | None, request_id_header: str | None,
) -> None:
    with transaction() as session:
        found = _case(session, reviewer, lga_id, request_id, lock=True)
        if found.status != "under_review":
            raise Refused("This request is no longer waiting for a decision.", code="not_waiting")
        if found.document != "ready":
            raise Refused("The document for this case is not ready to be seen.", code="files_not_ready")
        user_id = session.execute(
            text("SELECT a.user_id FROM identity.athlete_stage3_requests r "
                 "JOIN identity.athletes a ON a.id = r.athlete_id WHERE r.id = :r"),
            {"r": request_id},
        ).scalar_one()
        session.execute(
            text("UPDATE identity.athlete_stage3_requests SET status = :s, decided_at = now() WHERE id = :r"),
            {"s": decision, "r": request_id},
        )
        session.execute(
            text(
                "INSERT INTO identity.athlete_stage3_decisions "
                "(request_id, decision, reviewer_id, reason, metrics) "
                "VALUES (:r, :d, :by, :reason, CAST(:metrics AS jsonb))"
            ),
            {"r": request_id, "d": decision, "by": reviewer.user_id, "reason": reason,
             "metrics": json.dumps(metrics) if metrics is not None else None},
        )
        record(
            session,
            actor=Actor(user_id=reviewer.user_id, label=reviewer.full_name, role="reviewer"),
            action=f"athlete_stage3.{decision}",
            subject_type="athlete_stage3",
            subject_id=str(request_id),
            request_id=request_id_header,
            ip_address=request_ip,
        )
        if decision == "approved":
            queue_notification(
                session,
                user_id=user_id,
                sms="KAFRIADA: you are now verified at stage three. Your profile shows the Verified badge.",
                subject="You are verified at stage three",
                email=(
                    "Your identity and assessment have been checked. Your public profile now "
                    "shows the Verified badge and your assessment results."
                ),
                purpose="athlete_stage3_approved",
            )
        else:
            queue_notification(
                session,
                user_id=user_id,
                sms="KAFRIADA: your stage-three request was not approved this time. Sign in to see why.",
                subject="Your stage-three request was not approved",
                email=f"Your stage-three request was not approved.\n\nReason: {reason}\n\n"
                      "Fix what is described and send it again. You do not pay again.",
                purpose="athlete_stage3_rejected",
            )
    log.info("athlete_stage3_decided", decision=decision)


def approve(
    reviewer: Principal, lga_id: str, request_id: UUID, metrics: dict[str, object], *,
    request_ip: str | None = None, request_id_header: str | None = None,
) -> None:
    _decide(reviewer, lga_id, request_id, "approved", reason=None, metrics=clean_metrics(metrics),
            request_ip=request_ip, request_id_header=request_id_header)


def reject(
    reviewer: Principal, lga_id: str, request_id: UUID, reason: str, *,
    request_ip: str | None = None, request_id_header: str | None = None,
) -> None:
    reason = reason.strip()
    if not reason:
        raise Refused("Say why. The athlete reads this exactly as you write it.", code="reason", field="reason")
    if len(reason) > MAX_REASON_CHARS:
        raise Refused(f"Keep the reason under {MAX_REASON_CHARS} characters.", code="reason", field="reason")
    _decide(reviewer, lga_id, request_id, "rejected", reason=reason, metrics=None,
            request_ip=request_ip, request_id_header=request_id_header)


def public_metrics(session: Session, athlete_id: UUID) -> dict[str, str] | None:
    """The approved assessment, for the public profile. None below stage three."""
    found = session.execute(
        text(
            """
            SELECT d.metrics FROM identity.athlete_stage3_decisions d
              JOIN identity.athlete_stage3_requests r ON r.id = d.request_id
             WHERE r.athlete_id = :a AND r.status = 'approved' AND d.decision = 'approved'
             ORDER BY d.id DESC LIMIT 1
            """
        ),
        {"a": athlete_id},
    ).scalar_one_or_none()
    return dict(found) if found else None
