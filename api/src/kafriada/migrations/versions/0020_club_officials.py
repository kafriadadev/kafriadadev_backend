"""Club officials, and one jersey number per player in a team.

Revision ID: 0020_club_officials
Revises: 0019_athlete_stages
Create Date: 2026-12-10

The CEO's minutes (7.2, 7.3) ask for a club to show its players with jersey numbers
and its management and technical staff:

* ``roster_members.jersey_no`` has existed since 0010 with no way to set it. A partial
  unique index now makes a number belong to one active player per team.
* ``identity.club_officials`` lists a club's chairman, secretary, team manager, coaches,
  technical director and other officials. An official is a name and a role, not an
  account: most grassroots officials will never sign in. Removing one sets
  ``removed_at``; the row stays, so the audit trail can still name who held the role.

Additive: one new table and one index over a column that has never been written.
"""

from __future__ import annotations

from alembic import op

revision = "0020_club_officials"
down_revision = "0019_athlete_stages"
branch_labels = None
depends_on = None

ROLES = ("chairman", "secretary", "team_manager", "head_coach", "assistant_coach", "technical_director", "other")


def upgrade() -> None:
    op.execute(
        "CREATE UNIQUE INDEX roster_members_jersey_per_team "
        "ON identity.roster_members (team_id, jersey_no) "
        "WHERE status = 'active' AND jersey_no IS NOT NULL"
    )
    roles = ", ".join(f"'{r}'" for r in ROLES)
    op.execute(
        f"""
        CREATE TABLE identity.club_officials (
            id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            org_id      uuid        NOT NULL REFERENCES identity.organizations (id),
            full_name   text        NOT NULL,
            role        text        NOT NULL,
            -- The title shown for role 'other' ("Kit manager"); empty for the named roles.
            title       text,
            added_by    uuid        NOT NULL REFERENCES ops.users (id),
            removed_at  timestamptz,
            removed_by  uuid        REFERENCES ops.users (id),
            created_at  timestamptz NOT NULL DEFAULT now(),
            updated_at  timestamptz NOT NULL DEFAULT now(),

            CONSTRAINT club_officials_role_valid CHECK (role IN ({roles})),
            CONSTRAINT club_officials_name_length CHECK (length(btrim(full_name)) BETWEEN 2 AND 120),
            CONSTRAINT club_officials_title_valid CHECK (
                (role = 'other' AND title IS NOT NULL AND length(btrim(title)) BETWEEN 2 AND 60)
                OR (role <> 'other' AND title IS NULL)
            ),
            CONSTRAINT club_officials_removal_complete CHECK ((removed_at IS NULL) = (removed_by IS NULL))
        )
        """
    )
    op.execute(
        "CREATE INDEX club_officials_current_idx ON identity.club_officials (org_id) "
        "WHERE removed_at IS NULL"
    )
    op.execute(
        """
        CREATE TRIGGER club_officials_touch_updated_at
            BEFORE UPDATE ON identity.club_officials
            FOR EACH ROW EXECUTE FUNCTION ops.touch_updated_at()
        """
    )
    # Officials are removed by marking them, never deleted.
    op.execute("REVOKE DELETE ON identity.club_officials FROM PUBLIC, kaf_app, kaf_money, kaf_reader")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS identity.club_officials")
    op.execute("DROP INDEX IF EXISTS identity.roster_members_jersey_per_team")
