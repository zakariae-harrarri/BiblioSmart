import { useEffect, useState } from 'react'
import { api } from '../api'
import { exemplairesDisponibles } from '../utils'
import CarteLivre from './CarteLivre'
import DemandeEmprunt from './DemandeEmprunt'
import Icone from './Icone'

// Page adherent : les livres de la bibliotheque. Un clic ouvre la page detail.
export default function Catalogue({ ouvrirLivre }) {
  const [livres, setLivres] = useState(null)
  const [error, setError] = useState('')
  const [recherche, setRecherche] = useState('')
  const [categorie, setCategorie] = useState('')
  const [dispo, setDispo] = useState(false)
  const [demande, setDemande] = useState(null) // livre choisi pour une demande d'emprunt
  const [message, setMessage] = useState('')

  function charger() {
    api('livres').then(setLivres).catch((e) => setError(e.message))
  }
  useEffect(() => {
    charger()
    // Une reponse de l'admin change la disponibilite : le catalogue se met a jour
    window.addEventListener('maj:livres', charger)
    return () => window.removeEventListener('maj:livres', charger)
  }, [])

  const categories = [...new Set((livres ?? []).map((l) => l.categorie?.nom).filter(Boolean))].sort()
  const mot = recherche.trim().toLowerCase()
  const visibles = (livres ?? []).filter((l) =>
    `${l.titre} ${l.auteur}`.toLowerCase().includes(mot)
    && (!categorie || l.categorie?.nom === categorie)
    && (!dispo || exemplairesDisponibles(l) > 0))

  return (
    <section>
      <div className="page-tete">
        <h1>Catalogue {livres && <span className="compte">{visibles.length}</span>}</h1>
        <label className="recherche">
          <Icone nom="recherche" taille={18} />
          <input type="search" placeholder="Titre ou auteur" aria-label="Titre ou auteur" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        </label>
        <select className="filtre" aria-label="Catégorie" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          <option value="">Toutes les catégories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="case"><input type="checkbox" checked={dispo} onChange={(e) => setDispo(e.target.checked)} /> Disponibles seulement</label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="succes" role="status">{message}</p>}
      {!livres && !error && <p className="vide">Chargement...</p>}
      {livres && visibles.length === 0 && <p className="card vide">Aucun livre ne correspond à ces critères.</p>}
      <div className="livres">
        {visibles.map((l) => (
          <CarteLivre key={l.id} livre={l} onOuvrir={() => ouvrirLivre(l.id)}>
            <div className="carte-actions">
              <button type="button" className="btn small primary" disabled={exemplairesDisponibles(l) < 1} onClick={() => setDemande(l)}>
                <Icone nom="plus" taille={16} /> Emprunter
              </button>
              <button type="button" className="btn small" onClick={() => ouvrirLivre(l.id)}>Détails</button>
            </div>
          </CarteLivre>
        ))}
      </div>

      {demande && (
        <DemandeEmprunt livre={demande} onClose={() => setDemande(null)}
          onEnvoye={() => { setMessage(`Demande envoyée pour « ${demande.titre} ». Suivez-la dans « Mes emprunts ».`); setDemande(null); charger() }} />
      )}
    </section>
  )
}
