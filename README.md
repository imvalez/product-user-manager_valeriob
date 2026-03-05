# Product User Manager

Product User Manager is a full-stack portfolio application for managing products and users with role-based access and optional two-factor authentication.

## Tech stack

- Frontend: React, React Router, Axios
- Backend: Node.js, Express
- Data persistence: local JSON store (`backend/data/store.json` at runtime)
- Security: JWT authentication + TOTP 2FA (Speakeasy)

## Features

- user registration and login
- role-based authorization (admin and standard users)
- product CRUD with availability toggling
- user administration for active/inactive status and role updates
- two-factor authentication setup, verification, and disable flow
- first registered account becomes admin automatically (for quick local setup)

## Repository structure

```text
product-user-manager_valeriob/
├─ frontend/
│  ├─ src/
│  └─ .env.example
├─ backend/
│  ├─ controllers/
│  ├─ data/
│  ├─ routes/
│  └─ .env.example
└─ .github/workflows/
```

## Requirements

- Node.js 20+ (LTS recommended)
- npm 10+

## Environment setup

Backend (`backend/.env`):

```bash
PORT=5000
JWT_SECRET=replace-with-a-strong-secret
TWO_FACTOR_APP_NAME=Product User Manager
CORS_ORIGIN=http://localhost:3000
```

Note: no database service is required. The backend creates `backend/data/store.json` automatically from `backend/data/store.example.json`.

Frontend (`frontend/.env`):

```bash
REACT_APP_API_URL=http://localhost:5000/api
```

## Local development

Backend:

```bash
cd backend
npm ci
npm start
```

Frontend (new terminal):

```bash
cd frontend
npm ci
npm start
```

Frontend URL: `http://localhost:3000`
Backend URL: `http://localhost:5000`

## Quality checks

Backend:

```bash
cd backend
npm test
```

Frontend:

```bash
cd frontend
npm run build
npm run test:ci
```

## Security notes

- no real credentials are committed
- sample values in `.env.example` are placeholders only
- use a strong `JWT_SECRET` in production
- report vulnerabilities via `SECURITY.md`

## Open source

- License: MIT (`LICENSE`)
- Contributing guide: `CONTRIBUTING.md`
- Security policy: `SECURITY.md`
- Code of conduct: `CODE_OF_CONDUCT.md`
- Changelog: `CHANGELOG.md`

Maintainer: @valbot
