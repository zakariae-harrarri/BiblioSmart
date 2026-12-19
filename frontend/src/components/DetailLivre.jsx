import { useEffect, useState } from 'react'
import { api } from '../api'
import { dateFr, exemplairesDisponibles, statutEmprunt } from '../utils'
import DemandeEmprunt from './DemandeEmprunt'
import Icone from './Icone'

// Page detail d'un livre (on y arrive en cliquant sur un livre)
export default function DetailLivre({ id, role, onRetour }) {
  const [livre, setLivre] = useState(null)
  const [error, setError] = useState('')
  const [demande, setDemande] = useState(false)
  const [message, setMessage] = useState('')

  function charger() {
    api('livres/' + id).then(setLivre).catch((e) => setError(e.message))
  }
  useEffect(charger, [id])

  const restants = livre ? exemplairesDisponibles(livre) : 0

  return (
    <section>
      <button type="button" className="btn small retour-liste" onClick={onRetour}><Icone nom="retour" taille={16} /> Retour</button>
      {error && <p className="error" role="alert">{error}</p>}
      {!livre && !error && <p className="vide">Chargement...</p>}

      {livre && (
        <>
          <div className="card detail">
            <div className={`couverture grande teinte-${(livre.categorie_id ?? 0) % 6}`} aria-hidden="true">
              <span className="couverture-titre">{livre.titre}</span>
              <span className="couverture-auteur">{livre.auteur}</span>
            </div>
            <div className="detail-infos">
              <h1>{livre.titre}</h1>
              <p className="muted">{livre.auteur}</p>
              <p>
                {restants > 0
                  ? <span className="badge ok">Disponible ({restants} sur {livre.quantite})</span>
                  : <span className="badge late">Non disponible</span>}
              </p>
              <dl>
                <dt>Auteur</dt><dd>{livre.auteur}</dd>
                <dt>Année</dt><dd>{livre.annee ?? '—'}</dd>
                <dt>Catégorie</dt><dd>{livre.categorie?.nom ?? '—'}</dd>
                <dt>Exemplaires</dt><dd>{livre.quantite} au total, {livre.emprunts_en_cours} emprunté{livre.emprunts_en_cours > 1 ? 's' : ''}</dd>
              </dl>
              {message && <p className="succes" role="status">{message}</p>}
              {role === 'adherent' && (
                <button type="button" className="btn primary" disabled={restants < 1} onClick={() => setDemande(true)}>
                  <Icone nom="plus" taille={18} /> {restants > 0 ? 'Emprunter ce livre' : 'Aucun exemplaire disponible'}
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h2>Résumé</h2>
            <p className="texte-long">{livre.resume || "Aucun résumé pour ce livre."}</p>
          </div>

          {role === 'admin' && (
            <div className="card tableau">
              <h2 className="tableau-titre">Emprunté en ce moment par</h2>
              {livre.emprunts.length === 0 ? <p className="vide">Personne : tous les exemplaires sont à la bibliothèque.</p> : (
                <table>
                  <thead><tr><th>Adhérent</th><th>Emprunté le</th><th>À rendre le</th><th>Statut</th></tr></thead>
                  <tbody>
                    {livre.emprunts.map((e) => {
                      const s = statutEmprunt(e)
                      return (
                        <tr key={e.id}>
                          <td data-label="Adhérent"><strong>{e.adherent.prenom} {e.adherent.nom}</strong></td>
                          <td data-label="Emprunté le">{dateFr(e.date_emprunt)}</td>
                          <td data-label="À rendre le">{dateFr(e.date_retour_prevue)}</td>
                          <td data-label="Statut"><span className={`badge ${s.classe}`}>{s.texte}</span></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}

      {demande && (
        <DemandeEmprunt livre={livre} onClose={() => setDemande(false)}
          onEnvoye={() => { setDemande(false); setMessage('Demande envoyée. Le bibliothécaire va la traiter.'); charger() }} />
      )}
    </section>
  )
}
