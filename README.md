# BiblioSmart : la bibliothèque assistée par l'IA

Projet **React + Laravel API + MySQL** : 4 modules CRUD, deux types d'utilisateurs, un QR code pour chaque emprunt et **2 fonctionnalités d'intelligence artificielle** (API Google Gemini).

## Aperçu de l'application

### Connexion
![Connexion](screenshots/01-login.png)

### Côté admin (bibliothécaire)

| Gestion des livres | Remplir une fiche avec l'IA |
|---|---|
| ![Livres](screenshots/02-livres.png) | ![IA fiche](screenshots/03-ia-fiche.png) |

| Notifications des demandes | Emprunts avec filtres par statut |
|---|---|
| ![Notifications](screenshots/13-notifications.png) | ![Emprunts](screenshots/05-emprunts.png) |

| Fiche d'emprunt avec QR code | Scanner un retour |
|---|---|
| ![Fiche QR](screenshots/04-fiche-qr.png) | ![Retour](screenshots/06-retour.png) |

### Côté adhérent

| Catalogue | Recommandations IA |
|---|---|
| ![Catalogue](screenshots/07-catalogue.png) | ![Recommandations](screenshots/08-recommandations.png) |

| Reçu d'emprunt | Alerte sans recharger la page |
|---|---|
| ![Reçu](screenshots/15-recu.png) | ![Alerte](screenshots/18-alerte-adherent.png) |

### Sur téléphone

<p>
  <img src="screenshots/09-mobile.png" alt="Version mobile" width="260">
  &nbsp;&nbsp;
  <img src="screenshots/20-tel-acceptee.png" alt="Notification sur téléphone" width="260">
</p>

## Les utilisateurs

| Rôle | Ce qu'il peut faire |
|---|---|
| **Admin** (bibliothécaire) | Ajouter, modifier et supprimer les livres, catégories, adhérents et emprunts. Imprimer la fiche QR, scanner un retour, utiliser l'IA. |
| **Adhérent** | Voir le catalogue et la disponibilité des livres, voir ses propres emprunts, demander des recommandations à l'IA. |

L'admin crée le compte d'un adhérent en remplissant le champ « Mot de passe du compte » dans la page Adhérents.
Laravel vérifie les droits sur chaque route (middleware `auth:sanctum` et `admin`).

## Les modules

| Module | Ce qu'il fait |
|---|---|
| Catégories | Roman, Histoire, Science... |
| Livres | titre, auteur, année, quantité, résumé, catégorie, exemplaires disponibles |
| Adhérents | les lecteurs inscrits et leur compte |
| Emprunts | quel adhérent a emprunté quel livre, avec le statut « En cours », « En retard » ou « Rendu » |

Un livre est disponible si sa quantité est supérieure au nombre d'emprunts non rendus.

## Le QR code

1. Chaque emprunt reçoit un code unique (ex : `EMP-7KQ2MZP4XA`).
2. L'admin imprime la fiche : informations de l'emprunt + QR code.
3. Au retour du livre, l'admin ouvre « Scanner un retour » et montre la fiche à la caméra de l'ordinateur.
4. Les informations s'affichent, l'admin confirme, et le livre redevient disponible.

Si la caméra ne marche pas, on peut taper le code écrit sous le QR.
La caméra fonctionne seulement sur `localhost` ou en HTTPS (règle des navigateurs).

## L'intelligence artificielle

1. **« Remplir avec l'IA »** (formulaire d'un livre) : à partir du titre et de l'auteur, Gemini donne le résumé, l'année et la catégorie. La catégorie est choisie parmi celles de la base.
2. **« Recommandations IA »** : le lecteur écrit ce qu'il aime, Gemini choisit jusqu'à 3 livres du catalogue et explique pourquoi. Laravel ajoute la disponibilité de chaque livre.

Tout le code IA se trouve dans `backend/app/Http/Controllers/Api/AiController.php`. Laravel vérifie les réponses de Gemini avant de les envoyer à React.

## Structure du projet

```
backend/   (Laravel)
  app/Models/                 Categorie, Livre, Adherent, Emprunt, User (+ relations)
  app/Http/Controllers/Api/   contrôleurs CRUD, AuthController, AiController
  app/Http/Middleware/        AdminSeulement (routes réservées à l'admin)
  database/migrations/        les tables
  database/seeders/           données de test et comptes de démonstration
  routes/api.php              toutes les routes API
  tests/Feature/              tests automatiques
frontend/  (React + Vite)
  src/api.js                  fonction fetch vers Laravel (avec le jeton)
  src/App.jsx                 connexion, pages de chaque rôle, configuration des 4 modules
  src/components/Layout.jsx         barre du haut et menu burger
  src/components/CrudResource.jsx   composant CRUD générique (tableau + formulaire)
  src/components/FicheEmprunt.jsx   fiche à imprimer avec le QR code
  src/components/ScanRetour.jsx     caméra, lecture du QR et retour du livre
  src/components/ResumeButton.jsx   bouton « Remplir avec l'IA »
  src/components/Recommandations.jsx
```

## Installer le projet (la première fois)

Il faut PHP 8.3 ou plus, Composer, Node.js et MySQL (XAMPP).

1. Démarrer MySQL dans XAMPP et créer la base vide dans phpMyAdmin :
   ```sql
   CREATE DATABASE bibliosmart;
   ```
2. Backend :
   ```
   cd backend
   composer install
   copy .env.example .env
   php artisan key:generate
   ```
3. Coller une clé Gemini gratuite (https://aistudio.google.com/apikey) dans `backend/.env`, à la ligne `GEMINI_API_KEY=`.
4. Créer les tables et les données de test :
   ```
   php artisan migrate --seed
   ```
5. Frontend :
   ```
   cd frontend
   npm install
   ```

Les comptes de démonstration (admin et adhérent) sont écrits dans `backend/database/seeders/UserSeeder.php`.

## Lancer le projet

1. Démarrer MySQL dans XAMPP.
2. Terminal 1 : `cd backend` puis `php artisan serve`
3. Terminal 2 : `cd frontend` puis `npm run dev`
4. Ouvrir http://localhost:5173

## Ouvrir le site sur un téléphone (même Wi-Fi)

1. Lancer le backend comme d'habitude.
2. Dans le terminal du frontend, à la place de `npm run dev` :
   ```
   cd frontend
   npm run dev:mobile
   ```
3. Sur le téléphone, ouvrir l'adresse **Network** affichée par Vite, par exemple `https://192.168.1.20:5173`.
4. Le navigateur affiche un avertissement, car le certificat est créé sur l'ordinateur : choisir « Paramètres avancés », puis « Continuer vers le site ».

Pourquoi HTTPS ? Les navigateurs ouvrent la caméra seulement en HTTPS ou sur `localhost`.
Si le téléphone n'arrive pas à se connecter, le pare-feu Windows bloque peut-être Node.js sur ce réseau.
L'adresse change quand l'ordinateur change de réseau Wi-Fi.

Lancer les tests (ils n'utilisent pas la base MySQL) : `cd backend` puis `php artisan test`

Attention : `php artisan migrate:fresh --seed` efface toutes les données et remet les données de test.

## Routes de l'API

| Méthode | URL | Action | Accès |
|---|---|---|---|
| POST | `/api/login` | `{ email, password }` → `{ token, user }` | public |
| GET | `/api/me` | utilisateur connecté | connecté |
| POST | `/api/logout` | déconnexion | connecté |
| GET | `/api/livres`, `/api/livres/{id}` | consulter les livres | connecté |
| GET | `/api/mes-emprunts` | emprunts de l'adhérent connecté | connecté |
| POST | `/api/ai/recommandations` | `{ gouts }` → `{ recommandations: [{ livre, raison, disponible }] }` | connecté |
| POST / PUT / DELETE | `/api/livres` | ajouter, modifier, supprimer | admin |
| CRUD complet | `/api/categories`, `/api/adherents`, `/api/emprunts` | | admin |
| GET | `/api/emprunts/code/{code}` | emprunt du QR code scanné | admin |
| POST | `/api/emprunts/{id}/retour` | enregistrer le retour | admin |
| POST | `/api/ai/resume` | `{ titre, auteur }` → `{ resume, annee, categorie_id }` | admin |
