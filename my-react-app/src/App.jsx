import { useEffect, useState } from 'react'
import LoginPage from './login page/index.js'
import ProductPage from './ProductPage/index.js'
import './App.css'
import './theme.css'

function App() {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((response) => response.json())
      .then((result) => setUser(result.user))
      .catch(() => {})
      .finally(() => setAuthReady(true))
  }, [])

  async function signOut() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
    } catch {
      // Keep the user on the login page even if the local session endpoint is unavailable.
    } finally {
      setUser(null)
    }
  }

  if (!authReady) return <main className="auth-loading" aria-live="polite"><span>✳</span><p>Getting your happy place ready…</p></main>
  if (!user) return <LoginPage onLogin={setUser} />
  return <ProductPage user={user} onSignOut={signOut} />
}

export default App
