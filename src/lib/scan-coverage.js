import { fetchAllProjects, fetchBackupPolicies, fetchArchives, fetchRestorations } from '../api/appwrite'
import { assessAllProjects } from './coverage'

// Crawls every project the user authorized -> backup policies + archives +
// restorations, then runs the coverage assessment. Per-project failures are
// collected into `errors` rather than aborting the whole scan — same pattern
// as Permission Auditor's scan.js.
export async function runCoverageScan(onProgress = () => {}) {
  const errors = []
  const projectData = []

  const { projects } = await fetchAllProjects()

  for (let i = 0; i < projects.length; i++) {
    const project = projects[i]
    const label = project.name || project.$id
    onProgress({ current: i + 1, total: projects.length, name: label })

    let policies = []
    let archives = []
    let restorationCount = null

    try {
      const p = await fetchBackupPolicies(project)
      policies = p.policies || p.data || []
    } catch (e) {
      errors.push(`Backup policies in "${label}": ${e.message}`)
    }

    try {
      const a = await fetchArchives(project)
      archives = a.archives || a.data || []
    } catch (e) {
      errors.push(`Archives in "${label}": ${e.message}`)
    }

    try {
      const r = await fetchRestorations(project)
      const list = r.restorations || r.data || []
      restorationCount = list.length
    } catch (e) {
      errors.push(`Restorations in "${label}": ${e.message}`)
    }

    projectData.push({ project, policies, archives, restorationCount })
  }

  const results = assessAllProjects(projectData).map((result) => {
    const match = projectData.find((pd) => (pd.project.$id || pd.project.id) === result.projectId)
    return { ...result, restorationCount: match?.restorationCount ?? null }
  })

  return {
    projectsScanned: projects.length,
    results,
    errors,
  }
}
