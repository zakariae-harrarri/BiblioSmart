// Le jeton (token) recu a la connexion est garde dans le navigateur
export const jeton = {
  lire: () => localStorage.getItem('jeton'),
  garder: (valeur) => localStorage.setItem('jeton', valeur),
  effacer: () => localStorage.removeItem('jeton'),
}

// Petite fonction pour appeler l'API Laravel avec fetch
export async function api(url, method = 'GET', body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  }
  if (jeton.lire()) options.headers.Authorization = 'Bearer ' + jeton.lire()
  if (body) options.body = JSON.stringify(body)

  const res = await fetch('/api/' + url, options)

  if (res.status === 204) return null // DELETE reussi

  const data = await res.json().catch(() => null)
  if (res.status === 401) {
    // Jeton absent ou expire : App.jsx affiche la page de connexion
    jeton.effacer()
    window.dispatchEvent(new Event('deconnexion'))
    throw new Error('Votre session a expiré. Reconnectez-vous.')
  }
  if (!res.ok) {
    // Erreurs de validation Laravel (422) ou autres erreurs
    const errors = data?.errors ? Object.values(data.errors).flat().join(' ') : null
    throw new Error(errors || data?.message || 'Erreur ' + res.status)
  }
  return data
}
