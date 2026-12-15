"""Crawler-oriented ClaimReview HTML/JSON-LD and sitemap."""
from __future__ import annotations

import uuid
from xml.etree.ElementTree import Element, SubElement, tostring

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import Claim, ClaimScore, Evidence, Topic
from app.services.public_claimreview import build_claimreview_jsonld, claim_seo_meta

router = APIRouter(tags=["public"])


@router.get("/public/claims/{claim_id}/claimreview")
def claim_review_page(claim_id: uuid.UUID, db: Session = Depends(get_db)) -> Response:
    claim = db.get(Claim, claim_id)
    if not claim or claim.hidden_at:
        raise HTTPException(status_code=404)
    topic = db.get(Topic, claim.topic_id)
    if not topic or topic.hidden_at:
        raise HTTPException(status_code=404)
    score = db.get(ClaimScore, claim_id)
    evidence = (
        db.query(Evidence)
        .filter(Evidence.claim_id == claim_id, Evidence.status == "active", Evidence.url.isnot(None))
        .order_by(Evidence.created_at.asc())
        .first()
    )
    base = settings.public_web_base_url.rstrip("/")
    meta = claim_seo_meta(claim, topic, score, evidence, base)
    json_ld = build_claimreview_jsonld(meta)
    import html as html_lib
    import json

    title = html_lib.escape(meta["title"])
    desc = html_lib.escape(meta["description"])
    canonical = html_lib.escape(meta["canonical"])
    html = f"""<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8"/>
<title>{title}</title>
<meta name="description" content="{desc}"/>
<link rel="canonical" href="{canonical}"/>
<meta property="og:title" content="{title}"/>
<meta property="og:description" content="{desc}"/>
<meta property="og:url" content="{canonical}"/>
<script type="application/ld+json">{json.dumps(json_ld, ensure_ascii=False)}</script>
</head><body><p>Factfulness claim review. Open the <a href="{canonical}">interactive claim page</a>.</p></body></html>"""
    return Response(content=html, media_type="text/html; charset=utf-8")


@router.get("/sitemap.xml")
def sitemap(db: Session = Depends(get_db)) -> Response:
    base = settings.public_web_base_url.rstrip("/")
    urlset = Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    claims = db.query(Claim).filter(Claim.hidden_at.is_(None)).all()
    for c in claims:
        url = SubElement(urlset, "url")
        loc = SubElement(url, "loc")
        loc.text = f"{base}/claim/{c.id}"
    xml = b'<?xml version="1.0" encoding="UTF-8"?>' + tostring(urlset)
    return Response(content=xml, media_type="application/xml")