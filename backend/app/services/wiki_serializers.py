from app.models import ClaimConsensusSummary, ClaimConsensusSummaryRevision, ClaimVerdictHistory, User
from app.schemas.dto import ConsensusOut, ConsensusRevisionOut, VerdictHistoryOut


def verdict_history_dto(row: ClaimVerdictHistory) -> VerdictHistoryOut:
    return VerdictHistoryOut(
        id=row.id,
        previousVerdict=row.previous_verdict,
        newVerdict=row.new_verdict,
        opinionPct=row.opinion_pct,
        votesTrue=row.votes_true,
        votesFalse=row.votes_false,
        factPct=row.fact_pct,
        wTrue=row.w_true,
        wFalse=row.w_false,
        eligibleTrue=row.eligible_true,
        eligibleFalse=row.eligible_false,
        gatePassed=row.gate_passed,
        ruleVersion=row.rule_version,
        triggerEvent=row.trigger_event,
        triggerEvidenceId=row.trigger_evidence_id,
        computedAt=row.computed_at,
    )


def consensus_dto(row: ClaimConsensusSummary, author: User) -> ConsensusOut:
    return ConsensusOut(
        claimId=row.claim_id,
        body=row.body,
        revision=row.revision,
        authorDisplayName=author.display_name,
        updatedAt=row.updated_at,
    )


def consensus_revision_dto(row: ClaimConsensusSummaryRevision, author: User) -> ConsensusRevisionOut:
    return ConsensusRevisionOut(
        revision=row.revision,
        body=row.body,
        authorDisplayName=author.display_name,
        baseRevision=row.base_revision,
        createdAt=row.created_at,
    )