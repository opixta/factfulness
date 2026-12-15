import { RULE_VERSION } from "@/scoring/config";

import type { AppData, ClaimScoreHistoryEntry, VerdictHistoryEntry } from "@/data/types";
import type { Claim } from "@/data/types";
import type { Evidence } from "@/data/types";
import { evidenceInputsFromList } from "@/scoring/evidenceInput";
import { factScore, opinionScore } from "@/scoring";

export function touchTopicActivity(data: AppData, topicId: string, userId: string): void {
  const topic = data.topics.find((t) => t.id === topicId);
  if (!topic) return;
  topic.updatedAt = new Date().toISOString();
  recordTopicParticipant(data, topicId, userId);
}

export function appendClaimScoreHistory(
  data: AppData,
  claimId: string,
  claim: Claim,
  evidence: Evidence[],
): ClaimScoreHistoryEntry {
  const op = opinionScore(claim);
  const fact = factScore(evidenceInputsFromList(evidence));
  const entry: ClaimScoreHistoryEntry = {
    computedAt: new Date().toISOString(),
    ruleVersion: fact.ruleVersion,
    opinionPct: op.pct,
    votesTrue: claim.votesTrue,
    votesFalse: claim.votesFalse,
    factStatus: fact.status,
    factPct: fact.factPct,
    wTrue: fact.wTrue,
    wFalse: fact.wFalse,
    eligibleTrue: fact.eligibleTrue,
    eligibleFalse: fact.eligibleFalse,
    gatePassed: fact.gatePassed,
    gateReasons: [...fact.reasons],
  };
  if (!data.claimScoreHistory[claimId]) {
    data.claimScoreHistory[claimId] = [];
  }
  data.claimScoreHistory[claimId].unshift(entry);
  return entry;
}

export function appendVerdictHistory(
  data: AppData,
  claimId: string,
  entry: ClaimScoreHistoryEntry,
  triggerEvent: string,
  triggerEvidenceId?: string,
): VerdictHistoryEntry | null {
  if (!data.claimVerdictHistory) {
    data.claimVerdictHistory = {};
  }
  const prev = data.claimVerdictHistory[claimId]?.[0]?.newVerdict ?? null;
  if (prev !== null && prev === entry.factStatus) {
    return null;
  }
  const row: VerdictHistoryEntry = {
    id: `vh_${claimId}_${Date.now()}`,
    previousVerdict: prev,
    newVerdict: entry.factStatus,
    opinionPct: entry.opinionPct,
    votesTrue: entry.votesTrue,
    votesFalse: entry.votesFalse,
    factPct: entry.factPct,
    wTrue: entry.wTrue,
    wFalse: entry.wFalse,
    eligibleTrue: entry.eligibleTrue,
    eligibleFalse: entry.eligibleFalse,
    gatePassed: entry.gatePassed,
    ruleVersion: entry.ruleVersion || RULE_VERSION,
    triggerEvent,
    triggerEvidenceId,
    computedAt: entry.computedAt,
  };
  if (!data.claimVerdictHistory[claimId]) {
    data.claimVerdictHistory[claimId] = [];
  }
  data.claimVerdictHistory[claimId].unshift(row);
  return row;
}

export function recordTopicParticipant(data: AppData, topicId: string, userId: string): void {
  if (!data.topicParticipantUserIds[topicId]) {
    data.topicParticipantUserIds[topicId] = [];
  }
  const list = data.topicParticipantUserIds[topicId];
  if (!list.includes(userId)) {
    list.push(userId);
  }
  const topic = data.topics.find((t) => t.id === topicId);
  if (topic) {
    topic.participants = list.length;
  }
}
