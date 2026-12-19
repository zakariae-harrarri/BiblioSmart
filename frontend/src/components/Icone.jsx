// Petites icones SVG (traits), sans bibliotheque externe
const traces = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  fermer: 'M6 6l12 12M18 6L6 18',
  livres: 'M4 4h4v16H4zM8 4h4v16H8zM13.5 5l3.8-1 3.7 15-3.8 1z',
  categories: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  adherents: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M18 14.5a7 7 0 014 6.5',
  emprunts: 'M4 8h14l-4-4M20 16H6l4 4',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16',
  ia: 'M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.5h5',
  sortir: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  imprimer: 'M7 9V3h10v6M7 18H4V9h16v9h-3M7 14h10v7H7z',
  plus: 'M12 5v14M5 12h14',
  recherche: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
  cloche: 'M6 9a6 6 0 0112 0c0 6 2.5 8 2.5 8h-17S6 15 6 9M10 20.5a2.2 2.2 0 004 0',
  retour: 'M19 12H5M11 6l-6 6 6 6',
  valider: 'M5 12.5l4.5 4.5L19 7',
  recu: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
}

export default function Icone({ nom, taille = 20 }) {
  return (
    <svg className="icone" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={traces[nom]} />
    </svg>
  )
}
