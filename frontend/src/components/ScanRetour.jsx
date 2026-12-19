import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { api } from '../api'
import { dateFr, statutEmprunt } from '../utils'
import Icone from './Icone'

// Camera de l'ordinateur : lit les images une par une jusqu'a trouver un QR code
function Camera({ onCode }) {
  const video = useRef(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let actif = true
    let flux = null
    let minuterie = null
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const eteindre = () => flux?.getTracks().forEach((t) => t.stop())

    function lire() {
      if (!actif) return
      const v = video.current
      if (v.readyState >= 2 && v.videoWidth) {
        canvas.width = v.videoWidth
        canvas.height = v.videoHeight
        ctx.drawImage(v, 0, 0)
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const resultat = jsQR(image.data, image.width, image.height)
        if (resultat?.data) {
          onCode(resultat.data)
          return
        }
      }
      minuterie = setTimeout(lire, 150)
    }

    async function demarrer() {
      try {
        flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
        if (!actif) {
          eteindre()
          return
        }
        video.current.srcObject = flux
        await video.current.play()
        lire()
      } catch (e) {
        if (!actif) return
        if (!window.isSecureContext) {
          setError("Le navigateur ouvre la caméra seulement en HTTPS. Lancez « npm run dev:mobile » et ouvrez l'adresse https://, ou tapez le code de la fiche.")
          return
        }
        setError(e.name === 'NotAllowedError'
          ? 'La caméra est bloquée. Autorisez-la dans le navigateur, ou tapez le code de la fiche.'
          : "La caméra n'est pas disponible. Tapez le code écrit sous le QR.")
      }
    }
    demarrer()

    // En quittant la page, on eteint la camera
    return () => {
      actif = false
      clearTimeout(minuterie)
      eteindre()
    }
  }, [])

  if (error) return <p className="error" role="alert">{error}</p>
  return (
    <>
      <p>Placez le QR code de la fiche devant la caméra.</p>
      <div className="camera">
        <video ref={video} muted playsInline />
        <span className="viseur" aria-hidden="true" />
      </div>
    </>
  )
}

// Page admin : scanner la fiche, verifier les informations, confirmer le retour
export default function ScanRetour() {
  const [emprunt, setEmprunt] = useState(null)
  const [scan, setScan] = useState(true)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [fait, setFait] = useState(false)
  const [loading, setLoading] = useState(false)

  async function chercher(valeur) {
    setScan(false)
    setError('')
    try {
      setEmprunt(await api('emprunts/code/' + encodeURIComponent(valeur.trim().toUpperCase())))
    } catch (e) {
      setError(e.message)
    }
  }

  async function confirmer() {
    setLoading(true)
    setError('')
    try {
      setEmprunt(await api(`emprunts/${emprunt.id}/retour`, 'POST'))
      setFait(true)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function recommencer() {
    setEmprunt(null)
    setCode('')
    setError('')
    setFait(false)
    setScan(true)
  }

  const statut = emprunt && statutEmprunt(emprunt)

  return (
    <section>
      <div className="page-tete"><h1>Retour d'un livre</h1></div>

      {!emprunt && (
        <div className="card retour">
          {scan && <Camera onCode={chercher} />}
          {!scan && !error && <p>Recherche de l'emprunt...</p>}
          {error && (
            <>
              <p className="error" role="alert">{error}</p>
              <button type="button" className="btn primary" onClick={recommencer}><Icone nom="scan" taille={18} /> Scanner à nouveau</button>
            </>
          )}
          <form className="code-manuel" onSubmit={(e) => { e.preventDefault(); chercher(code) }}>
            <div className="field">
              <label htmlFor="code">Ou tapez le code de la fiche</label>
              <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="EMP-..." autoComplete="off" required />
            </div>
            <button className="btn">Chercher</button>
          </form>
        </div>
      )}

      {emprunt && (
        <div className="card retour">
          {fait && <p className="succes" role="status">Retour enregistré. Le livre est de nouveau disponible.</p>}
          <p><span className={`badge ${statut.classe}`}>{statut.texte}</span></p>
          <h2>{emprunt.livre.titre}</h2>
          <p className="muted">{emprunt.livre.auteur}</p>
          <dl>
            <dt>Adhérent</dt><dd><strong>{emprunt.adherent.prenom} {emprunt.adherent.nom}</strong></dd>
            <dt>E-mail</dt><dd>{emprunt.adherent.email}</dd>
            <dt>Téléphone</dt><dd>{emprunt.adherent.telephone || '—'}</dd>
            <dt>Emprunté le</dt><dd>{dateFr(emprunt.date_emprunt)}</dd>
            <dt>À rendre le</dt><dd>{dateFr(emprunt.date_retour_prevue)}</dd>
            {emprunt.rendu && <><dt>Rendu le</dt><dd>{dateFr(emprunt.date_retour)}</dd></>}
            <dt>Code</dt><dd><code>{emprunt.code}</code></dd>
          </dl>
          {error && <p className="error" role="alert">{error}</p>}
          {emprunt.rendu && !fait && <p className="muted">Ce livre a déjà été rendu.</p>}
          <div className="actions">
            <button type="button" className="btn" onClick={recommencer}>{emprunt.rendu ? 'Scanner une autre fiche' : 'Annuler'}</button>
            {!emprunt.rendu && <button type="button" className="btn primary" onClick={confirmer} disabled={loading}>Confirmer le retour</button>}
          </div>
        </div>
      )}
    </section>
  )
}
