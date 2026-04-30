# VDI System

Full-stack web app for creating a per-user desktop workspace backed by Kubernetes.

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: SQLite
- Orchestration: Kubernetes client for Pod/Service creation

## Prerequisites

- Node.js 18+ and npm
- A working Kubernetes context such as Docker Desktop or minikube
- Windows path access configured for the hostPath volume used by the backend

## Local Setup

1. Install backend dependencies:

```bash
cd backend
npm install
```

2. Create a backend env file:

```bash
copy .env.example .env
```

3. Install frontend dependencies:

```bash
cd ../frontend
npm install
```

4. Start the backend:

```bash
cd ../backend
npm start
```

5. Start the frontend:

```bash
cd ../frontend
npm run dev
```

## GitHub Upload

1. Create a new repository on GitHub.
2. From the project root, run:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## Notes

- Do not commit `backend/users.db` or any `.env` file.
- Set `JWT_SECRET` in `backend/.env` before deploying.
- The frontend currently talks to `http://localhost:5000`; update that if you deploy the backend elsewhere.
