import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getToken, getStoredUser, logout } from '../auth/oauth'
import { runCoverageScan } from '../lib/scan-coverage'
import { summarize } from '../lib/coverage'
import { generateReport } from '../pdf/report'

const FILTERS = ['all', 'no_coverage', 'stale', 'policy_no_archives', 'covered']
const STATUS_LABEL = {
  no_coverage: 'No coverage',
  stale: 'Stale',
  policy_no_archives: 'Policy, no archives yet',
  covered: 'Covered',
}
const STATUS_BADGE_TONE = {
  no_coverage: 'high',
  stale: 'medium',
  policy_no_archives: 'medium',
  covered: 'covered',
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState('loading') // loading | done | error
  const [progress, setProgress] = useState({ current: 0, total: 0, name: '' })
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const started = useRef(false)

  useEffect(() => {
    if (!getToken()) {
      navigate('/', { replace: true })
      return
    }
    if (started.current) return
    started.current = true

    ;(async () => {
      try {
        const res = await runCoverageScan(setProgress)
        setResult(res)
        setPhase('done')
      } catch (e) {
        setError(e.message)
        setPhase('error')
      }
    })()
  }, [navigate])

  const user = getStoredUser()
  const results = result?.results || []
  const summary = summarize(results)
  const visible = filter === 'all' ? results : results.filter((r) => r.status === filter)

  function handleExport() {
    generateReport({ results, summary, projectsScanned: result?.projectsScanned || 0, user })
  }

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  const pct = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : null

  return (
    <div className="page">
      <header className="topbar">
        <div className="topbar__brand">Backup Coverage Auditor</div>
        <div className="topbar__right">
          {user?.email && <span className="topbar__user">{user.email}</span>}
          <button className="btn btn--ghost" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <main className="dashboard">
        {phase === 'loading' && (
          <div className="card">
            <h2>Scanning your Appwrite projects…</h2>
            <p className="muted">
              {progress.total > 0
                ? `Scanning ${progress.name} (${progress.current}/${progress.total})…`
                : 'Discovering authorized projects…'}
            </p>
            <div className="progress">
              <div
                className={`progress__bar ${pct === null ? 'progress__bar--indeterminate' : ''}`}
                style={pct === null ? undefined : { width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        {phase === 'error' && (
          <div className="card">
            <h2>Scan failed</h2>
            <p className="alert alert--error">{error}</p>
            <button className="btn" onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        {phase === 'done' && (
          <>
            <section className="stats">
              <StatCard label="Projects scanned" value={result.projectsScanned} />
              <StatCard label="No coverage" value={summary.no_coverage} tone="high" />
              <StatCard label="Stale / no archives" value={summary.stale + summary.policy_no_archives} tone="medium" />
              <StatCard label="Covered" value={summary.covered} tone="covered" />
            </section>

            <section className="toolbar">
              <div className="filters">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    className={`chip ${filter === f ? 'chip--active' : ''}`}
                    onClick={() => setFilter(f)}
                  >
                    {f === 'all' ? `All (${summary.total})` : `${STATUS_LABEL[f]} (${summary[f] || 0})`}
                  </button>
                ))}
              </div>
              <button
                className="btn btn--primary"
                onClick={handleExport}
                disabled={results.length === 0}
              >
                Export PDF report
              </button>
            </section>

            {visible.length === 0 ? (
              <div className="card">
                <h2>Nothing {filter !== 'all' ? `at "${STATUS_LABEL[filter]}"` : ''} to show</h2>
                <p className="muted">
                  {summary.total === 0
                    ? 'No authorized projects were found to scan.'
                    : 'Try a different status filter.'}
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="findings">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Status</th>
                      <th>Last backup age</th>
                      <th>Restore points</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r) => (
                      <tr key={r.projectId}>
                        <td>{r.projectName}</td>
                        <td>
                          <span className={`badge badge--${STATUS_BADGE_TONE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                        </td>
                        <td>{r.lastBackupAgeHours == null ? '—' : `${Math.round(r.lastBackupAgeHours)}h`}</td>
                        <td>{r.restorationCount == null ? '—' : r.restorationCount}</td>
                        <td>{r.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {result.errors.length > 0 && (
              <details className="card card--warn">
                <summary>{result.errors.length} project resource(s) could not be scanned</summary>
                <ul className="error-list">
                  {result.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </main>
    </div>
  )
}

function StatCard({ label, value, tone }) {
  return (
    <div className={`stat ${tone ? `stat--${tone}` : ''}`}>
      <div className="stat__value">{value}</div>
      <div className="stat__label">{label}</div>
    </div>
  )
}
