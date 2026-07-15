# Locality (LocalX) embed shell

Static demo portal styled after **LocalX** — dark navy sidebar, Campaigns table chrome, status pills, and a tall **iframe** region for **Omni** dashboards. Use this to show Locality how **signed embed URLs** are generated server-side.

Does **not** modify the GiveCampus project — this is a separate Vercel app.

## Quick start

### Production (Vercel)

**https://locality-embed-shell.vercel.app**

1. Open the site → **login** and pick a LocalX **instance** (e.g. Audacy).
2. Click **Reports** to load **LocalX Instance Performance (Embed)** with RLS applied.
3. Click **How URL signing works** to inspect the signed URL + access filter metadata.

Env vars on Vercel include `OMNI_EMBED_SECRET`, `OMNI_HOST=locality.embed-omniapp.co`, etc.

> Add `https://locality-embed-shell.vercel.app` to **Omni Admin → Embed → Allowed embedding domains**.

### Row-level security

| Piece | Value |
|-------|--------|
| User attribute | `company_name` (existing) |
| Topic | `line_item_report` |
| Access filter field | `omni_test_default__line_item_report.instance_name` |
| Bypass | `company_name = all` |

Login maps the selected instance name into `userAttributes.company_name` on the signed embed URL.

### Local static server

```bash
cd locality-embed-shell
chmod +x serve-local.sh
./serve-local.sh
```

Open **http://127.0.0.1:8773/** (manual embed URL or `vercel dev` for the signing API).

### Deploy to Vercel

```bash
cd locality-embed-shell
npm install
npx vercel deploy --prod
```

Set env vars in Vercel (see `.env.example`). `OMNI_EMBED_SECRET` is required (Omni Admin → Embed — separate from the org API key).

## Navigation

| Sidebar item | Action |
|--------------|--------|
| **Campaigns** | LocalX-looking campaigns table chrome (demo data) |
| **Reports** | Loads Omni **Advertising Command Center** (`ed6a1361`) via `/api/embed-url` |
| **Sales Hub** | Loads Omni **Channel & Platform Reporting** (`a51aba2d`) |
| **Configuration** | Paste a manual signed URL / inspect setup |
| Other items | Placeholder chrome |

## Production SSO (what prospects should see)

In the real LocalX app there is **no Omni login page**. Flow:

```text
User → LocalX → Corporate IdP (Okta/Azure AD/…)
                 │
                 ▼
         /api/sso/callback   ← validate SAML/OIDC (your code)
                 │
                 ▼
         lib/mapIdpClaims.js ← email→externalId, instance→company_name
                 │
                 ▼
         /api/embed-url      ← embedSsoDashboard() with userAttributes
                 │
                 ▼
         iframe → locality.embed-omniapp.co (Omni never talks to the IdP)
```

**Demo path:** Login → **Continue with company SSO (simulated)** → `static/sso-idp.html` posts fake claims to `/api/sso/callback`.

| File | Role |
|------|------|
| `api/sso/callback.js` | ACS / OIDC callback stub |
| `lib/mapIdpClaims.js` | Claim → Omni identity mapping |
| `api/embed-url.js` | Signed Omni embed URL |
| `static/sso-idp.html` | Fake IdP for the walkthrough |



## Omni instance

| | |
|--|--|
| App | https://locality.omniapp.co |
| Embed host | `locality.embed-omniapp.co` |
| Connection | Locality Databricks `da0f066c-7634-42e5-949a-45d2d87e82a6` |
| Model | `85a36059-60db-4796-8d93-2d6e09ff0114` |

Not an official LocalX page — demo shell for Omni embed previews only.
