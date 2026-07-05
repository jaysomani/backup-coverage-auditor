// Given a project and its fetched policies/archives, produce one coverage
// verdict. Pure function, no side effects — easy to unit test with fixtures,
// same pattern as Permission Auditor's rules.

export const SEVERITY_ORDER = { high: 0, medium: 1, low: 2, none: 3 }

// Not confirmed against real Appwrite policy scheduling options (daily?
// configurable interval?) — this is a reasonable flat default per the build
// spec, not something verified against actual policy data. Once real policy
// shapes are visible, prefer comparing against what the project's OWN policy
// promises (e.g. its schedule/interval field) over this fixed constant.
const STALE_AFTER_HOURS = 48

function archiveTimestamp(archive) {
  const raw = archive?.createdAt || archive?.$createdAt
  return raw ? new Date(raw).getTime() : NaN
}

export function assessCoverage(project, policies, archives) {
  const projectId = project.$id || project.id
  const projectName = project.name || projectId
  const activePolicies = (policies || []).filter((p) => p.enabled !== false)

  if (activePolicies.length === 0) {
    return {
      projectId,
      projectName,
      status: 'no_coverage',
      severity: 'high',
      lastBackupAgeHours: null,
      message: `"${projectName}" has no active backup policy. If something goes wrong, there is no automated recovery point.`,
    }
  }

  const sortedArchives = (archives || [])
    .filter((a) => !Number.isNaN(archiveTimestamp(a)))
    .slice()
    .sort((a, b) => archiveTimestamp(b) - archiveTimestamp(a))
  const mostRecentArchive = sortedArchives[0]

  if (!mostRecentArchive) {
    return {
      projectId,
      projectName,
      status: 'policy_no_archives',
      severity: 'medium',
      lastBackupAgeHours: null,
      message: `"${projectName}" has a backup policy configured, but no completed backup archives exist yet.`,
    }
  }

  const ageHours = (Date.now() - archiveTimestamp(mostRecentArchive)) / 36e5

  if (ageHours > STALE_AFTER_HOURS) {
    return {
      projectId,
      projectName,
      status: 'stale',
      severity: 'medium',
      lastBackupAgeHours: ageHours,
      message: `"${projectName}"'s most recent backup is ${Math.round(ageHours / 24)} day(s) old.`,
    }
  }

  return {
    projectId,
    projectName,
    status: 'covered',
    severity: 'none',
    lastBackupAgeHours: ageHours,
    message: `"${projectName}" has an active policy and a recent backup (${Math.round(ageHours)}h old).`,
  }
}

export function assessAllProjects(projectData) {
  const results = projectData.map(({ project, policies, archives }) => assessCoverage(project, policies, archives))
  results.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
  return results
}

export function summarize(results) {
  return results.reduce(
    (acc, r) => {
      acc.total += 1
      acc[r.status] = (acc[r.status] || 0) + 1
      return acc
    },
    { total: 0, no_coverage: 0, policy_no_archives: 0, stale: 0, covered: 0 }
  )
}
