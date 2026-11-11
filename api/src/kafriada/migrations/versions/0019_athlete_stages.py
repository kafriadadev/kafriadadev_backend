"""Athlete stages two and three (GDOC 4.4.3, 5.2.5).

Revision ID: 0019_athlete_stages
Revises: 0018_club_stages
Create Date: 2026-11-11

Until now an athlete had one paid stage: photo and identity document together. The
documentation gives three:

* Stage 1, free: the registered profile, KUID and QR. Unchanged.
* Stage 2, 5,000 naira: photo, height, weight, career history and awards. No identity
  document. Shown as "Under verification". This is the existing
  ``verification_requests`` flow, so its CHECK no longer asks for a document.
* Stage 3, 25,000 naira: an official identity document and a StatVest assessment,
  approved by an officer. Shown as "Verified". ``identity.athlete_stage3_requests`` is
  its own state machine, one per athlete, like ``club_stage3_requests``:
  draft -> under_review (paid) -> approved or rejected; a rejection goes back to review
  without a second payment. The approving decision carries the assessment figures.

``identity.athletes`` gains ``career_history`` and ``awards``, entered for stage two.
``money.payments`` accepts ``stage3_athlete``.

Additive: one CHECK relaxed, one widened, two columns and two tables added.
"""

from __future__ import annotations

from alembic import op

revision = "0019_athlete_stages"
down_revision = "0018_club_stages"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE identity.verification_requests
            DROP CONSTRAINT verification_needs_files,
            ADD CONSTRAINT verification_needs_files CHECK (
                status = 'draft' OR photo_media_id IS NOT NULL
            )
        """
    )
    op.execute(
        """
        ALTER TABLE identity.athletes
            ADD COLUMN career_history text,
            ADD COLUMN awards text,
            ADD CONSTRAINT athletes_career_history_length
                CHECK (career_history IS NULL OR length(career_history) <= 2000),
            ADD CONSTRAINT athletes_awards_length
                CHECK (awards IS NULL OR length(awards) <= 1000)
        """
    )
    op.execute(
        """
        ALTER TABLE money.payments
            DROP CONSTRAINT payments_purpose_valid,
            ADD CONSTRAINT payments_purpose_valid
                CHECK (purpose IN ('stage2_athlete', 'stage3_athlete', 'stage2_org', 'stage3_org'))
        """
    )

    op.execute(
        """
        CREATE TABLE identity.athlete_stage3_requests (
            id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            athlete_id         uuid        NOT NULL UNIQUE REFERENCES identity.athletes (id),
            status             text        NOT NULL DEFAULT 'draft',
            document_media_id  uuid        REFERENCES identity.media_files (id),
            payment_id         uuid        UNIQUE REFERENCES money.payments (id),
            submitted_at       timestamptz,
            decided_at         timestamptz,
            created_at         timestamptz NOT NULL DEFAULT now(),
            updated_at         timestamptz NOT NULL DEFAULT now(),

            CONSTRAINT athlete_stage3_status_valid CHECK (
                status IN ('draft', 'under_review', 'approved', 'rejected')
            ),
            -- Nothing reaches a reviewer unpaid, or without the document.
            CONSTRAINT athlete_stage3_needs_payment
                CHECK (status = 'draft' OR payment_id IS NOT NULL),
            CONSTRAINT athlete_stage3_needs_document
                CHECK (status = 'draft' OR document_media_id IS NOT NULL)
        )
        """
    )
    op.execute(
        "CREATE INDEX athlete_stage3_queue_idx ON identity.athlete_stage3_requests "
        "(submitted_at) WHERE status = 'under_review'"
    )
    op.execute(
        """
        CREATE TRIGGER athlete_stage3_touch_updated_at
            BEFORE UPDATE ON identity.athlete_stage3_requests
            FOR EACH ROW EXECUTE FUNCTION ops.touch_updated_at()
        """
    )

    op.execute(
        """
        CREATE TABLE identity.athlete_stage3_decisions (
            id           bigserial   PRIMARY KEY,
            request_id   uuid        NOT NULL REFERENCES identity.athlete_stage3_requests (id),
            decision     text        NOT NULL,
            reviewer_id  uuid        NOT NULL REFERENCES ops.users (id),
            reason       text,
            -- The StatVest assessment, recorded by the officer who approves.
            metrics      jsonb,
            decided_at   timestamptz NOT NULL DEFAULT now(),

            CONSTRAINT athlete_stage3_decision_valid CHECK (decision IN ('approved', 'rejected')),
            CONSTRAINT athlete_stage3_reason_required CHECK (
                decision = 'approved' OR (reason IS NOT NULL AND length(btrim(reason)) > 0)
            ),
            CONSTRAINT athlete_stage3_metrics_on_approval CHECK (
                (decision = 'approved') = (metrics IS NOT NULL)
            )
        )
        """
    )
    op.execute(
        "CREATE INDEX athlete_stage3_decisions_request_idx ON identity.athlete_stage3_decisions "
        "(request_id, decided_at)"
    )
    _append_only("athlete_stage3_decisions")


def downgrade() -> None:
    # Loud and destructive, like the others: for a scratch database only.
    op.execute("DROP TABLE IF EXISTS identity.athlete_stage3_decisions")
    op.execute("DROP TABLE IF EXISTS identity.athlete_stage3_requests")
    # Fails, deliberately, while a stage-three payment exists: the ledger is append-only.
    op.execute(
        """
        ALTER TABLE money.payments
            DROP CONSTRAINT payments_purpose_valid,
            ADD CONSTRAINT payments_purpose_valid
                CHECK (purpose IN ('stage2_athlete', 'stage2_org', 'stage3_org'))
        """
    )
    op.execute(
        """
        ALTER TABLE identity.athletes
            DROP CONSTRAINT athletes_awards_length,
            DROP CONSTRAINT athletes_career_history_length,
            DROP COLUMN awards,
            DROP COLUMN career_history
        """
    )
    # Fails while a request under review has no document, which is the honest outcome.
    op.execute(
        """
        ALTER TABLE identity.verification_requests
            DROP CONSTRAINT verification_needs_files,
            ADD CONSTRAINT verification_needs_files CHECK (
                status = 'draft'
                OR (photo_media_id IS NOT NULL AND document_media_id IS NOT NULL)
            )
        """
    )


def _append_only(table: str) -> None:
    """Insert-only by privilege, then by trigger: the ledger's pattern."""
    op.execute(f"REVOKE ALL ON identity.{table} FROM PUBLIC, kaf_app, kaf_money, kaf_reader")
    op.execute(f"GRANT SELECT, INSERT ON identity.{table} TO kaf_app, kaf_money")
    op.execute(f"GRANT SELECT ON identity.{table} TO kaf_reader")
    op.execute(f"GRANT USAGE ON SEQUENCE identity.{table}_id_seq TO kaf_app, kaf_money")
    op.execute(
        f"""
        CREATE TRIGGER {table}_no_update_delete
            BEFORE UPDATE OR DELETE ON identity.{table}
            FOR EACH ROW EXECUTE FUNCTION ops.deny_mutation()
        """
    )
    op.execute(
        f"""
        CREATE TRIGGER {table}_no_truncate
            BEFORE TRUNCATE ON identity.{table}
            FOR EACH STATEMENT EXECUTE FUNCTION ops.deny_mutation()
        """
    )
