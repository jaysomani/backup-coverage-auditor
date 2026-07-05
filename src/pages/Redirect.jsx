import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { exchangeCode, fetchUserInfo } from '../auth/oauth'

export default function Redirect() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [error, setError] = useState(null)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    const errParam = params.get('error')
    if (errParam) { setError(params.get('error_description') || errParam); return }

    const code = params.get('code')
    const state = params.get('state')
    if (!code) { setError('No authorization code returned by the provider.'); return }

    ;(async () => {
      try {
        const token = await exchangeCode({ code, state })
        await fetchUserInfo(token)
        navigate('/dashboard', { replace: true })
      } catch (e) {
        setError(e.message)
      }
    })()
  }, [params, navigate])

  return (
    <main className="page page--center">
      <div className="card card--narrow">
        {error ? (
          <>
            <h2>Sign-in could not complete</h2>
            <p className="alert alert--error">{error}</p>
            <button className="btn" onClick={() => navigate('/', { replace: true })}>Return to sign-in</button>
          </>
        ) : (
          <p><span className="spinner" aria-hidden="true" /> Verifying your authorization with Appwrite…</p>
        )}
      </div>
    </main>
  )
}
