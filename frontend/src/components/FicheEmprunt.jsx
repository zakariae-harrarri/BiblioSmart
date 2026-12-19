import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { dateFr } from '../utils'
import Icone from './Icone'
import Modale from './Modale'

// Fiche (ou recu) d'emprunt a imprimer : informations + QR code (qui contient le code de l'emprunt)
export default function FicheEmprunt({ emprunt, titre = "Fiche d'emprunt", onClose }) {
  const [qr, setQr] = useState('')
  const { livre, adherent } = emprunt

  useEffect(() => {
    QRCode.toDataURL(emprunt.code, { width: 400, margin: 2 }).then(setQr)
  }, [emprunt.code])

  return (
    <Modale titre={titre} onClose={onClose}>
      <div className="fiche">
        <div className="fiche-tete">
          <div>
            <strong className="marque">BiblioSmart</strong>
            <p>{titre} n° {emprunt.id}</p>
          </div>
          <div className="fiche-qr">
            {qr && <img src={qr} alt={`QR code ${emprunt.code}`} />}
            <code>{emprunt.code}</code>
          </div>
        </div>
        <dl>
          <dt>Adhérent</dt><dd><strong>{adherent.prenom} {adherent.nom}</strong></dd>
          <dt>E-mail</dt><dd>{adherent.email}</dd>
          <dt>Téléphone</dt><dd>{adherent.telephone || '—'}</dd>
          <dt>Livre</dt><dd><strong>{livre.titre}</strong></dd>
          <dt>Auteur</dt><dd>{livre.auteur}</dd>
          <dt>Emprunté le</dt><dd>{dateFr(emprunt.date_emprunt)}</dd>
          <dt>À rendre avant le</dt><dd><strong>{dateFr(emprunt.date_retour_prevue)}</strong></dd>
        </dl>
        <p className="fiche-note">Présentez cette fiche quand vous rendez le livre.</p>
        <div className="signatures"><span>Signature de l'adhérent</span><span>Signature du bibliothécaire</span></div>
      </div>
      <div className="actions">
        <button type="button" className="btn" onClick={onClose}>Fermer</button>
        <button type="button" className="btn primary" disabled={!qr} onClick={() => window.print()}><Icone nom="imprimer" taille={18} /> Imprimer</button>
      </div>
    </Modale>
  )
}
