/**
 * ============================================================================
 * PRODUCTION SEAM — IdP claims → Omni embed identity
 * ============================================================================
 *
 * In a real LocalX deployment, your IdP (Okta / Azure AD / Ping / etc.)
 * authenticates the user and POSTs/redirects a SAML assertion or OIDC
 * tokens to YOUR app’s callback (ACS / OAuth redirect URI).
 *
 * YOUR backend then:
 *   1. Validates the assertion/token (signature, audience, expiry)  ← not Omni
 *   2. Extracts claims (email, name, groups, instance, …)
 *   3. Maps those claims into Omni embed fields via mapIdpClaims()
 *   4. Calls embedSsoDashboard() /api/embed-url with the mapped result
 *
 * Omni never talks to your IdP. Omni only sees the signed embed URL that
 * YOUR server generates after the IdP handshake succeeds.
 *
 * This file is the single place prospects should look to understand
 * “where do our SSO attributes become Omni userAttributes?”
 */

/**
 * @typedef {Object} IdpClaims
 * @property {string} [sub]            Stable IdP subject id
 * @property {string} [email]
 * @property {string} [name]
 * @property {string} [given_name]
 * @property {string} [family_name]
 * @property {string|string[]} [groups]
 * @property {string} [instance]       Custom claim — LocalX instance name
 * @property {string} [company_name]   Alternate claim name some IdPs use
 * @property {string} [localx_instance]
 * @property {boolean} [is_admin]
 */

/**
 * @typedef {Object} OmniEmbedIdentity
 * @property {string} externalId       Omni embed user key (usually email)
 * @property {string} name             Display name
 * @property {Record<string, string|string[]>} userAttributes
 * @property {{ claim: string, omniField: string, value: unknown }[]} mappingTrace
 *   Human-readable trace for demos / debugging
 */

/**
 * Map validated IdP claims → Omni embed identity + RLS attributes.
 *
 * Adjust the claim names below to match whatever Locality’s IdP emits
 * (e.g. `https://localx.io/claims/instance` → instance).
 *
 * @param {IdpClaims} claims
 * @returns {OmniEmbedIdentity}
 */
function mapIdpClaims(claims) {
  if (!claims || typeof claims !== 'object') {
    throw new Error('mapIdpClaims: claims object required');
  }

  const email = String(claims.email || '').trim();
  const name =
    String(claims.name || '').trim() ||
    [claims.given_name, claims.family_name].filter(Boolean).join(' ').trim() ||
    email ||
    'Unknown User';

  // Prefer explicit admin flag / group membership for unfiltered access.
  const groups = Array.isArray(claims.groups)
    ? claims.groups
    : claims.groups
      ? [claims.groups]
      : [];
  const isAdmin =
    claims.is_admin === true ||
    groups.some((g) => /admin|omni-admin|localx-admin/i.test(String(g)));

  // Instance claim — this becomes Omni userAttributes.company_name,
  // which drives the line_item_report access_filter on instance_name.
  const instanceClaim =
    claims.localx_instance ||
    claims.instance ||
    claims.company_name ||
    '';

  const companyName = isAdmin ? 'all' : String(instanceClaim).trim();

  if (!email) {
    throw new Error('mapIdpClaims: email claim is required (maps to Omni externalId)');
  }
  if (!companyName) {
    throw new Error(
      'mapIdpClaims: instance / company_name claim required for RLS (or is_admin / admin group)',
    );
  }

  /** @type {OmniEmbedIdentity['mappingTrace']} */
  const mappingTrace = [
    { claim: 'email', omniField: 'externalId', value: email },
    { claim: 'name | given_name+family_name', omniField: 'name', value: name },
    {
      claim: isAdmin
        ? 'is_admin / groups→admin → bypass'
        : 'localx_instance | instance | company_name',
      omniField: 'userAttributes.company_name',
      value: companyName,
    },
  ];

  return {
    externalId: email,
    name,
    // company_name is a SINGLE-VALUE string attribute in this Omni org
    userAttributes: {
      company_name: companyName,
    },
    mappingTrace,
  };
}

module.exports = { mapIdpClaims };
