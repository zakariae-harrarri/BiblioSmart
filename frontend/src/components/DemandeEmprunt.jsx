import { useEffect, useState } from 'react'
import { api } from '../api'
import { dansJours, exemplairesDisponibles } from '../utils'
import Modale from './Modale'

// Adherent : demander un emprunt. L'admin recoit une notification et accepte ou refuse.
// props : livre (optionnel, sinon l'adherent le choisit dans la liste), onClose, onEnvoye
export default function DemandeEmprunt({ livre, onClose, onEnvoye }) {
  const [livres, setLivres] = useState([])
  const [livreId, setLivreId] = useState(livre?.id ?? '')
  const [retour, setRetour] = useState(dansJours(14))
  const [error, setError] = useState('')
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    if (!livre) api('livres').then(setLivres).catch((e) => setError(e.message))
  }, [livre])

  async function envoyer(e) {
    e.preventDefault()
    setEnvoi(true)
    setError('')
    try {
      const emprunt = await api('mes-emprunts', 'POST', { livre_id: livreId, date_retour_prevue: retour })
      onEnvoye(emprunt)
    } catch (err) {
      setError(err.message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Modale titre="Demander un emprunt" onClose={onClose}>
      <form onSubmit={envoyer}>
        <div className="grid">
          {livre ? (
            <div className="field full">
              <span className="label">Livre</span>
              <strong>{livre.titre}</strong>
              <span className="muted">{livre.auteur}</span>
            </div>
          ) : (
            <div className="field full">
              <label htmlFor="demande-livre">Livre *</label>
              <select id="demande-livre" value={livreId} onChange={(e) => setLivreId(e.target.value)} required>
                <option value="">-- Choisir --</option>
                {livres.map((l) => {
                  const n = exemplairesDisponibles(l)
                  return <option key={l.id} value={l.id} disabled={n < 1}>{l.titre}, {l.auteur} {n < 1 ? '(non disponible)' : ''}</option>
                })}
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="demande-retour">Je rends le livre avant le *</label>
            <input id="demande-retour" type="date" value={retour} min={dansJours(1)} max={dansJours(30)}
              onChange={(e) => setRetour(e.target.value)} required />
            <small className="muted">30 jours au maximum.</small>
          </div>
        </div>
        <p className="muted petit">Le bibliothécaire reçoit votre demande. Une fois acceptée, votre reçu avec le QR code apparaît dans « Mes emprunts ».</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn primary" disabled={envoi}>Envoyer la demande</button>
        </div>
      </form>
    </Modale>
  )
}
