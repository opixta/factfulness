"""Record claim verdict transitions (distinct from full score recompute log)."""
from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from app.models import ClaimScore, ClaimVerdictHistory


def maybe_record_verdict_change(
    db: Session,
    claim_id: uuid.UUID,
    score: ClaimScore,
    *,
    previous_verdict: str | None,
    trigger_event: str,
    trigger_evidence_id: uuid.UUID | None = None,
) -> ClaimVerdictHistory | None:
    new_verdict = score.fact_status
    if previous_verdict is not None and previous_verdict == new_verdict:
        return None
    row = ClaimVerdictHistory(
        claim_id=claim_id,
        previous_verdict=previous_verdict,
        new_verdict=new_verdict,
        opinion_pct=score.opinion_pct,
        votes_true=score.votes_true,
        votes_false=score.votes_false,
        fact_pct=score.fact_pct,
        w_true=score.w_true,
        w_false=score.w_false,
        eligible_true=score.eligible_true,
        eligible_false=score.eligible_false,
        gate_passed=score.gate_passed,
        rule_version=score.rule_version,
        trigger_event=trigger_event,
        trigger_evidence_id=trigger_evidence_id,
    )
    db.add(row)
    db.flush()
    return row


def list_verdict_history(db: Session, claim_id: uuid.UUID) -> list[ClaimVerdictHistory]:
    return (
        db.query(ClaimVerdictHistory)
        .filter(ClaimVerdictHistory.claim_id == claim_id)
        .order_by(ClaimVerdictHistory.computed_at.desc())
        .all()
    )