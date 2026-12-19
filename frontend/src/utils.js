// 2026-12-05 -> 05/12/2026
export function dateFr(date) {
  return date ? date.substring(0, 10).split('-').reverse().join('/') : '—'
}

// Date du jour au format AAAA-MM-JJ (heure locale)
export function aujourdhui() {
  const d = new Date()
  const deux = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
}

// Date dans n jours au format AAAA-MM-JJ
export function dansJours(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  const deux = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
}

// Statut d'un emprunt : cle (pour les filtres), texte + couleur du badge
export function statutEmprunt(e) {
  if (e.statut === 'en_attente') return { cle: 'attente', texte: 'En attente', classe: 'attente' }
  if (e.statut === 'refuse') return { cle: 'refuse', texte: 'Refusé', classe: '' }
  if (e.rendu) return { cle: 'rendu', texte: 'Rendu', classe: 'ok' }
  if (e.date_retour_prevue.substring(0, 10) < aujourdhui()) return { cle: 'retard', texte: 'En retard', classe: 'late' }
  return { cle: 'cours', texte: 'En cours', classe: 'info' }
}

// Exemplaires encore disponibles d'un livre
export function exemplairesDisponibles(livre) {
  return Math.max(0, livre.quantite - (livre.emprunts_en_cours ?? 0))
}
