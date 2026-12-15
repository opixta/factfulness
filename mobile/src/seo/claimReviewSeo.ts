import type { Claim, Evidence } from "@/data/types";
import type { FactScoreResult } from "@/scoring/types";

export type ClaimReviewMeta = {
  title: string;
  description: string;
  canonicalPath: string;
  claimText: string;
  verdict: string;
  publishedIso: string;
  evidenceUrl?: string;
};

export function buildClaimReviewMeta(input: {
  claim: Claim;
  topicTitle: string;
  fact: FactScoreResult;
  evidence: Evidence[];
  webBaseUrl: string;
}): ClaimReviewMeta {
  const snippet = input.claim.text.trim();
  const short =
    snippet.length > 120 ? `${snippet.slice(0, 120)}…` : snippet;
  const canonicalPath = `/claim/${input.claim.id}`;
  return {
    title: `Factfulness — ${short}`,
    description: `토픽 「${input.topicTitle}」의 명제 검증 결과: ${input.fact.status}.`,
    canonicalPath,
    claimText: input.claim.text,
    verdict: input.fact.status,
    publishedIso: new Date().toISOString(),
    evidenceUrl: input.evidence.find((e) => e.url?.trim())?.url,
  };
}

/** Returns JSON-LD only for resolved fact/lie verdicts (not pending). */
export function buildClaimReviewJsonLd(
  meta: ClaimReviewMeta,
  webBaseUrl: string,
): Record<string, unknown> | null {
  if (meta.verdict !== "fact" && meta.verdict !== "lie") return null;
  const ratingValue = meta.verdict === "fact" ? 5 : 1;
  const alternateName = meta.verdict === "fact" ? "Fact" : "Lie";
  const canonical = `${webBaseUrl.replace(/\/$/, "")}${meta.canonicalPath}`;
  const claimReviewed: Record<string, unknown> = {
    "@type": "Claim",
    text: meta.claimText,
  };
  if (meta.evidenceUrl) {
    claimReviewed.appearance = meta.evidenceUrl;
  }
  return {
    "@context": "https://schema.org",
    "@type": "ClaimReview",
    url: canonical,
    claimReviewed,
    reviewRating: {
      "@type": "Rating",
      ratingValue,
      bestRating: 5,
      worstRating: 1,
      alternateName,
    },
    author: { "@type": "Organization", name: "Factfulness" },
    datePublished: meta.publishedIso,
  };
}