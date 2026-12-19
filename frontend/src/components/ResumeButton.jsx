import { useState } from 'react'
import { api } from '../api'
import Icone from './Icone'

const noms = { resume: 'résumé', annee: 'année', categorie_id: 'catégorie' }

// Bouton IA : remplit le resume, l'annee et la categorie a partir du titre et de l'auteur
export default function ResumeButton({ form, setForm }) {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null) // { erreur, texte }

  async function generer() {
    if (!form.titre || !form.auteur) {
      setMessage({ erreur: true, texte: "Écrivez d'abord le titre et l'auteur." })
      return
    }
    setLoading(true)
    setMessage(null)
    try {
      const data = await api('ai/resume', 'POST', { titre: form.titre, auteur: form.auteur })
      // Quand l'IA n'a pas trouve une information, on garde la valeur du formulaire
      const trouves = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null))
      setForm((f) => f && { ...f, ...trouves })

      const manquants = Object.keys(noms).filter((k) => data[k] === null).map((k) => noms[k])
      if (manquants.length === 3) setMessage({ erreur: true, texte: "L'IA ne connaît pas ce livre. Remplissez les champs vous-même." })
      else if (manquants.length) setMessage({ texte: `À compléter vous-même : ${manquants.join(', ')}.` })
      else setMessage({ texte: "Champs remplis. Vérifiez-les avant d'enregistrer." })
    } catch (e) {
      setMessage({ erreur: true, texte: e.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ai-box">
      <button type="button" className="btn ai" onClick={generer} disabled={loading}>
        <Icone nom="ia" taille={18} /> {loading ? 'Recherche en cours...' : "Remplir avec l'IA"}
      </button>
      <span className={message?.erreur ? 'texte-erreur' : 'muted'} role="status">
        {message?.texte ?? "Résumé, année et catégorie à partir du titre et de l'auteur."}
      </span>
    </div>
  )
}
