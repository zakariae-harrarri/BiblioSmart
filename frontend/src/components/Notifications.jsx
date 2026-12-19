import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { dateFr } from '../utils'
import Icone from './Icone'

// Accepter ou refuser une demande (utilise ici et dans la page Emprunts)
export async function traiterDemande(emprunt, action) {
  if (action === 'refuser' && !window.confirm(`Refuser la demande de ${emprunt.adherent.prenom} ${emprunt.adherent.nom} pour « ${emprunt.livre.titre} » ?`)) return null
  return api(`emprunts/${emprunt.id}/${action}`, 'POST')
}

// Recharge les notifications toutes les 5 secondes (si l'onglet est visible)
// et des que l'utilisateur revient sur l'onglet : pas besoin de recharger la page.
function useNotifications(url, version) {
  const [donnees, setDonnees] = useState(null)
  const charger = useCallback(() => { api(url).then(setDonnees).catch(() => {}) }, [url])

  useEffect(() => {
    charger()
    const siVisible = () => { if (!document.hidden) charger() }
    const minuterie = setInterval(siVisible, 5000)
    document.addEventListener('visibilitychange', siVisible)
    window.addEventListener('focus', siVisible)
    return () => {
      clearInterval(minuterie)
      document.removeEventListener('visibilitychange', siVisible)
      window.removeEventListener('focus', siVisible)
    }
  }, [charger, version])

  return [donnees, charger]
}

// Repere les elements qui n'etaient pas la au chargement precedent.
// La cle peut inclure l'etat (accepte, rendu...) : un meme emprunt qui change d'etat est "nouveau".
// Au premier chargement, rien n'est "nouveau" (pas d'alerte).
function useNouveaux(liste, quandNouveau, cle = (e) => e.id) {
  const connus = useRef(null)
  useEffect(() => {
    if (!liste) return
    const nouveaux = connus.current ? liste.filter((e) => !connus.current.has(cle(e))) : []
    connus.current = new Set(liste.map(cle))
    if (nouveaux.length) quandNouveau(nouveaux)
  }, [liste]) // eslint-disable-line react-hooks/exhaustive-deps
}

// Petite alerte en bas de l'ecran, fermee automatiquement apres 8 secondes
function Alerte({ alerte, onFermer }) {
  useEffect(() => {
    if (!alerte) return
    const minuterie = setTimeout(onFermer, 8000)
    return () => clearTimeout(minuterie)
  }, [alerte, onFermer])

  return (
    <div className="alertes" role="status" aria-live="polite">
      {alerte && (
        <div className="alerte">
          <Icone nom="cloche" taille={20} />
          <p>{alerte.texte}</p>
          {alerte.onVoir && <button type="button" className="btn small primary" onClick={() => { onFermer(); alerte.onVoir() }}>Voir</button>}
          <button type="button" className="btn-icone petit" onClick={onFermer} aria-label="Fermer l'alerte">×</button>
        </div>
      )}
    </div>
  )
}

// Bouton cloche avec pastille + liste deroulante (commun aux deux roles)
function Cloche({ nombre, libelle, onOuvrir, children }) {
  const [ouvert, setOuvert] = useState(false)
  const boite = useRef(null)

  // Un clic en dehors ou la touche Echap ferme la liste
  useEffect(() => {
    if (!ouvert) return
    const clic = (e) => { if (!boite.current.contains(e.target)) setOuvert(false) }
    const touche = (e) => { if (e.key === 'Escape') setOuvert(false) }
    document.addEventListener('mousedown', clic)
    document.addEventListener('keydown', touche)
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('keydown', touche) }
  }, [ouvert])

  function basculer() {
    if (!ouvert) onOuvrir?.()
    setOuvert(!ouvert)
  }

  return (
    <div className="notifs" ref={boite}>
      <button type="button" className="btn-icone" onClick={basculer} aria-expanded={ouvert} aria-label={libelle}>
        <Icone nom="cloche" taille={22} />
        {nombre > 0 && <span className="pastille" aria-hidden="true">{nombre}</span>}
      </button>
      {ouvert && <div className="notifs-liste">{children(() => setOuvert(false))}</div>}
    </div>
  )
}

// ---------- Administrateur : demandes a traiter et retards ----------
export default function Notifications({ version, onChange, onVoir }) {
  const [donnees, charger] = useNotifications('notifications', version)
  const [error, setError] = useState('')
  const [alerte, setAlerte] = useState(null)
  const fermerAlerte = useCallback(() => setAlerte(null), [])

  // Nouvelle demande : alerte + la liste des emprunts se met a jour
  useNouveaux(donnees?.demandes, (nouvelles) => {
    const e = nouvelles[0]
    setAlerte({
      texte: nouvelles.length > 1
        ? `${nouvelles.length} nouvelles demandes d'emprunt`
        : `Nouvelle demande : ${e.adherent.prenom} ${e.adherent.nom} demande « ${e.livre.titre} »`,
      onVoir: () => onVoir('attente'),
    })
    window.dispatchEvent(new Event('maj:emprunts'))
    window.dispatchEvent(new Event('maj:livres'))
  })

  async function traiter(e, action) {
    setError('')
    try {
      if (await traiterDemande(e, action)) {
        charger()
        onChange()
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const demandes = donnees?.demandes ?? []
  const retards = donnees?.retards ?? 0
  const nombre = demandes.length

  return (
    <>
      <Cloche nombre={nombre} libelle={nombre ? `${nombre} demande${nombre > 1 ? 's' : ''} d'emprunt à traiter` : 'Notifications'}>
        {(fermer) => (
          <>
            <h2>Demandes d'emprunt</h2>
            {error && <p className="error" role="alert">{error}</p>}
            {nombre === 0 && <p className="muted">Aucune demande à traiter.</p>}
            {demandes.map((e) => (
              <div key={e.id} className="notif">
                <p><strong>{e.adherent.prenom} {e.adherent.nom}</strong> demande <strong>{e.livre.titre}</strong></p>
                <p className="muted petit">Le {dateFr(e.created_at)}, retour prévu le {dateFr(e.date_retour_prevue)}</p>
                <div className="notif-actions">
                  <button type="button" className="btn small danger" onClick={() => traiter(e, 'refuser')}>Refuser</button>
                  <button type="button" className="btn small primary" onClick={() => traiter(e, 'accepter')}><Icone nom="valider" taille={16} /> Accepter</button>
                </div>
              </div>
            ))}
            {retards > 0 && (
              <button type="button" className="notif-retard" onClick={() => { fermer(); onVoir('retard') }}>
                {retards} emprunt{retards > 1 ? 's' : ''} en retard
              </button>
            )}
            <button type="button" className="btn small large" onClick={() => { fermer(); onVoir('attente') }}>Voir tous les emprunts</button>
          </>
        )}
      </Cloche>
      <Alerte alerte={alerte} onFermer={fermerAlerte} />
    </>
  )
}

// Texte d'une reponse pour l'adherent : demande acceptee, refusee, ou livre rendu
const etat = (e) => (e.rendu ? 'rendu' : e.statut)
function texteReponse(e) {
  if (e.rendu) return `Le retour de « ${e.livre.titre} » est enregistré. Merci !`
  return `Votre demande pour « ${e.livre.titre} » a été ${e.statut === 'accepte' ? 'acceptée' : 'refusée'}.`
}

// ---------- Adherent : reponses de l'admin, retours enregistres, retards, retours a faire bientot ----------
export function NotificationsAdherent({ onVoir }) {
  const [donnees, charger] = useNotifications('mes-notifications')
  const [affichees, setAffichees] = useState([]) // reponses montrees pendant que la liste est ouverte
  const [alerte, setAlerte] = useState(null)
  const fermerAlerte = useCallback(() => setAlerte(null), [])

  // Reponse de l'admin ou livre rendu : alerte + la page "Mes emprunts" se met a jour
  useNouveaux(donnees?.reponses, (nouvelles) => {
    setAlerte({
      texte: nouvelles.length > 1 ? `Vous avez ${nouvelles.length} nouvelles notifications.` : texteReponse(nouvelles[0]),
      onVoir,
    })
    window.dispatchEvent(new Event('maj:mes-emprunts'))
    window.dispatchEvent(new Event('maj:livres'))
  }, (e) => e.id + '-' + etat(e))

  const reponses = donnees?.reponses ?? []
  const retards = donnees?.retards ?? []
  const bientot = donnees?.bientot ?? []
  const nombre = reponses.length + retards.length

  // A l'ouverture, les reponses sont marquees comme lues (elles restent affichees jusqu'a la fermeture)
  function ouvrir() {
    setAffichees(reponses)
    if (reponses.length) api('mes-notifications/vu', 'POST').then(charger).catch(() => {})
  }

  const vide = affichees.length + retards.length + bientot.length === 0

  return (
    <>
      <Cloche nombre={nombre} onOuvrir={ouvrir} libelle={nombre ? `${nombre} notification${nombre > 1 ? 's' : ''}` : 'Notifications'}>
        {(fermer) => (
          <>
            <h2>Notifications</h2>
            {vide && <p className="muted">Aucune notification.</p>}
            {affichees.map((e) => (
              <div key={'r' + e.id} className={e.statut === 'accepte' ? 'notif accepte' : 'notif refuse'}>
                {e.rendu
                  ? <p>Le retour de <strong>{e.livre.titre}</strong> est <strong>enregistré</strong>. Merci !</p>
                  : e.statut === 'accepte'
                  ? <p>Votre demande pour <strong>{e.livre.titre}</strong> est <strong>acceptée</strong>.</p>
                  : <p>Votre demande pour <strong>{e.livre.titre}</strong> a été <strong>refusée</strong>.</p>}
                {e.rendu && <p className="muted petit">Rendu le {dateFr(e.date_retour)}.</p>}
                {e.statut === 'accepte' && !e.rendu && <p className="muted petit">À rendre avant le {dateFr(e.date_retour_prevue)}. Votre reçu est dans « Mes emprunts ».</p>}
              </div>
            ))}
            {retards.map((e) => (
              <p key={'l' + e.id} className="notif-retard">
                « {e.livre.titre} » est en retard : il fallait le rendre le {dateFr(e.date_retour_prevue)}.
              </p>
            ))}
            {bientot.map((e) => (
              <div key={'b' + e.id} className="notif">
                <p>« <strong>{e.livre.titre}</strong> » est à rendre le {dateFr(e.date_retour_prevue)}.</p>
              </div>
            ))}
            <button type="button" className="btn small large" onClick={() => { fermer(); onVoir() }}>Voir mes emprunts</button>
          </>
        )}
      </Cloche>
      <Alerte alerte={alerte} onFermer={fermerAlerte} />
    </>
  )
}
