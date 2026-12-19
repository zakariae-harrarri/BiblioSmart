import { useCallback, useEffect, useState } from 'react'
import { api, jeton } from './api'
import { dateFr, exemplairesDisponibles, statutEmprunt } from './utils'
import Catalogue from './components/Catalogue'
import CrudResource from './components/CrudResource'
import DetailLivre from './components/DetailLivre'
import FicheEmprunt from './components/FicheEmprunt'
import Icone from './components/Icone'
import Layout from './components/Layout'
import Login from './components/Login'
import MesEmprunts from './components/MesEmprunts'
import Notifications, { NotificationsAdherent, traiterDemande } from './components/Notifications'
import Recommandations from './components/Recommandations'
import ResumeButton from './components/ResumeButton'
import ScanRetour from './components/ScanRetour'

// Charge une liste depuis l'API (pour remplir les <select>)
function useListe(endpoint) {
  const [liste, setListe] = useState([])
  const charger = useCallback(() => {
    api(endpoint).then(setListe).catch(() => setListe([]))
  }, [endpoint])
  useEffect(() => { charger() }, [charger])
  return [liste, charger]
}

function Categories() {
  return (
    <CrudResource
      title="Catégories"
      nom="une catégorie"
      endpoint="categories"
      fields={[
        { name: 'nom', label: 'Nom', required: true },
        { name: 'description', label: 'Description' },
      ]}
      columns={[
        { label: 'Nom', render: (c) => <strong>{c.nom}</strong> },
        { label: 'Description', render: (c) => c.description },
        { label: 'Livres', render: (c) => c.livres_count },
      ]}
    />
  )
}

function Livres({ ouvrirLivre }) {
  const [categories] = useListe('categories')

  function disponibilite(l) {
    const n = exemplairesDisponibles(l)
    return <span className={n > 0 ? 'badge ok' : 'badge late'}>{n} sur {l.quantite}</span>
  }

  return (
    <CrudResource
      title="Livres"
      nom="un livre"
      endpoint="livres"
      fields={[
        { name: 'titre', label: 'Titre', required: true },
        { name: 'auteur', label: 'Auteur', required: true },
        { name: 'annee', label: 'Année', type: 'number' },
        { name: 'categorie_id', label: 'Catégorie', type: 'select', options: categories.map((c) => ({ value: c.id, label: c.nom })), required: true },
        { name: 'quantite', label: 'Quantité', type: 'number', required: true },
        { name: 'resume', label: 'Résumé', type: 'textarea' },
      ]}
      columns={[
        { label: 'Titre', render: (l) => <button type="button" className="lien-titre" onClick={() => ouvrirLivre(l.id)}>{l.titre}</button> },
        { label: 'Auteur', render: (l) => l.auteur },
        { label: 'Année', render: (l) => l.annee },
        { label: 'Catégorie', render: (l) => l.categorie?.nom },
        { label: 'Disponibles', render: disponibilite },
        { label: 'Résumé', render: (l) => l.resume && <span className="resume">{l.resume}</span> },
      ]}
      extra={(form, setForm) => <ResumeButton form={form} setForm={setForm} />}
    />
  )
}

function Adherents() {
  return (
    <CrudResource
      title="Adhérents"
      nom="un adhérent"
      endpoint="adherents"
      fields={[
        { name: 'nom', label: 'Nom', required: true },
        { name: 'prenom', label: 'Prénom', required: true },
        { name: 'email', label: 'E-mail', type: 'email', required: true },
        { name: 'telephone', label: 'Téléphone' },
        { name: 'password', label: 'Mot de passe du compte', type: 'password', aide: '8 caractères au minimum. Laissez vide pour ne rien changer.' },
      ]}
      columns={[
        { label: 'Nom', render: (a) => <strong>{a.nom} {a.prenom}</strong> },
        { label: 'E-mail', render: (a) => a.email },
        { label: 'Téléphone', render: (a) => a.telephone },
        { label: 'Emprunts', render: (a) => a.emprunts_count },
        { label: 'Compte', render: (a) => (a.user_exists ? <span className="badge ok">Actif</span> : <span className="badge">Aucun</span>) },
      ]}
    />
  )
}

// Filtres de la page Emprunts (avec le nombre d'emprunts de chaque statut)
const filtresEmprunts = [
  { cle: 'tous', label: 'Tous', test: () => true },
  ...[['attente', 'En attente'], ['cours', 'En cours'], ['retard', 'En retard'], ['rendu', 'Rendus'], ['refuse', 'Refusés']]
    .map(([cle, label]) => ({ cle, label, test: (e) => statutEmprunt(e).cle === cle })),
]

// Page admin : les demandes arrivent des adherents ; l'admin les accepte ou les refuse
function Emprunts({ filtre, onChange }) {
  const [livres, rechargerLivres] = useListe('livres')
  const [adherents] = useListe('adherents')
  const [fiche, setFiche] = useState(null)
  const [error, setError] = useState('')

  function badgeStatut(e) {
    const s = statutEmprunt(e)
    return <span className={`badge ${s.classe}`}>{s.texte}</span>
  }

  async function traiter(e, action, recharger) {
    setError('')
    try {
      const emprunt = await traiterDemande(e, action)
      if (!emprunt) return
      recharger()
      rechargerLivres()
      onChange()
      if (action === 'accepter') setFiche(emprunt) // la fiche s'ouvre, prete a imprimer
    } catch (err) {
      setError(err.message)
    }
  }

  function actions(e, recharger) {
    if (e.statut === 'en_attente') {
      return (
        <>
          <button type="button" className="btn small primary" onClick={() => traiter(e, 'accepter', recharger)}><Icone nom="valider" taille={16} /> Accepter</button>
          <button type="button" className="btn small danger" onClick={() => traiter(e, 'refuser', recharger)}>Refuser</button>
        </>
      )
    }
    if (e.statut === 'accepte') return <button type="button" className="btn small" onClick={() => setFiche(e)}><Icone nom="imprimer" taille={16} /> Fiche QR</button>
    return null
  }

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <CrudResource
        title="Emprunts"
        nom="un emprunt"
        endpoint="emprunts"
        sansAjout
        filtres={filtresEmprunts}
        filtreInitial={filtre}
        fields={[
          { name: 'livre_id', label: 'Livre', type: 'select', options: livres.map((l) => ({ value: l.id, label: `${l.titre}, ${l.auteur} (${exemplairesDisponibles(l)} dispo.)` })), required: true },
          { name: 'adherent_id', label: 'Adhérent', type: 'select', options: adherents.map((a) => ({ value: a.id, label: `${a.nom} ${a.prenom}` })), required: true },
          { name: 'date_emprunt', label: "Date d'emprunt", type: 'date', required: true },
          { name: 'date_retour_prevue', label: 'Retour prévu', type: 'date', required: true },
          { name: 'rendu', label: 'Livre rendu', type: 'checkbox' },
        ]}
        columns={[
          { label: 'Livre', render: (e) => <strong>{e.livre?.titre}</strong> },
          { label: 'Adhérent', render: (e) => `${e.adherent?.nom} ${e.adherent?.prenom}` },
          { label: 'Emprunté le', render: (e) => dateFr(e.date_emprunt) },
          { label: 'Retour prévu', render: (e) => dateFr(e.date_retour_prevue) },
          { label: 'Statut', render: badgeStatut },
        ]}
        rowActions={actions}
        onSaved={() => { rechargerLivres(); onChange() }}
      />
      {fiche && <FicheEmprunt emprunt={fiche} onClose={() => setFiche(null)} />}
    </>
  )
}

// Chaque role a ses pages (Laravel verifie aussi les droits)
const pagesParRole = {
  admin: {
    livres: { label: 'Livres', icone: 'livres', component: Livres },
    categories: { label: 'Catégories', icone: 'categories', component: Categories },
    adherents: { label: 'Adhérents', icone: 'adherents', component: Adherents },
    emprunts: { label: 'Emprunts', icone: 'emprunts', component: Emprunts },
    retour: { label: 'Scanner un retour', icone: 'scan', component: ScanRetour },
    ia: { label: 'Recommandations IA', icone: 'ia', component: Recommandations },
  },
  adherent: {
    catalogue: { label: 'Catalogue', icone: 'livres', component: Catalogue },
    emprunts: { label: 'Mes emprunts', icone: 'emprunts', component: MesEmprunts },
    ia: { label: 'Recommandations IA', icone: 'ia', component: Recommandations },
  },
}

export default function App() {
  const [user, setUser] = useState(null)
  const [chargement, setChargement] = useState(!!jeton.lire())
  const [erreur, setErreur] = useState('')
  // Navigation simple avec useState (comme au TP07)
  const [page, setPage] = useState(null)
  const [livreId, setLivreId] = useState(null) // page detail d'un livre
  const [filtre, setFiltre] = useState(null)   // filtre de depart de la page Emprunts
  const [version, setVersion] = useState(0)     // change quand la cloche traite une demande : la page se recharge
  const [cloche, setCloche] = useState(0)       // change quand la page traite une demande : la cloche se recharge

  useEffect(() => {
    const oublier = () => { setUser(null); setPage(null) }
    window.addEventListener('deconnexion', oublier)
    // Deja connecte ? On demande a Laravel qui est l'utilisateur
    if (jeton.lire()) {
      api('me').then(setUser)
        .catch((e) => { if (jeton.lire()) setErreur(e.message) })
        .finally(() => setChargement(false))
    }
    return () => window.removeEventListener('deconnexion', oublier)
  }, [])

  async function deconnecter() {
    await api('logout', 'POST').catch(() => {})
    jeton.effacer()
    setUser(null)
    setPage(null)
  }

  if (chargement) return <p className="vide">Chargement...</p>
  if (erreur) return <p className="vide">Le serveur ne répond pas ({erreur}). Vérifiez que Laravel et MySQL sont démarrés, puis rechargez la page.</p>
  if (!user) return <Login onConnexion={setUser} />

  const pages = pagesParRole[user.role]
  const cle = page ?? Object.keys(pages)[0]
  const Page = pages[cle].component

  function changerPage(nouvelle, filtreEmprunts = null) {
    setPage(nouvelle)
    setLivreId(null)
    setFiltre(filtreEmprunts)
    setVersion((v) => v + 1)
  }

  // Cloche des notifications : demandes a traiter (admin) ou reponses et rappels (adherent)
  const notifications = user.role === 'admin'
    ? <Notifications version={cloche} onChange={() => setVersion((v) => v + 1)} onVoir={(f) => changerPage('emprunts', f)} />
    : <NotificationsAdherent onVoir={() => changerPage('emprunts')} />

  return (
    <Layout user={user} pages={pages} page={cle} onPage={changerPage} onDeconnexion={deconnecter} notifications={notifications}>
      {livreId
        ? <DetailLivre key={livreId} id={livreId} role={user.role} onRetour={() => setLivreId(null)} />
        : <Page key={`${cle}-${version}`} ouvrirLivre={setLivreId} filtre={filtre ?? undefined} onChange={() => setCloche((c) => c + 1)} />}
    </Layout>
  )
}
