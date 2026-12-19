import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// npm run dev        : http://localhost:5173 (ordinateur)
// npm run dev:mobile : https://<adresse-du-pc>:5173 (telephone sur le meme Wi-Fi).
//   Le navigateur n'ouvre la camera qu'en HTTPS (ou sur localhost) :
//   ce mode cree un certificat local, a accepter une fois sur le telephone.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'mobile' ? [basicSsl()] : [])],
  server: {
    // host: true = le site est aussi accessible depuis le reseau Wi-Fi
    host: true,
    // Le proxy envoie les requetes /api vers Laravel (php artisan serve).
    // Laravel reste seulement sur l'ordinateur : le telephone passe par Vite.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
}))
