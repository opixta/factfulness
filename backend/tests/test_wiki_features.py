import uuid
from datetime import datetime, timezone

from app.models import Claim, ClaimConsensusSummary, Comment, Topic, User, slug_uuid
from app.services.seed_data import load_seed_from_file


def _auth_headers(external_id: str = "wiki-editor", name: str = "wiki"):
    return {
        "X-Dev-User-External-Id": external_id,
        "X-Dev-Display-Name": name,
    }


def test_verdict_history_lists_initial_compute(client, db_session):
    load_seed_from_file(db_session)
    db_session.commit()
    claim_id = slug_uuid("c1")
    r = client.get(f"/v1/claims/{claim_id}/verdict-history")
    assert r.status_code == 200
    history = r.json()["history"]
    assert len(history) >= 1
    assert history[0]["newVerdict"] in ("fact", "lie", "pending")


def test_consensus_patch_and_revision_conflict(client, db_session):
    load_seed_from_file(db_session)
    db_session.add(
        User(
            external_id="wiki-editor",
            display_name="wiki",
            nickname_confirmed_at=datetime.now(timezone.utc),
        )
    )
    db_session.commit()
    claim_id = slug_uuid("c1")
    h = _auth_headers()
    r1 = client.patch(
        f"/v1/claims/{claim_id}/consensus",
        headers=h,
        json={"body": "합의 요약 첫 버전", "baseRevision": 0},
    )
    assert r1.status_code == 200
    body = r1.json()
    assert body["revision"] == 1
    r_stale = client.patch(
        f"/v1/claims/{claim_id}/consensus",
        headers=h,
        json={"body": "stale", "baseRevision": 0},
    )
    assert r_stale.status_code == 409
    r2 = client.patch(
        f"/v1/claims/{claim_id}/consensus",
        headers=h,
        json={"body": "합의 요약 둘째 버전", "baseRevision": 1},
    )
    assert r2.status_code == 200
    revs = client.get(f"/v1/claims/{claim_id}/consensus/revisions")
    assert revs.status_code == 200
    assert len(revs.json()["revisions"]) == 2


def test_consensus_report_auto_hide(client, db_session):
    load_seed_from_file(db_session)
    claim_id = slug_uuid("c2")
    editor = User(
        external_id="consensus-author",
        display_name="author",
        nickname_confirmed_at=datetime.now(timezone.utc),
    )
    db_session.add(editor)
    db_session.flush()
    db_session.add(
        ClaimConsensusSummary(
            claim_id=claim_id,
            body="report me",
            revision=1,
            author_id=editor.id,
        )
    )
    db_session.commit()
    for i in range(3):
        headers = _auth_headers(f"rep-{i}", f"r{i}")
        r = client.post(
            "/v1/content/report",
            headers=headers,
            json={"targetType": "consensus", "targetId": str(claim_id)},
        )
        assert r.status_code == 200
    assert r.json()["hidden"] is True
    got = client.get(f"/v1/claims/{claim_id}/consensus")
    assert got.json()["consensus"] is None


def test_fulltext_finds_comment_and_consensus(client, db_session):
    load_seed_from_file(db_session)
    claim_id = slug_uuid("c1")
    topic_id = db_session.get(Claim, claim_id).topic_id  # type: ignore[union-attr]
    db_session.add(
        Comment(
            claim_id=claim_id,
            user_id=db_session.query(User).first().id,
            body="unicorn-keyword-xyzzy comment",
        )
    )
    editor = db_session.query(User).first()
    db_session.add(
        ClaimConsensusSummary(
            claim_id=claim_id,
            body="consensus unicorn-keyword-xyzzy summary",
            revision=1,
            author_id=editor.id,
        )
    )
    db_session.commit()
    r = client.get("/v1/search", params={"q": "unicorn-keyword-xyzzy"})
    assert r.status_code == 200
    types = {h["type"] for h in r.json()["hits"]}
    assert "comment" in types
    assert "consensus" in types


def test_public_claimreview_and_sitemap(client, db_session):
    load_seed_from_file(db_session)
    db_session.commit()
    claim_id = slug_uuid("c1")
    r = client.get(f"/v1/public/claims/{claim_id}/claimreview")
    assert r.status_code == 200
    assert "application/ld+json" in r.text or "ClaimReview" in r.text
    sm = client.get("/v1/sitemap.xml")
    assert sm.status_code == 200
    assert f"/claim/{claim_id}" in sm.text


def test_migration_wiki_tables_exist(db_session):
    """Smoke: Alembic head created wiki tables (session fixture runs upgrade)."""
    from sqlalchemy import inspect

    insp = inspect(db_session.bind)
    names = set(insp.get_table_names())
    assert "claim_verdict_history" in names
    assert "claim_consensus_summaries" in names