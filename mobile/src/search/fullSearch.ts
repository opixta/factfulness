import type {
  AppData,
  Claim,
  ClaimConsensus,
  Comment,
  Evidence,
  Topic,
} from "@/data/types";
import { factScore, opinionScore } from "@/scoring";
import { evidenceInputsFromList } from "@/scoring/evidenceInput";

import { normalizeSearchQuery, titleMatchesText } from "./titleSearch";

export type FullSearchHit = {
  type: "topic" | "claim" | "evidence" | "comment" | "consensus";
  topic: Topic;
  claim?: Claim;
  evidence?: Evidence;
  comment?: Comment;
  title: string;
  snippet?: string;
  verdict?: string;
  occurredAt?: string;
};

function claimVerdict(data: AppData, claimId: string): string | undefined {
  const found = Object.values(data.claims)
    .flat()
    .find((c) => c.id === claimId);
  if (!found) return undefined;
  const ev = data.evidence[claimId] ?? [];
  return factScore(evidenceInputsFromList(ev)).status;
}

export function fullTextSearch(
  data: AppData,
  query: string,
  opts?: {
    types?: FullSearchHit["type"][];
    verdict?: string;
  },
): FullSearchHit[] {
  const q = normalizeSearchQuery(query);
  if (!q) return [];
  const allowed = new Set(
    opts?.types ?? ["topic", "claim", "evidence", "comment", "consensus"],
  );
  const hits: FullSearchHit[] = [];
  const seen = new Set<string>();

  const push = (hit: FullSearchHit) => {
    const key = `${hit.type}:${hit.claim?.id ?? hit.topic.id}:${hit.evidence?.id ?? ""}:${hit.comment?.id ?? ""}`;
    if (seen.has(key)) return;
    if (opts?.verdict && hit.verdict && hit.verdict !== opts.verdict) return;
    seen.add(key);
    hits.push(hit);
  };

  for (const topic of data.topics) {
    if (topic.hiddenAt) continue;
    if (allowed.has("topic") && titleMatchesText(topic.title, q)) {
      push({
        type: "topic",
        topic,
        title: topic.title,
        snippet: topic.summary?.slice(0, 120),
        occurredAt: topic.updatedAt,
      });
    }
    for (const claim of data.claims[topic.id] ?? []) {
      if (claim.hiddenAt) continue;
      const verdict = claimVerdict(data, claim.id);
      if (allowed.has("claim") && titleMatchesText(claim.text, q)) {
        push({
          type: "claim",
          topic,
          claim,
          title: claim.text,
          verdict,
          occurredAt: topic.updatedAt,
        });
      }
      const consensus = data.claimConsensus[claim.id];
      if (
        allowed.has("consensus") &&
        consensus &&
        !consensus.hiddenAt &&
        titleMatchesText(consensus.body, q)
      ) {
        push({
          type: "consensus",
          topic,
          claim,
          title: consensus.body.slice(0, 80),
          snippet: consensus.body.slice(0, 120),
          verdict,
          occurredAt: consensus.updatedAt,
        });
      }
      for (const ev of data.evidence[claim.id] ?? []) {
        if (
          allowed.has("evidence") &&
          (titleMatchesText(ev.title, q) || titleMatchesText(ev.summary, q))
        ) {
          push({
            type: "evidence",
            topic,
            claim,
            evidence: ev,
            title: ev.title,
            snippet: ev.summary.slice(0, 120),
            verdict,
            occurredAt: topic.updatedAt,
          });
        }
      }
      for (const cm of data.comments[claim.id] ?? []) {
        if (cm.hiddenAt) continue;
        if (allowed.has("comment") && titleMatchesText(cm.body, q)) {
          push({
            type: "comment",
            topic,
            claim,
            comment: cm,
            title: cm.body.slice(0, 80),
            snippet: cm.body.slice(0, 120),
            verdict,
            occurredAt: topic.updatedAt,
          });
        }
      }
    }
  }

  hits.sort((a, b) => {
    const ta = a.occurredAt ? Date.parse(a.occurredAt) : 0;
    const tb = b.occurredAt ? Date.parse(b.occurredAt) : 0;
    return tb - ta;
  });
  return hits;
}