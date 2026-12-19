import { exemplairesDisponibles } from '../utils'

// Carte d'un livre : couverture coloree selon la categorie + disponibilite
// onOuvrir (optionnel) : un clic sur le titre ou la couverture ouvre la page detail
export default function CarteLivre({ livre, onOuvrir, children }) {
  const restants = exemplairesDisponibles(livre)
  return (
    <article className="livre">
      <div className={`couverture teinte-${(livre.categorie_id ?? 0) % 6}${onOuvrir ? ' cliquable' : ''}`} aria-hidden="true" onClick={onOuvrir}>
        <span className="couverture-titre">{livre.titre}</span>
        <span className="couverture-auteur">{livre.auteur}</span>
      </div>
      <div className="livre-infos">
        <h3>{onOuvrir ? <button type="button" className="lien-titre" onClick={onOuvrir}>{livre.titre}</button> : livre.titre}</h3>
        <p className="muted">{[livre.auteur, livre.annee, livre.categorie?.nom].filter(Boolean).join(' · ')}</p>
        <p>
          {restants > 0
            ? <span className="badge ok">Disponible ({restants})</span>
            : <span className="badge late">Non disponible</span>}
        </p>
        {children}
      </div>
    </article>
  )
}
