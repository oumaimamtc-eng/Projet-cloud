# 🚀 TaskFlow – Application FullStack JS Microservices

> **M206 – CC3** | 2ème Année | 2025/2026  
> Application collaborative de gestion de projets et tâches en architecture microservices

---

## 📋 Table des Matières

1. [Vue d'ensemble](#-vue-densemble)
2. [Architecture](#-architecture)
3. [Stack Technique](#-stack-technique)
4. [Microservices](#-microservices)
5. [Fonctionnalités](#-fonctionnalités)
6. [Démarrage Rapide](#-démarrage-rapide)
7. [API Documentation](#-api-documentation)
8. [Structure du Projet](#-structure-du-projet)

---

## 🎯 Vue d'ensemble

**TaskFlow** est une application web collaborative permettant aux équipes de gérer leurs projets et tâches.  
Elle est construite selon une architecture **Cloud Native Microservices** avec :

- **4 microservices** Express.js indépendants
- **1 service Frontend** React.js
- **API Gateway** Nginx pour le routage
- **Docker Compose** pour l'orchestration
- **Socket.io** pour la collaboration temps réel
- **JWT** pour l'authentification sécurisée

---

## 🏗️ Architecture

```
                    ┌─────────────────────────────────────┐
                    │         React Frontend               │
                    │         (Port 3000)                  │
                    └──────────────────┬──────────────────┘
                                       │ HTTP / WebSocket
                    ┌──────────────────▼──────────────────┐
                    │        Nginx API Gateway             │
                    │        (Port 80 – Reverse Proxy)     │
                    └────┬──────────┬──────────┬──────────┘
                         │          │          │
            ┌────────────▼──┐  ┌────▼──────┐  ┌▼──────────┐  ┌──────────────┐
            │  Auth Service  │  │ Project   │  │  Task     │  │  Chat        │
            │  Port 4001     │  │ Service   │  │  Service  │  │  Service     │
            │                │  │ Port 4002 │  │ Port 4003 │  │  Port 4004   │
            └───────┬────────┘  └─────┬─────┘  └─────┬─────┘  └──────┬───────┘
                    │                 │               │                │
            ┌───────▼──────┐  ┌──────▼──────┐  ┌────▼──────┐  ┌─────▼──────┐
            │ MongoDB Auth │  │MongoDB Proj │  │MongoDB    │  │MongoDB Chat │
            │ Redis Cache  │  │             │  │Tasks      │  │Redis Pub/Sub│
            └──────────────┘  └─────────────┘  └───────────┘  └─────────────┘
```

---

## 🛠️ Stack Technique

| Couche          | Technologie                                  |
|-----------------|----------------------------------------------|
| **Frontend**    | React.js 18, React Router v6, Recharts       |
| **UI/Style**    | CSS Custom (Dark Theme), DM Sans font        |
| **Drag & Drop** | @hello-pangea/dnd (react-beautiful-dnd v2)   |
| **Temps Réel**  | Socket.io Client + Server                   |
| **Backend**     | Node.js 20, Express.js 4                    |
| **Auth**        | JWT (Access + Refresh tokens), bcryptjs      |
| **Base de données** | MongoDB 7 (Mongoose ODM)               |
| **Cache**       | Redis 7 (présence en ligne, session)         |
| **Gateway**     | Nginx (reverse proxy + rate limiting)        |
| **Conteneurs**  | Docker + Docker Compose                      |
| **Validation**  | express-validator                            |
| **Sécurité**    | helmet, cors, rate-limiting                  |

---

## 📦 Microservices

### 1. Auth Service (Port 4001)
Responsabilité : Authentification, gestion des utilisateurs et des rôles

| Endpoint                          | Méthode | Auth   | Description                  |
|-----------------------------------|---------|--------|------------------------------|
| `/api/auth/register`              | POST    | Public | Inscription                  |
| `/api/auth/login`                 | POST    | Public | Connexion (JWT)              |
| `/api/auth/refresh`               | POST    | Public | Rafraîchir le token          |
| `/api/auth/logout`                | POST    | JWT    | Déconnexion                  |
| `/api/auth/me`                    | GET     | JWT    | Profil courant               |
| `/api/auth/verify`                | GET     | JWT    | Vérification interne token   |
| `/api/users`                      | GET     | Admin  | Liste + recherche            |
| `/api/users/:id`                  | GET/PUT | JWT    | Détails / Mise à jour        |
| `/api/users/:id`                  | DELETE  | Admin  | Suppression                  |
| `/api/users/:id/block`            | PATCH   | Admin  | Bloquer un utilisateur       |
| `/api/users/:id/unblock`          | PATCH   | Admin  | Débloquer un utilisateur     |
| `/api/users/:id/change-password`  | PUT     | JWT    | Changer le mot de passe      |

### 2. Project Service (Port 4002)
Responsabilité : CRUD projets, catégories, membres

| Endpoint                          | Méthode  | Description                 |
|-----------------------------------|----------|-----------------------------|
| `/api/projects`                   | GET/POST | Liste (filtrée) / Création  |
| `/api/projects/stats`             | GET      | Statistiques dashboard      |
| `/api/projects/:id`               | GET/PUT/DELETE | CRUD projet           |
| `/api/projects/:id/members`       | POST     | Ajouter un membre           |
| `/api/projects/:id/members/:uid`  | DELETE   | Retirer un membre           |
| `/api/categories`                 | GET/POST | Catégories                  |
| `/api/categories/:id`             | PUT/DELETE | Gestion catégorie         |

### 3. Task Service (Port 4003)
Responsabilité : CRUD tâches, Kanban, commentaires

| Endpoint                          | Méthode  | Description                 |
|-----------------------------------|----------|-----------------------------|
| `/api/tasks`                      | GET/POST | Liste Kanban / Création     |
| `/api/tasks/stats`                | GET      | Stats par statut/priorité   |
| `/api/tasks/:id`                  | GET/PUT/DELETE | CRUD tâche            |
| `/api/tasks/:id/status`           | PATCH    | Changer statut (Kanban DnD) |
| `/api/tasks/:id/comments`         | POST     | Ajouter commentaire         |
| `/api/tasks/:id/comments/:cid`    | DELETE   | Supprimer commentaire       |

### 4. Chat Service (Port 4004)
Responsabilité : Messagerie temps réel (Socket.io), notifications push

**Events Socket.io :**
| Événement           | Direction   | Description                    |
|---------------------|-------------|--------------------------------|
| `join_project`      | Client→Server | Rejoindre une salle projet   |
| `send_message`      | Client→Server | Envoyer un message           |
| `new_message`       | Server→Client | Nouveau message reçu         |
| `typing_start/stop` | Bidirectionnel | Indicateur de frappe        |
| `notification`      | Server→Client | Notification push            |
| `online_users`      | Server→Client | Liste utilisateurs en ligne  |

**API REST :**
| Endpoint                          | Description                 |
|-----------------------------------|-----------------------------|
| `GET /api/chat/messages/:projectId` | Historique messages       |
| `DELETE /api/chat/messages/:id`   | Supprimer message           |
| `GET /api/chat/notifications`     | Liste notifications         |
| `PATCH /api/chat/notifications/:id/read` | Marquer comme lu   |
| `PATCH /api/chat/notifications/read-all` | Tout marquer lu    |
| `POST /api/chat/notifications`    | Créer notification (interne)|

---

## 🚀 Démarrage Rapide

### Prérequis
- Docker Desktop installé
- Docker Compose v2+

### Lancement en une commande

```bash
# Cloner le projet
git clone https://github.com/votre-equipe/taskflow.git
cd taskflow

# Lancer tous les services
docker compose up --build

# L'application est disponible sur http://localhost
```

### Compte Admin par défaut
Créer le premier compte via `/register`, puis modifier le rôle en base :
```bash
docker exec -it taskflow-mongo-auth mongosh
use taskflow_auth
db.users.updateOne({ email: "admin@email.com" }, { $set: { role: "admin" } })
```

### Commandes utiles

```bash
# Voir les logs
docker compose logs -f auth-service

# Redémarrer un service
docker compose restart task-service

# Arrêter tout
docker compose down

# Supprimer volumes (reset DB)
docker compose down -v
```

---

## 🔐 Sécurité

- **Passwords** hashés avec bcrypt (salt factor 12)
- **JWT** access token (15min) + refresh token (7j) avec rotation
- **RBAC** (Role-Based Access Control) : admin / member / guest
- **Rate limiting** via Nginx (30 req/s API, 5 req/s auth)
- **Helmet** headers de sécurité sur chaque service
- **CORS** configuré sur tous les services

---

## 📁 Structure du Projet

```
taskflow/
├── docker-compose.yml          # Orchestration de tous les services
├── nginx/
│   └── nginx.conf              # Configuration API Gateway
├── auth-service/               # Microservice authentification
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── server.js
│       ├── controllers/        # auth.controller, user.controller
│       ├── models/             # User.model
│       ├── middleware/         # auth, error, validate
│       ├── routes/             # auth.routes, user.routes
│       └── utils/              # jwt.utils
├── project-service/            # Microservice projets
│   └── src/
│       ├── controllers/        # project.controller, category.controller
│       ├── models/             # Project.model, Category.model
│       └── routes/
├── task-service/               # Microservice tâches
│   └── src/
│       ├── controllers/        # task.controller
│       ├── models/             # Task.model (avec comments)
│       └── routes/
├── chat-service/               # Microservice chat + notifications
│   └── src/
│       ├── server.js           # Socket.io + Express
│       ├── models/             # Message.model, Notification.model
│       └── routes/
└── frontend/                   # React Application
    └── src/
        ├── App.jsx             # Router principal
        ├── context/            # AuthContext
        ├── pages/              # Dashboard, Projects, Tasks, Users, Profile
        ├── components/         # Layout, TaskCard, modals
        ├── services/           # api.js (axios), socket.js
        └── styles/             # globals.css (dark theme)
```

---

## 👥 Équipe

| Membre   | Responsabilité                                      |
|----------|-----------------------------------------------------|
| Membre 1 | Auth Service (JWT, RBAC, CRUD Users)                |
| Membre 2 | Project Service + Category + Docker                 |
| Membre 3 | Task Service (Kanban, commentaires, stats)          |
| Membre 4 | Chat Service (Socket.io, notifs) + Frontend React   |

---

*Module M206 – CC3 | 2ème Année 2025/2026*
