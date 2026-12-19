import { useEffect, useState } from 'react'
import Icone from './Icone'

const grandEcran = () => window.matchMedia('(min-width: 1024px)').matches

// Barre du haut avec bouton burger + menu lateral
export default function Layout({ user, pages, page, onPage, onDeconnexion, notifications, children }) {
  const [ouvert, setOuvert] = useState(grandEcran)

  // Sur petit ecran, la touche Echap ferme le menu
  useEffect(() => {
    const touche = (e) => { if (e.key === 'Escape' && !grandEcran()) setOuvert(false) }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [])

  function choisir(cle) {
    onPage(cle)
    if (!grandEcran()) setOuvert(false)
  }

  return (
    <div className={ouvert ? 'app menu-ouvert' : 'app'}>
      <header className="barre">
        <button type="button" className="btn-icone burger" onClick={() => setOuvert(!ouvert)}
          aria-expanded={ouvert} aria-controls="menu" aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'}>
          <Icone nom="menu" taille={24} />
        </button>
        <span className="marque">BiblioSmart</span>
        {notifications}
        <div className="profil">
          <span className="avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
          <span className="profil-texte">
            <strong>{user.name}</strong>
            <small>{user.role === 'admin' ? 'Admin' : 'Adhérent'}</small>
          </span>
        </div>
      </header>

      <nav id="menu" className="menu" inert={!ouvert}>
        {Object.entries(pages).map(([cle, p]) => (
          <button key={cle} type="button" className={page === cle ? 'lien actif' : 'lien'}
            aria-current={page === cle ? 'page' : undefined} onClick={() => choisir(cle)}>
            <Icone nom={p.icone} /> {p.label}
          </button>
        ))}
        <button type="button" className="lien sortir" onClick={onDeconnexion}><Icone nom="sortir" /> Déconnexion</button>
      </nav>
      <div className="voile" onClick={() => setOuvert(false)} />

      <main>{children}</main>
    </div>
  )
}
