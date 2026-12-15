"""wiki: verdict history, consensus, full-text search vectors

Revision ID: e7f8a9b0c1d2
Revises: d5e6f7a8b9c0
Create Date: 2026-12-15 14:00:00

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "e7f8a9b0c1d2"
down_revision: Union[str, None] = "d5e6f7a8b9c0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "claim_verdict_history",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("claim_id", sa.UUID(), nullable=False),
        sa.Column("previous_verdict", sa.String(), nullable=True),
        sa.Column("new_verdict", sa.String(), nullable=False),
        sa.Column("opinion_pct", sa.Integer(), nullable=False),
        sa.Column("votes_true", sa.Integer(), nullable=False),
        sa.Column("votes_false", sa.Integer(), nullable=False),
        sa.Column("fact_pct", sa.Integer(), nullable=True),
        sa.Column("w_true", sa.Integer(), nullable=False),
        sa.Column("w_false", sa.Integer(), nullable=False),
        sa.Column("eligible_true", sa.Integer(), nullable=False),
        sa.Column("eligible_false", sa.Integer(), nullable=False),
        sa.Column("gate_passed", sa.Boolean(), nullable=False),
        sa.Column("rule_version", sa.String(), nullable=False),
        sa.Column("trigger_event", sa.String(), nullable=False),
        sa.Column("trigger_evidence_id", sa.UUID(), nullable=True),
        sa.Column("computed_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["claim_id"], ["claims.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_claim_verdict_history_claim_id", "claim_verdict_history", ["claim_id", "computed_at"])

    op.create_table(
        "claim_consensus_summaries",
        sa.Column("claim_id", sa.UUID(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("author_id", sa.UUID(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("hidden_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["claim_id"], ["claims.id"]),
        sa.PrimaryKeyConstraint("claim_id"),
    )

    op.create_table(
        "claim_consensus_summary_revisions",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("claim_id", sa.UUID(), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("author_id", sa.UUID(), nullable=False),
        sa.Column("base_revision", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["claim_id"], ["claims.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_consensus_revisions_claim_id",
        "claim_consensus_summary_revisions",
        ["claim_id", "revision"],
    )

    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")

    op.execute(
        "ALTER TABLE topics ADD COLUMN search_tsv tsvector "
        "GENERATED ALWAYS AS (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(summary, ''))) STORED"
    )
    op.execute("CREATE INDEX ix_topics_search_tsv ON topics USING GIN (search_tsv)")

    op.execute(
        "ALTER TABLE claims ADD COLUMN search_tsv tsvector "
        "GENERATED ALWAYS AS (to_tsvector('simple', coalesce(text, ''))) STORED"
    )
    op.execute("CREATE INDEX ix_claims_search_tsv ON claims USING GIN (search_tsv)")

    op.execute(
        "ALTER TABLE evidence ADD COLUMN search_tsv tsvector "
        "GENERATED ALWAYS AS (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(summary, ''))) STORED"
    )
    op.execute("CREATE INDEX ix_evidence_search_tsv ON evidence USING GIN (search_tsv)")

    op.execute(
        "ALTER TABLE comments ADD COLUMN search_tsv tsvector "
        "GENERATED ALWAYS AS (to_tsvector('simple', coalesce(body, ''))) STORED"
    )
    op.execute("CREATE INDEX ix_comments_search_tsv ON comments USING GIN (search_tsv)")

    op.execute(
        "ALTER TABLE claim_consensus_summaries ADD COLUMN search_tsv tsvector "
        "GENERATED ALWAYS AS (to_tsvector('simple', coalesce(body, ''))) STORED"
    )
    op.execute(
        "CREATE INDEX ix_claim_consensus_summaries_search_tsv "
        "ON claim_consensus_summaries USING GIN (search_tsv)"
    )


def downgrade() -> None:
    op.drop_index("ix_claim_consensus_summaries_search_tsv", table_name="claim_consensus_summaries")
    op.execute("ALTER TABLE claim_consensus_summaries DROP COLUMN search_tsv")
    for table in ("comments", "evidence", "claims", "topics"):
        op.drop_index(f"ix_{table}_search_tsv", table_name=table)
        op.execute(f"ALTER TABLE {table} DROP COLUMN search_tsv")
    op.drop_index("ix_consensus_revisions_claim_id", table_name="claim_consensus_summary_revisions")
    op.drop_table("claim_consensus_summary_revisions")
    op.drop_table("claim_consensus_summaries")
    op.drop_index("ix_claim_verdict_history_claim_id", table_name="claim_verdict_history")
    op.drop_table("claim_verdict_history")