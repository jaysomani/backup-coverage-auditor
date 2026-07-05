import { APPWRITE_BASE, CONSOLE_PROJECT } from '../auth/config'
import { getToken } from '../auth/oauth'

const PAGE_SIZE = 100

function authHeaders(projectId = CONSOLE_PROJECT, admin = false) {
  const token = getToken()
  const headers = {
    Authorization: `Bearer ${token}`,
    'X-Appwrite-Project': projectId,
    'Content-Type': 'application/json',
  }
  // Data-plane resource routes require X-Appwrite-Mode: admin alongside the
  // Bearer token (confirmed in Permission Auditor). Meta-routes (organizations,
  // projects) must NOT set it — they already work without it, so only the
  // project resource fetchers pass admin=true here.
  if (admin) headers['X-Appwrite-Mode'] = 'admin'
  return headers
}

// Meta/console calls — always hit the OAuth server's own base (APPWRITE_BASE) with
// the console project. These are proven working (organizations, projects).
async function apiGet(path, search, extraHeaders) {
  const url = `${APPWRITE_BASE}${path}${search ? `?${search}` : ''}`
  const res = await fetch(url, { headers: { ...authHeaders(), ...extraHeaders } })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try { detail = (await res.json()).message || detail } catch {}
    throw new Error(`${path} — ${detail}`)
  }
  return res.json()
}

// ---- Organizations (proven working) ----
export async function fetchAllOrganizations() {
  const organizations = []
  let offset = 0
  let total = 0
  do {
    const search = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) }).toString()
    const page = await apiGet('/oauth2/console/organizations', search)
    total = page.total ?? 0
    const batch = page.organizations || []
    organizations.push(...batch)
    offset += batch.length
    if (batch.length === 0) break
  } while (organizations.length < total)
  return { total, organizations }
}

// ---- Flat list of every project the user granted on the consent screen. Each
// entry carries its OWN endpoint — projects can live on a different regional
// API URL than the OAuth server — so resource calls below MUST route through
// project.endpoint, not APPWRITE_BASE. No org loop needed.
export async function fetchAllProjects() {
  const projects = []
  let offset = 0
  let total = 0
  do {
    const search = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) }).toString()
    const page = await apiGet('/oauth2/console/projects', search)
    total = page.total ?? 0
    const batch = page.projects || []
    projects.push(...batch)
    offset += batch.length
    if (batch.length === 0) break
  } while (projects.length < total)
  return { total, projects }
}

// Normalize a project's endpoint into a base URL our routes can be appended to.
// Our paths start with /backups/... (no version prefix), and APPWRITE_BASE ends
// in /v1 — so the project endpoint must too. We don't yet know for certain
// whether the `endpoint` field from /oauth2/console/projects includes /v1, so
// trim trailing slashes and append /v1 only if it's absent.
function normalizeBase(endpoint) {
  if (!endpoint) return APPWRITE_BASE
  const trimmed = endpoint.replace(/\/+$/, '')
  return /\/v\d+$/.test(trimmed) ? trimmed : `${trimmed}/v1`
}

function projectContext(project) {
  const base = normalizeBase(project.endpoint)
  const projectId = project.$id || project.id
  return { base, projectId }
}

// Data-plane call routed through the project's own endpoint, with admin=true so
// authHeaders() adds the confirmed X-Appwrite-Mode: admin header.
async function apiGetForProject(project, path, search) {
  const { base, projectId } = projectContext(project)
  const url = `${base}${path}${search ? `?${search}` : ''}`
  const res = await fetch(url, { headers: authHeaders(projectId, true) })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try { detail = (await res.json()).message || detail } catch {}
    throw new Error(`${path} — ${detail}`)
  }
  return res.json()
}

// ---- Backup resources (via each project's OWN endpoint) ----
// UNCONFIRMED paths — follow Appwrite's general REST convention seen elsewhere
// (plural resource name off the project root), but this is a genuinely new
// area (backups.*/archives.*/restorations.* scopes untested before this tool).
// Confirm with one manual call before trusting the full crawl.
export function fetchBackupPolicies(project) {
  return apiGetForProject(project, '/backups/policies')
}

export function fetchArchives(project) {
  return apiGetForProject(project, '/backups/archives')
}

export function fetchRestorations(project) {
  return apiGetForProject(project, '/backups/restorations')
}
