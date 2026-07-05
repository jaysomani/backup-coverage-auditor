import { describe, it, expect } from 'vitest'
import { assessCoverage, assessAllProjects, summarize } from './coverage'

const hoursAgo = (h) => new Date(Date.now() - h * 36e5).toISOString()

describe('assessCoverage', () => {
  it('flags a project with no policies at all', () => {
    const r = assessCoverage({ $id: 'p1', name: 'Alpha' }, [], [])
    expect(r.status).toBe('no_coverage')
    expect(r.severity).toBe('high')
  })

  it('flags a project whose only policy is disabled', () => {
    const r = assessCoverage({ $id: 'p1', name: 'Alpha' }, [{ enabled: false }], [{ $createdAt: hoursAgo(1) }])
    expect(r.status).toBe('no_coverage')
  })

  it('flags a project with a policy but zero archives', () => {
    const r = assessCoverage({ $id: 'p2', name: 'Beta' }, [{ enabled: true }], [])
    expect(r.status).toBe('policy_no_archives')
    expect(r.severity).toBe('medium')
  })

  it('flags a stale backup older than 48 hours', () => {
    const r = assessCoverage({ $id: 'p3', name: 'Gamma' }, [{ enabled: true }], [{ $createdAt: hoursAgo(72) }])
    expect(r.status).toBe('stale')
    expect(r.severity).toBe('medium')
    expect(r.lastBackupAgeHours).toBeGreaterThan(48)
  })

  it('marks a project covered when the most recent backup is fresh', () => {
    const r = assessCoverage({ $id: 'p4', name: 'Delta' }, [{ enabled: true }], [{ $createdAt: hoursAgo(2) }])
    expect(r.status).toBe('covered')
    expect(r.severity).toBe('none')
  })

  it('picks the most recent archive out of an unsorted list', () => {
    const r = assessCoverage(
      { $id: 'p5', name: 'Epsilon' },
      [{ enabled: true }],
      [{ $createdAt: hoursAgo(72) }, { $createdAt: hoursAgo(1) }, { $createdAt: hoursAgo(200) }]
    )
    expect(r.status).toBe('covered')
  })

  it('ignores archives with unparseable timestamps rather than crashing', () => {
    const r = assessCoverage({ $id: 'p6', name: 'Zeta' }, [{ enabled: true }], [{ createdAt: undefined }])
    expect(r.status).toBe('policy_no_archives')
  })
})

describe('assessAllProjects / summarize', () => {
  it('sorts results with the most severe (no_coverage) first', () => {
    const results = assessAllProjects([
      { project: { $id: 'covered', name: 'Covered' }, policies: [{ enabled: true }], archives: [{ $createdAt: hoursAgo(1) }] },
      { project: { $id: 'gap', name: 'Gap' }, policies: [], archives: [] },
      { project: { $id: 'stale', name: 'Stale' }, policies: [{ enabled: true }], archives: [{ $createdAt: hoursAgo(100) }] },
    ])
    expect(results[0].status).toBe('no_coverage')
    expect(results[results.length - 1].status).toBe('covered')
  })

  it('summarizes counts by status', () => {
    const results = assessAllProjects([
      { project: { $id: 'a', name: 'A' }, policies: [], archives: [] },
      { project: { $id: 'b', name: 'B' }, policies: [], archives: [] },
      { project: { $id: 'c', name: 'C' }, policies: [{ enabled: true }], archives: [{ $createdAt: hoursAgo(1) }] },
    ])
    const summary = summarize(results)
    expect(summary.total).toBe(3)
    expect(summary.no_coverage).toBe(2)
    expect(summary.covered).toBe(1)
  })
})
