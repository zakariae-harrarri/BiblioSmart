import { useEffect, useState } from 'react'
import { api } from '../api'
import Icone from './Icone'
import Modale from './Modale'

/**
 * Composant generique CRUD (comme au TP12).
 * props :
 *  - title      : titre de la page
 *  - nom        : nom d'un element, ex 'un livre'
 *  - endpoint   : ex 'livres'
 *  - fields     : champs du formulaire [{ name, label, type, options, aide }]
 *  - columns    : colonnes du tableau [{ label, render(item) }]
 *  - extra      : (optionnel) bouton en plus dans le formulaire, ex: IA
 *  - rowActions : (optionnel) boutons en plus sur chaque ligne : rowActions(item, recharger)
 *  - onSaved    : (optionnel) appele apres un changement, avec l'element s'il vient d'etre ajoute
 *  - filtres    : (optionnel) boutons de filtre [{ cle, label, test(item) }], avec le nombre d'elements
 *  - filtreInitial : (optionnel) cle du filtre choisi au depart
 *  - sansAjout  : (optionnel) cache le bouton « Ajouter »
 */
export default function CrudResource({ title, nom, endpoint, fields, columns, extra, rowActions, onSaved, filtres, filtreInitial, sansAjout }) {
  const emptyForm = Object.fromEntries(fields.map((f) => [f.name, f.type === 'checkbox' ? false : '']))

  const [items, setItems] = useState([])
  const [form, setForm] = useState(null) // null = formulaire ferme
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [recherche, setRecherche] = useState('')
  const [filtre, setFiltre] = useState(filtreInitial ?? filtres?.[0]?.cle)

  // READ : charger la liste
  async function load() {
    try {
      setItems(await api(endpoint))
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // La cloche previent quand il y a du nouveau (ex. "maj:emprunts") : la liste se recharge
    window.addEventListener('maj:' + endpoint, load)
    return () => window.removeEventListener('maj:' + endpoint, load)
  }, [endpoint])

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
  }

  // CREATE ou UPDATE
  async function handleSubmit(e) {
    e.preventDefault()
    // Les champs vides deviennent null (pour les champs "nullable")
    const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]))
    setSaving(true)
    try {
      const item = editingId
        ? await api(`${endpoint}/${editingId}`, 'PUT', data)
        : await api(endpoint, 'POST', data)
      close()
      load()
      onSaved?.(editingId ? null : item)
    } catch (e) {
      setFormError(e.message)
    } finally {
      setSaving(false)
    }
  }

  function startCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
  }

  function startEdit(item) {
    setEditingId(item.id)
    setForm(Object.fromEntries(fields.map((f) => {
      let v = item[f.name] ?? (f.type === 'checkbox' ? false : '')
      if (f.type === 'date' && v) v = v.substring(0, 10)
      return [f.name, v]
    })))
    setFormError('')
  }

  function close() {
    setForm(null)
  }

  // DELETE
  async function handleDelete(id) {
    if (!window.confirm('Voulez-vous vraiment supprimer cet élément ?')) return
    try {
      await api(`${endpoint}/${id}`, 'DELETE')
      load()
      onSaved?.(null)
    } catch (e) {
      setError(e.message)
    }
  }

  function renderInput(f) {
    const common = { id: f.name, name: f.name, onChange: handleChange, required: f.required }
    if (f.type === 'select') {
      return (
        <select {...common} value={form[f.name]}>
          <option value="">-- Choisir --</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )
    }
    if (f.type === 'textarea') return <textarea {...common} rows="5" value={form[f.name]} />
    if (f.type === 'checkbox') return <input {...common} type="checkbox" checked={!!form[f.name]} />
    if (f.type === 'password') {
      return <input {...common} type="password" minLength="8" autoComplete="new-password" value={form[f.name]} />
    }
    return <input {...common} type={f.type || 'text'} value={form[f.name]} />
  }

  // Recherche dans les valeurs de la ligne (et de ses relations)
  const mot = recherche.trim().toLowerCase()
  const texte = (v) => (v && typeof v === 'object' ? Object.values(v).map(texte).join(' ') : String(v ?? ''))
  const filtreChoisi = filtres?.find((x) => x.cle === filtre)
  const visibles = items
    .filter((i) => !filtreChoisi || filtreChoisi.test(i))
    .filter((i) => !mot || texte(i).toLowerCase().includes(mot))

  return (
    <section>
      <div className="page-tete">
        <h1>{title} <span className="compte">{items.length}</span></h1>
        <label className="recherche">
          <Icone nom="recherche" taille={18} />
          <input type="search" placeholder="Rechercher" aria-label="Rechercher" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        </label>
        {!sansAjout && <button type="button" className="btn primary" onClick={startCreate}><Icone nom="plus" taille={18} /> Ajouter</button>}
      </div>

      {filtres && (
        <div className="filtres" role="group" aria-label="Filtrer">
          {filtres.map((x) => (
            <button key={x.cle} type="button" className={filtre === x.cle ? 'puce active' : 'puce'} aria-pressed={filtre === x.cle} onClick={() => setFiltre(x.cle)}>
              {x.label} <span className="puce-nombre">{items.filter(x.test).length}</span>
            </button>
          ))}
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}

      <div className="card tableau">
        {loading ? (
          <p className="vide">Chargement...</p>
        ) : visibles.length === 0 ? (
          <p className="vide">{mot || filtreChoisi?.test ? 'Aucun élément ne correspond.' : sansAjout ? 'La liste est vide.' : 'La liste est vide. Cliquez sur « Ajouter » pour commencer.'}</p>
        ) : (
          <table>
            <thead>
              <tr>
                {columns.map((c) => <th key={c.label}>{c.label}</th>)}
                <th><span className="cache">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((item) => (
                <tr key={item.id}>
                  {columns.map((c) => <td key={c.label} data-label={c.label}>{c.render(item) ?? '—'}</td>)}
                  <td className="actions-ligne">
                    {rowActions?.(item, load)}
                    <button type="button" className="btn small" onClick={() => startEdit(item)}>Modifier</button>
                    <button type="button" className="btn small danger" onClick={() => handleDelete(item.id)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <Modale titre={`${editingId ? 'Modifier' : 'Ajouter'} ${nom}`} onClose={close}>
          <form onSubmit={handleSubmit}>
            <div className="grid">
              {fields.map((f) => (
                <div key={f.name} className={f.type === 'textarea' ? 'field full' : 'field'}>
                  <label htmlFor={f.name}>{f.label}{f.required && ' *'}</label>
                  {renderInput(f)}
                  {f.aide && <small className="muted">{f.aide}</small>}
                </div>
              ))}
            </div>
            {extra?.(form, setForm)}
            {formError && <p className="error" role="alert">{formError}</p>}
            <div className="actions">
              <button type="button" className="btn" onClick={close}>Annuler</button>
              <button type="submit" className="btn primary" disabled={saving}>{editingId ? 'Enregistrer' : 'Ajouter'}</button>
            </div>
          </form>
        </Modale>
      )}
    </section>
  )
}
