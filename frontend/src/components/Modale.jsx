import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import Icone from './Icone'

// Fenetre au-dessus de la page (balise <dialog> du navigateur, la touche Echap la ferme)
export default function Modale({ titre, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])

  return createPortal(
    <dialog ref={ref} className="modale" onClose={onClose} aria-label={titre}>
      <div className="modale-tete">
        <h2>{titre}</h2>
        <button type="button" className="btn-icone" onClick={onClose} aria-label="Fermer"><Icone nom="fermer" /></button>
      </div>
      {children}
    </dialog>,
    document.body,
  )
}
