# Expo web SEO (ClaimReview)

## What the app emits

On `claim/[id]` (web only), `expo-router/head` sets `<title>`, description, canonical, OpenGraph tags, and optional schema.org **ClaimReview** JSON-LD when the verdict is **fact** or **lie**. **Pending** claims omit `reviewRating` so crawlers are not given a misleading score.

## Static export limitation

`npm run export:web` produces static HTML per route snapshot. Claim text, verdicts, and consensus summaries loaded only at runtime (API mode) are **not** present in the exported HTML for arbitrary claim IDs unless you pre-render those routes at build time. Search engines that execute JavaScript may still see Head updates after hydration.

## Crawler-friendly backend (API mode)

When the FastAPI backend is deployed, use:

- `GET /v1/public/claims/{id}/claimreview` — minimal HTML + JSON-LD
- `GET /v1/sitemap.xml` — claim URLs using `PUBLIC_WEB_BASE_URL`

Point `PUBLIC_WEB_BASE_URL` (backend) and `EXPO_PUBLIC_WEB_BASE_URL` (mobile) at the same public web origin.