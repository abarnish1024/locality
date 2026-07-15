/**
 * Vercel serverless: fresh signed Omni embed URL per request.
 * Secret stays server-side (OMNI_EMBED_SECRET env var).
 *
 * Locality instance: https://locality.omniapp.co
 * RLS: userAttributes.company_name → line_item_report.instance_name access filter
 *
 * ---------------------------------------------------------------------------
 * PRODUCTION AUTH FLOW (SSO) — read this with api/sso/callback.js
 * ---------------------------------------------------------------------------
 *   1. User hits LocalX → redirect to corporate IdP (Okta / Azure AD / …)
 *   2. IdP authenticates → SAML/OIDC callback to YOUR /api/sso/callback
 *   3. YOUR backend validates the assertion, then mapIdpClaims(claims)
 *      (see lib/mapIdpClaims.js) → { externalId, name, userAttributes }
 *   4. Portal calls THIS endpoint with those values (from the app session)
 *   5. We sign an Omni embed URL; Omni never talks to the IdP
 *
 * This function is step 4–5 only. It does not perform SSO.
 */
const { embedSsoDashboard } = require('@omni-co/embed');

// LocalX Instance Performance (Embed)
// https://locality.omniapp.co/dashboards/9fff1a24
const DEFAULT_DASHBOARD_ID = '9fff1a24';

// Channel & Platform Reporting
const CHANNEL_DASHBOARD_ID = 'a51aba2d';

const DEFAULT_CONNECTION_ID = 'da0f066c-7634-42e5-949a-45d2d87e82a6';
const DEFAULT_MODEL_ID = '85a36059-60db-4796-8d93-2d6e09ff0114';
const DEFAULT_EMBED_MODEL_ROLE = 'Querier';
const DEFAULT_EMBED_CONNECTION_ROLE = 'QUERIER';

const DASHBOARDS = {
  home: DEFAULT_DASHBOARD_ID,
  campaigns: DEFAULT_DASHBOARD_ID,
  reports: DEFAULT_DASHBOARD_ID,
  advertising: DEFAULT_DASHBOARD_ID,
  channel: CHANNEL_DASHBOARD_ID,
  'sales-hub': DEFAULT_DASHBOARD_ID,
  accounts: DEFAULT_DASHBOARD_ID,
};

function buildEmbedHost() {
  return process.env.OMNI_HOST || `${process.env.OMNI_ORGANIZATION_NAME || 'locality'}.embed-omniapp.co`;
}

function buildEmbedRoles() {
  const connectionId = process.env.OMNI_CONNECTION_ID || DEFAULT_CONNECTION_ID;
  const modelId = process.env.OMNI_MODEL_ID || DEFAULT_MODEL_ID;
  const modelRole = process.env.OMNI_EMBED_MODEL_ROLE || DEFAULT_EMBED_MODEL_ROLE;
  const connectionRole =
    process.env.OMNI_EMBED_CONNECTION_ROLE || DEFAULT_EMBED_CONNECTION_ROLE;

  return {
    connectionRoles: { [connectionId]: connectionRole },
    modelRoles: { [modelId]: modelRole },
  };
}

module.exports = async (req, res) => {
  const origin = req.headers.origin || req.headers.referer || '';
  const allowed =
    !origin ||
    origin.includes('localhost') ||
    origin.includes('127.0.0.1') ||
    origin.includes('vercel.app');
  if (allowed && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secret = process.env.OMNI_EMBED_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'OMNI_EMBED_SECRET not configured' });
  }

  const view = (req.query && req.query.view) || 'reports';
  const contentId =
    (req.query && req.query.contentId) ||
    DASHBOARDS[view] ||
    process.env.OMNI_CONTENT_ID ||
    DEFAULT_DASHBOARD_ID;

  const externalId =
    (req.query && req.query.externalId) ||
    process.env.OMNI_EXTERNAL_ID ||
    'holly.schomann@locality.com';
  const name =
    (req.query && req.query.name) || process.env.OMNI_NAME || 'Holly Schomann';

  // RLS attribute — maps to access_filters.user_attribute: company_name
  const companyName =
    (req.query && (req.query.companyName || req.query.instance || req.query.company_name)) ||
    process.env.OMNI_COMPANY_NAME ||
    'Audacy';

  const accessBoost = process.env.OMNI_ACCESS_BOOST !== 'false';
  const preserveEntityFolderContentRole =
    process.env.OMNI_PRESERVE_ENTITY_FOLDER_CONTENT_ROLE === 'true';
  const host = buildEmbedHost();
  const roles = buildEmbedRoles();

  const userAttributes = {
    // company_name is a single-value String attribute (not multi-value)
    company_name: companyName,
  };

  try {
    const url = await embedSsoDashboard({
      contentId,
      externalId,
      name,
      secret,
      host,
      accessBoost,
      preserveEntityFolderContentRole,
      prefersDark: 'false',
      userAttributes,
      uiSettings: {
        showNavigation: false,
        showSave: false,
      },
      ...roles,
    });

    return res.status(200).json({
      url,
      contentId,
      view,
      host,
      embedType: 'dashboard',
      externalId,
      name,
      userAttributes,
      accessFilter: {
        field: 'omni_test_default__line_item_report.instance_name',
        userAttribute: 'company_name',
        value: companyName,
        valuesForUnfiltered: ['all'],
      },
      signing: {
        method: 'standard-sso',
        sdk: '@omni-co/embed embedSsoDashboard()',
        host,
        contentPath: `/embed/dashboards/${contentId}`,
      },
      embedModelRole: process.env.OMNI_EMBED_MODEL_ROLE || DEFAULT_EMBED_MODEL_ROLE,
      embedConnectionRole:
        process.env.OMNI_EMBED_CONNECTION_ROLE || DEFAULT_EMBED_CONNECTION_ROLE,
    });
  } catch (err) {
    console.error('Omni embed URL error:', err.message);
    return res.status(500).json({
      error: 'Failed to generate embed URL',
      detail: err.message,
    });
  }
};
