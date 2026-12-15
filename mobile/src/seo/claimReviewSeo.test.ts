import { describe, expect, it } from "vitest";

import { buildClaimReviewJsonLd, buildClaimReviewMeta } from "@/seo/claimReviewSeo";

describe("claimReviewSeo", () => {
  it("omits JSON-LD for pending verdicts", () => {
    const meta = buildClaimReviewMeta({
      claim: { id: "c1", text: "test claim", votesTrue: 0, votesFalse: 0 },
      topicTitle: "Topic",
      fact: {
        status: "pending",
        factPct: null,
        wTrue: 0,
        wFalse: 0,
        eligibleTrue: 0,
        eligibleFalse: 0,
        gatePassed: false,
        reasons: [],
        ruleVersion: "v",
      },
      evidence: [],
      webBaseUrl: "https://example.com",
    });
    expect(buildClaimReviewJsonLd(meta, "https://example.com")).toBeNull();
  });

  it("maps fact to high rating", () => {
    const meta = buildClaimReviewMeta({
      claim: { id: "c1", text: "test claim", votesTrue: 1, votesFalse: 0 },
      topicTitle: "Topic",
      fact: {
        status: "fact",
        factPct: 80,
        wTrue: 2,
        wFalse: 0,
        eligibleTrue: 1,
        eligibleFalse: 0,
        gatePassed: true,
        reasons: [],
        ruleVersion: "v",
      },
      evidence: [{ id: "e1", title: "t", url: "https://src.example/a", stance: "true", summary: "s", trust: 1 }],
      webBaseUrl: "https://example.com",
    });
    const json = buildClaimReviewJsonLd(meta, "https://example.com");
    expect(json).not.toBeNull();
    expect((json as { reviewRating: { ratingValue: number } }).reviewRating.ratingValue).toBe(5);
  });
});