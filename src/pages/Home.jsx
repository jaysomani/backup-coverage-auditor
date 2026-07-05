import { useState } from 'react'
import { beginLogin } from '../auth/oauth'

export default function Home() {
  const [redirecting, setRedirecting] = useState(false)
  const [error, setError] = useState(null)

  async function handleConnect() {
    setError(null)
    setRedirecting(true)
    try {
      await beginLogin()
    } catch (e) {
      setError(e.message)
      setRedirecting(false)
    }
  }

  return (
    <main className="page page--center">
      <section className="hero">
        <p className="hero__eyebrow">Appwrite reliability tooling</p>
        <h1 className="hero__title">Backup Coverage Auditor</h1>
        <p className="hero__lede">
          Connect your Appwrite account to scan every project you have access to and see which
          ones have an active backup policy, which have coverage gaps, and how recent the last
          restore point actually is — the account-wide view Appwrite's own Console doesn't show.
        </p>

        <ul className="hero__points">
          <li>Read-only access — never changes your data or backup policies.</li>
          <li>Projects with no coverage at all are surfaced first, not buried alphabetically.</li>
          <li>Export a shareable PDF coverage report for your team.</li>
        </ul>

        <button className="btn btn--primary" onClick={handleConnect} disabled={redirecting}>
          {redirecting ? (
            <>
              <span className="spinner" aria-hidden="true" /> Redirecting to Appwrite…
            </>
          ) : (
            'Connect Appwrite Account'
          )}
        </button>

        {error && <p className="alert alert--error">{error}</p>}
      </section>
    </main>
  )
}
