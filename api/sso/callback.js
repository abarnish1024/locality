/**
 * ============================================================================
 * /api/sso/callback — Simulated IdP ACS / OIDC redirect handler
 * ============================================================================
 *
 * PRODUCTION (what LocalX would ship):
 *   IdP ──SAML POST / OIDC code──▶  YOUR /sso/callback
 *                                      │
 *                                      ├─ validate signature / token
 *                                      ├─ mapIdpClaims(claims)
 *                                      ├─ establish app session (cookie/JWT)
 *                                      └─ redirect into the portal
 *
 *   Later, when the portal loads Reports:
 *     browser ──GET /api/embed-url──▶  YOUR signer
 *                                        └─ embedSsoDashboard({
 *                                             externalId, name, userAttributes
 *                                           }) from the session
 *
 * THIS DEMO:
 *   The fake IdP page (sso-idp.html) POSTs JSON claims here.
 *   We run the SAME mapIdpClaims() mapper production would use,
 *   then return the mapped identity so the browser can stash a session
 *   and continue into the portal. No real cryptographic validation.
 *
 * Omni is not involved until /api/embed-url signs the embed URL.
 */

const { mapIdpClaims } = require('../../lib/mapIdpClaims');

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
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
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method not allowed',
      hint: 'Production ACS accepts POST from the IdP. This demo expects POST JSON claims.',
    });
  }

  try {
    const body = await readJsonBody(req);
    // In production this would be parsed/validated SAML or OIDC claims.
    const claims = body.claims || body;

    /*
     * >>> THIS IS THE PRODUCTION HOOK <<<
     * After IdP validation succeeds, call mapIdpClaims() exactly once.
     * Do not pass raw IdP claims into Omni — always map explicitly.
     */
    const identity = mapIdpClaims(claims);

    return res.status(200).json({
      ok: true,
      mode: 'simulated-sso-callback',
      note:
        'Claims mapped with lib/mapIdpClaims.js — same function production would call after real IdP validation.',
      identity,
      next: {
        establishSession: 'Store identity in your app session (cookie / JWT).',
        signEmbed:
          'GET /api/embed-url?externalId=…&name=…&companyName=… using identity.userAttributes.company_name',
      },
    });
  } catch (err) {
    return res.status(400).json({
      error: 'SSO callback failed',
      detail: err.message,
      file: 'api/sso/callback.js → lib/mapIdpClaims.js',
    });
  }
};
