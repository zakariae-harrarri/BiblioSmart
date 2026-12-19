import { useEffect, useState } from 'react'
import { api } from '../api'
import { dateFr, statutEmprunt } from '../utils'
import DemandeEmprunt from './DemandeEmprunt'
import FicheEmprunt from './FicheEmprunt'
import Icone from './Icone'

// Page adherent : ses demandes et ses emprunts, avec le recu (QR code) une fois accepte
export default function MesEmprunts() {
  const [emprunts, setEmprunts] = useState(null)
  const [error, setError] = useState('')
  const [demande, setDemande] = useState(false)
  const [recu, setRecu] = useState(null)
  const [message, setMessage] = useState('')

  function charger() {
    api('mes-emprunts').then(setEmprunts).catch((e) => setError(e.message))
  }
  useEffect(() => {
    charger()
    // La cloche previent quand l'admin a repondu : la liste se met a jour sans recharger la page
    window.addEventListener('maj:mes-emprunts', charger)
    return () => window.removeEventListener('maj:mes-emprunts', charger)
  }, [])

  async function annuler(e) {
    if (!window.confirm(`Annuler la demande pour « ${e.livre.titre} » ?`)) return
    try {
      await api('mes-emprunts/' + e.id, 'DELETE')
      setMessage('Demande annulée.')
      charger()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section>
      <div className="page-tete">
        <h1>Mes emprunts {emprunts && <span className="compte">{emprunts.length}</span>}</h1>
        <button type="button" className="btn primary" onClick={() => setDemande(true)}><Icone nom="plus" taille={18} /> Nouvel emprunt</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="succes" role="status">{message}</p>}
      {!emprunts && !error && <p className="vide">Chargement...</p>}
      {emprunts?.length === 0 && <p className="card vide">Vous n'avez encore emprunté aucun livre. Cliquez sur « Nouvel emprunt ».</p>}
      {emprunts?.length > 0 && (
        <div className="card tableau">
          <table>
            <thead><tr><th>Livre</th><th>Date</th><th>À rendre le</th><th>Rendu le</th><th>Statut</th><th><span className="cache">Actions</span></th></tr></thead>
            <tbody>
              {emprunts.map((e) => {
                const s = statutEmprunt(e)
                return (
                  <tr key={e.id}>
                    <td data-label="Livre" className="col-livre"><strong>{e.livre.titre}</strong><br /><span className="muted petit">{e.livre.auteur}</span></td>
                    <td data-label="Date">{dateFr(e.date_emprunt)}</td>
                    <td data-label="À rendre le">{dateFr(e.date_retour_prevue)}</td>
                    <td data-label="Rendu le">{dateFr(e.date_retour)}</td>
                    <td data-label="Statut"><span className={`badge ${s.classe}`}>{s.texte}</span></td>
                    <td className="actions-ligne">
                      {e.statut === 'accepte' && <button type="button" className="btn small" onClick={() => setRecu(e)}><Icone nom="recu" taille={16} /> Reçu</button>}
                      {e.statut === 'en_attente' && <button type="button" className="btn small danger" onClick={() => annuler(e)}>Annuler</button>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {demande && (
        <DemandeEmprunt onClose={() => setDemande(false)}
          onEnvoye={(e) => { setDemande(false); setMessage(`Demande envoyée pour « ${e.livre.titre} ». Vous verrez votre reçu ici dès qu'elle sera acceptée.`); charger() }} />
      )}
      {recu && <FicheEmprunt emprunt={recu} titre="Reçu d'emprunt" onClose={() => setRecu(null)} />}
    </section>
  )
}
