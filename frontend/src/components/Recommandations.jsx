import { useState } from 'react'
import { api } from '../api'
import CarteLivre from './CarteLivre'
import Icone from './Icone'

// Page IA : le lecteur ecrit ses gouts, l'IA propose des livres de la bibliotheque
export default function Recommandations() {
  const [gouts, setGouts] = useState('')
  const [resultats, setResultats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await api('ai/recommandations', 'POST', { gouts })
      setResultats(data.recommandations)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <div className="page-tete"><h1>Recommandations IA</h1></div>
      <form className="card" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="gouts">Qu'est-ce que vous aimez lire ?</label>
          <textarea
            id="gouts"
            rows="3"
            maxLength="500"
            value={gouts}
            onChange={(e) => setGouts(e.target.value)}
            placeholder="Ex : J'aime les histoires courtes et philosophiques..."
            required
          />
        </div>
        <div className="actions">
          <button className="btn ai" disabled={loading}>
            <Icone nom="ia" taille={18} /> {loading ? "L'IA réfléchit..." : 'Me recommander des livres'}
          </button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {resultats?.length === 0 && <p className="card vide">Aucun livre du catalogue ne correspond. Décrivez vos goûts autrement.</p>}
      <div className="livres">
        {resultats?.map((r) => (
          <CarteLivre key={r.livre.id} livre={r.livre}><p>{r.raison}</p></CarteLivre>
        ))}
      </div>
    </section>
  )
}
