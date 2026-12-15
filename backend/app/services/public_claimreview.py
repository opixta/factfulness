"""Build ClaimReview schema.org payloads for SEO."""
from __future__ import annotations

from typing import Any

from app.models import Claim, ClaimScore, Evidence, Topic


def claim_seo_meta(
    claim: Claim,
    topic: Topic,
    score: ClaimScore | None,
    evidence: Evidence | None,
    web_base: str,
) -> dict[str, Any]:
    status = score.fact_status if score else "pending"
    snippet = claim.text.strip()
    if len(snippet) > 120:
        snippet = snippet[:120] + "…"
    title = f"Factfulness — {snippet}"
    description = f"토픽 「{topic.title}」의 명제 검증 결과: {status}."
    canonical = f"{web_base}/claim/{claim.id}"
    return {
        "title": title,
        "description": description,
        "canonical": canonical,
        "claim_text": claim.text,
        "topic_title": topic.title,
        "verdict": status,
        "published": (score.computed_at.isoformat() if score else claim.created_at.isoformat()),
        "evidence_url": evidence.url if evidence else None,
    }


def build_claimreview_jsonld(meta: dict[str, Any]) -> dict[str, Any] | None:
    verdict = meta["verdict"]
    if verdict not in ("fact", "lie"):
        return None
    rating_value = 5 if verdict == "fact" else 1
    alternate = "Fact" if verdict == "fact" else "Lie"
    claim_reviewed: dict[str, Any] = {
        "@type": "Claim",
        "text": meta["claim_text"],
    }
    if meta.get("evidence_url"):
        claim_reviewed["appearance"] = meta["evidence_url"]
    return {
        "@context": "https://schema.org",
        "@type": "ClaimReview",
        "url": meta["canonical"],
        "claimReviewed": claim_reviewed,
        "reviewRating": {
            "@type": "Rating",
            "ratingValue": rating_value,
            "bestRating": 5,
            "worstRating": 1,
            "alternateName": alternate,
        },
        "author": {"@type": "Organization", "name": "Factfulness"},
        "datePublished": meta["published"],
    }