"""Claim consensus summary (합의 요약문) with revision history."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Claim, ClaimConsensusSummary, ClaimConsensusSummaryRevision, User
from app.services.moderation import assert_comment_allowed

CONSENSUS_MAX_LEN = 1000


def get_consensus(db: Session, claim_id: uuid.UUID) -> ClaimConsensusSummary | None:
    row = db.get(ClaimConsensusSummary, claim_id)
    if row and row.hidden_at:
        return None
    return row


def list_revisions(db: Session, claim_id: uuid.UUID) -> list[ClaimConsensusSummaryRevision]:
    return (
        db.query(ClaimConsensusSummaryRevision)
        .filter(ClaimConsensusSummaryRevision.claim_id == claim_id)
        .order_by(ClaimConsensusSummaryRevision.revision.desc())
        .all()
    )


def upsert_consensus(
    db: Session,
    claim: Claim,
    user: User,
    body: str,
    base_revision: int,
) -> ClaimConsensusSummary:
    if not user.nickname_confirmed_at:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="NICKNAME_REQUIRED")
    text = body.strip()
    if not text or len(text) > CONSENSUS_MAX_LEN:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="CONSENSUS_INVALID_LENGTH")
    assert_comment_allowed(text)

    row = db.get(ClaimConsensusSummary, claim.id)
    if row:
        if row.hidden_at:
            raise HTTPException(status.HTTP_404_NOT_FOUND)
        if row.revision != base_revision:
            raise HTTPException(status.HTTP_409_CONFLICT, detail="CONSENSUS_REVISION_STALE")
        row.body = text
        row.revision += 1
        row.author_id = user.id
        row.updated_at = datetime.now(timezone.utc)
        new_revision = row.revision
    else:
        if base_revision != 0:
            raise HTTPException(status.HTTP_409_CONFLICT, detail="CONSENSUS_REVISION_STALE")
        row = ClaimConsensusSummary(
            claim_id=claim.id,
            body=text,
            revision=1,
            author_id=user.id,
        )
        db.add(row)
        new_revision = 1

    db.add(
        ClaimConsensusSummaryRevision(
            claim_id=claim.id,
            revision=new_revision,
            body=text,
            author_id=user.id,
            base_revision=base_revision,
        )
    )
    db.flush()
    return row


def hide_consensus(db: Session, claim_id: uuid.UUID) -> bool:
    row = db.get(ClaimConsensusSummary, claim_id)
    if not row or row.hidden_at:
        return bool(row and row.hidden_at)
    row.hidden_at = datetime.now(timezone.utc)
    return True