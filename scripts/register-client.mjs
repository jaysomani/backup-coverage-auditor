// Probe / helper for OAuth 2.0 Dynamic Client Registration (RFC 7591) against
// the Appwrite *console* authorization server. The console discovery doc
// (https://cloud.appwrite.io/v1/oauth2/console/.well-known/openid-configuration)
// exposes a `registration_endpoint`, so this self-registers a public PKCE
// client whose redirect_uris cover both the local dev server and the hosted
// deploy.
//
// This registration has no registration_access_token/registration_client_uri
// in its response, so a registered client's redirect_uris can't be patched
// later — list every redirect URI (dev + all hosted domains) up front in one
// call, and re-register (getting a new client_id) whenever a new host needs
// to be added.
//
// Usage: node scripts/register-client.mjs
const REGISTRATION_ENDPOINT = 'https://cloud.appwrite.io/v1/oauth2/console/register'

const body = {
  client_name: 'Backup Coverage Auditor',
  redirect_uris: [
    'http://localhost:3003/redirect',
    'https://backup-coverage-auditor.appwrite.network/redirect',
  ],
  token_endpoint_auth_method: 'none', // public client (PKCE)
  grant_types: ['authorization_code', 'refresh_token'],
  response_types: ['code'],
  application_type: 'web',
  scope: 'openid profile email project:backups.policies.read project:archives.read project:restorations.read organization:projects.read',
}

const res = await fetch(REGISTRATION_ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify(body),
})

const text = await res.text()
console.log('HTTP', res.status, res.statusText)
console.log('---')
console.log(text)
