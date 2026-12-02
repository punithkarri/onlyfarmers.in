<div align="center">

# 🌾 OnlyFarmers.in — Agricultural B2B Live Auction Platform

### *Full-Stack React, TypeScript, Express, Socket.IO & MySQL Marketplace*

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express%20%2B%20Socket.IO-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-Knex.js-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://knexjs.org/)
[![CI](https://img.shields.io/github/actions/workflow/status/punithkarri/onlyfarmers.in/ci.yml?style=for-the-badge&label=CI)](https://github.com/punithkarri/onlyfarmers.in/actions)

> A multi-role agricultural auction and logistics web application connecting farmers, verified buyers, and platform administrators with real-time Socket.IO bidding, escrow stage tracking, and transport coordination.

</div>

---

## 📌 Overview

**OnlyFarmers.in** separates a TypeScript React frontend (`frontend/`) from an Express + Socket.IO + Knex/MySQL API backend (`backend/`), orchestrated for local container workflows via `docker-compose.yml`.

### Core Roles & Capabilities
- **Farmers:** Create agricultural produce/livestock auction listings, manage status, and request logistics/transport.
- **Buyers:** Register profiles for verification and participate in live auctions over Socket.IO.
- **Admin / Super Admin:** Approve accounts, monitor active auctions, manage staged escrow payments, and oversee transport workflows.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    Client["React + TypeScript Client (frontend/)"] -->|REST API| Express["Express Server (backend/src/server.js)"]
    Client <-->|Real-Time Bids| Socket["Socket.IO Server"]
    Express --> Auth["JWT Auth & RBAC Middleware"]
    Express --> Knex["Knex.js Migrations & Queries"]
    Knex --> MySQL[("MySQL Database")]
```

---

## 📁 Project Structure

```text
onlyfarmers.in/
├── .github/workflows/ci.yml       # Backend JS syntax check + Frontend tsc & CRA build CI
├── .gitignore                     # Ignores node_modules, builds, logs, uploads & .env
├── docker-compose.yml             # Local multi-service container setup
├── nginx.conf / vercel.json       # Reverse proxy & hosting config templates
├── backend/
│   ├── env.example                # Backend environment configuration template
│   ├── migrations/                # Knex SQL schema migrations (001..006)
│   └── src/
│       ├── server.js              # Express & Socket.IO server entry point
│       ├── config/database.js     # Knex / MySQL connection setup
│       ├── middleware/            # Auth & error handling middleware
│       └── routes/                # admin, auctions, auth, bids, payments, superAdmin, transport, users
└── frontend/
    ├── tsconfig.json              # TypeScript configuration for Create React App
    ├── package.json               # React 18, React Query, Tailwind CSS, Socket.IO Client
    └── src/                       # Pages, Contexts (SocketContext), Services & UI components
```

---

## ⚙️ Installation & Running Locally

### Prerequisites
- **Node.js** 18+ and **npm**
- **MySQL** 8+ (or Docker Compose)

### 1. Backend Setup
```bash
git clone https://github.com/punithkarri/onlyfarmers.in.git
cd onlyfarmers.in/backend
cp env.example .env    # Configure DB_HOST, DB_NAME, DB_USER, DB_PASSWORD, JWT_SECRET
npm install
npm run migrate
npm run dev            # Starts API server (default PORT=5000)
```

### 2. Frontend Setup
```bash
cd ../frontend
npm install
npm start              # Runs development server on http://localhost:3000 (proxied to :5000)
```

---

## 🧪 Verification & Build

Validate backend syntax and build the frontend TypeScript bundle:

```bash
# Backend JS syntax validation
for f in backend/src/**/*.js backend/src/*.js; do node --check "$f"; done

# Frontend typecheck & production build
cd frontend
npx tsc --noEmit
npm run build
```

*(Note: Backend automated tests require configuring a live MySQL instance and test database via `backend/.env`.)*

---

## 👤 Author

**Karri Punith**
- GitHub: [@punithkarri](https://github.com/punithkarri)
- Portfolio: [karri-punith.vercel.app](https://karri-punith.vercel.app/)
- LinkedIn: [linkedin.com/in/karripunith](https://www.linkedin.com/in/karripunith/)
