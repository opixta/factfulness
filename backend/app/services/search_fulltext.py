"""Full-text search across topics, claims, evidence, comments, consensus."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import func, or_, text
from sqlalchemy.orm import Session

from app.models import Claim, ClaimConsensusSummary, ClaimScore, Comment, Evidence, Topic
from app.schemas.dto import SearchHitOut
from app.services.search_query import normalize_search_query


def _ts_query(db: Session, q: str):
    return func.plainto_tsquery("simple", q)


def _claim_verdict(db: Session, claim_id: uuid.UUID) -> str | None:
    score = db.get(ClaimScore, claim_id)
    return score.fact_status if score else None


def search_fulltext_hits(
    db: Session,
    query: str,
    *,
    limit: int = 30,
    offset: int = 0,
    types: list[str] | None = None,
    verdict: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> tuple[list[SearchHitOut], str | None]:
    if limit < 1 or limit > 50:
        limit = 30
    normalized = normalize_search_query(query)
    if not normalized:
        return [], None
    if offset < 0:
        offset = 0
    fetch_cap = min(150, max(limit + offset + 10, limit * 5))

    allowed = set(types or ["topic", "claim", "evidence", "comment", "consensus"])
    tsq = _ts_query(db, normalized)
    hits: list[SearchHitOut] = []

    if "topic" in allowed:
        topics = (
            db.query(Topic)
            .filter(Topic.hidden_at.is_(None), Topic.search_tsv.op("@@")(tsq))
            .order_by(Topic.updated_at.desc())
            .limit(fetch_cap)
            .all()
        )
        for t in topics:
            if date_from and t.updated_at < date_from:
                continue
            if date_to and t.updated_at > date_to:
                continue
            hits.append(
                SearchHitOut(
                    type="topic",
                    topicId=t.id,
                    title=t.title,
                    snippet=t.summary[:120] if t.summary else None,
                    verdict=None,
                    occurredAt=t.updated_at,
                )
            )

    if "claim" in allowed:
        claims = (
            db.query(Claim, Topic)
            .join(Topic, Topic.id == Claim.topic_id)
            .filter(
                Claim.hidden_at.is_(None),
                Topic.hidden_at.is_(None),
                Claim.search_tsv.op("@@")(tsq),
            )
            .order_by(Claim.created_at.desc())
            .limit(fetch_cap)
            .all()
        )
        for claim, topic in claims:
            v = _claim_verdict(db, claim.id)
            if verdict and v != verdict:
                continue
            if date_from and claim.created_at < date_from:
                continue
            if date_to and claim.created_at > date_to:
                continue
            hits.append(
                SearchHitOut(
                    type="claim",
                    topicId=topic.id,
                    claimId=claim.id,
                    title=claim.text,
                    snippet=None,
                    verdict=v,
                    occurredAt=claim.created_at,
                )
            )

    if "evidence" in allowed:
        rows = (
            db.query(Evidence, Claim)
            .join(Claim, Claim.id == Evidence.claim_id)
            .filter(
                Evidence.status == "active",
                Claim.hidden_at.is_(None),
                Evidence.search_tsv.op("@@")(tsq),
            )
            .order_by(Evidence.created_at.desc())
            .limit(fetch_cap)
            .all()
        )
        for ev, claim in rows:
            v = _claim_verdict(db, claim.id)
            if verdict and v != verdict:
                continue
            hits.append(
                SearchHitOut(
                    type="evidence",
                    topicId=claim.topic_id,
                    claimId=claim.id,
                    evidenceId=ev.id,
                    title=ev.title,
                    snippet=ev.summary[:120] if ev.summary else None,
                    verdict=v,
                    occurredAt=ev.created_at,
                )
            )

    if "comment" in allowed:
        rows = (
            db.query(Comment, Claim)
            .join(Claim, Claim.id == Comment.claim_id)
            .filter(
                Comment.hidden_at.is_(None),
                Claim.hidden_at.is_(None),
                Comment.search_tsv.op("@@")(tsq),
            )
            .order_by(Comment.created_at.desc())
            .limit(fetch_cap)
            .all()
        )
        for cm, claim in rows:
            v = _claim_verdict(db, claim.id)
            if verdict and v != verdict:
                continue
            hits.append(
                SearchHitOut(
                    type="comment",
                    topicId=claim.topic_id,
                    claimId=claim.id,
                    commentId=cm.id,
                    title=cm.body[:80],
                    snippet=cm.body[:120],
                    verdict=v,
                    occurredAt=cm.created_at,
                )
            )

    if "consensus" in allowed:
        rows = (
            db.query(ClaimConsensusSummary, Claim)
            .join(Claim, Claim.id == ClaimConsensusSummary.claim_id)
            .filter(
                ClaimConsensusSummary.hidden_at.is_(None),
                Claim.hidden_at.is_(None),
                ClaimConsensusSummary.search_tsv.op("@@")(tsq),
            )
            .order_by(ClaimConsensusSummary.updated_at.desc())
            .limit(fetch_cap)
            .all()
        )
        for summary, claim in rows:
            v = _claim_verdict(db, claim.id)
            if verdict and v != verdict:
                continue
            hits.append(
                SearchHitOut(
                    type="consensus",
                    topicId=claim.topic_id,
                    claimId=claim.id,
                    title=summary.body[:80],
                    snippet=summary.body[:120],
                    verdict=v,
                    occurredAt=summary.updated_at,
                )
            )

    # Trigram fallback when FTS returns few hits
    if len(hits) < 3 and normalized:
        pattern = f"%{normalized}%"
        extra_claims = (
            db.query(Claim, Topic)
            .join(Topic, Topic.id == Claim.topic_id)
            .filter(Claim.hidden_at.is_(None), Claim.text.ilike(pattern, escape="\\"))
            .limit(fetch_cap)
            .all()
        )
        seen = {h.claimId for h in hits if h.claimId}
        for claim, topic in extra_claims:
            if claim.id in seen:
                continue
            hits.append(
                SearchHitOut(
                    type="claim",
                    topicId=topic.id,
                    claimId=claim.id,
                    title=claim.text,
                    verdict=_claim_verdict(db, claim.id),
                    occurredAt=claim.created_at,
                )
            )

    hits.sort(key=lambda h: h.occurredAt or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    page = hits[offset : offset + limit]
    next_offset = offset + limit
    next_cursor = f"offset:{next_offset}" if next_offset < len(hits) else None
    return page, next_cursor