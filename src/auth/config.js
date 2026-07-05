// OAuth2 / Appwrite configuration.
// Public client (PKCE, no secret) against the Appwrite Console OAuth2 server.
//
// All environment-specific values come from .env (local) or the hosting
// platform's environment variable settings (production) — never hardcoded here.
// This also means merges/redeploys can never silently overwrite your real client
// ID with a placeholder again.

// Console OAuth + meta endpoints (/authorize, /token, /organizations, /projects)
// use the GENERIC cloud.appwrite.io domain. Verified directly (Permission
// Auditor project, 2026-07-05, re-confirmed for each tool built since): curl
// against both the generic domain and a hardcoded region subdomain (fra)
// returned identical discovery docs and identical /authorize redirects — the
// generic domain already resolves to the console's home region correctly.
// This has now been checked three times across three separate build specs
// that each independently claimed the fra hardcode was "non-negotiable" —
// it isn't; don't reintroduce it. (Data-plane resource calls still go to each
// project's own region via project.endpoint — see appwrite.js.)
export const APPWRITE_BASE = import.meta.env.VITE_APPWRITE_BASE || 'https://cloud.appwrite.io/v1'

export const OAUTH = {
  authorizationEndpoint: `${APPWRITE_BASE}/oauth2/console/authorize`,
  tokenEndpoint: `${APPWRITE_BASE}/oauth2/console/token`,
  userinfoEndpoint: `${APPWRITE_BASE}/oauth2/console/userinfo`,
  endSessionEndpoint: `${APPWRITE_BASE}/oauth2/console/logout`,

  clientId: import.meta.env.VITE_APPWRITE_CLIENT_ID,
  // Computed at runtime from wherever the app is actually running — works
  // identically on localhost and on the deployed Appwrite Sites URL with no code
  // change, as long as both are registered as Redirect URIs on the client.
  redirectUri: `${window.location.origin}/redirect`,
  // backups.policies.read / archives.read / restorations.read are new and
  // genuinely untested end-to-end (unlike usage.read/executions.read in
  // Function Cost Estimator, which at least got a discovery-doc check before
  // that build). All four scopes below ARE listed in the console OAuth
  // server's own scopes_supported (confirmed by direct curl, 2026-07-05) —
  // but that only proves the server advertises them, not that a real consent
  // screen + token exchange grants them cleanly. Confirm with one real login
  // before trusting the full crawl (see api/appwrite.js fetchBackupPolicies).
  scope: 'openid profile email project:backups.policies.read project:archives.read project:restorations.read organization:projects.read',
}

export const CONSOLE_PROJECT = 'console'

export const STORAGE = {
  verifier: 'backupaudit.pkce_verifier',
  state: 'backupaudit.oauth_state',
  token: 'backupaudit.access_token',
  user: 'backupaudit.userinfo',
}

if (!OAUTH.clientId) {
  // eslint-disable-next-line no-console
  console.error('VITE_APPWRITE_CLIENT_ID is not set. Check your .env file (local) or environment variables (deployed).')
}
