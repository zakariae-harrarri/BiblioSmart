import { useState } from 'react'
import { api, jeton } from '../api'

const hauteurs = [150, 190, 130, 210, 170, 140, 200, 160, 185]

// Page de connexion (admin et adherents)
export default function Login({ onConnexion }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await api('login', 'POST', { email, password })
      jeton.garder(data.token)
      onConnexion(data.user)
    } catch (e) {
      setError(e.message)
      setLoading(false)
    }
  }

  return (
    <div className="login">
      <div className="login-decor" aria-hidden="true">
        <div className="etagere">
          {hauteurs.map((h, i) => <span key={i} className={`dos teinte-${i % 6}`} style={{ height: h }} />)}
        </div>
      </div>
      <form className="login-form" onSubmit={handleSubmit}>
        <p className="marque">BiblioSmart</p>
        <h1>Connexion</h1>
        <p className="muted">Entrez l'e-mail et le mot de passe de votre compte.</p>
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="password">Mot de passe</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary large" disabled={loading}>{loading ? 'Connexion...' : 'Se connecter'}</button>
        <p className="muted petit">Pas encore de compte ? Demandez-le au bibliothécaire.</p>
      </form>
    </div>
  )
}
