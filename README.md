# MetroVault — Real-Time Multiplayer Property Board Game

MetroVault is a full-stack, authoritative, browser-based multiplayer property-trading board game built with React, TypeScript, Vite, Tailwind CSS, DaisyUI, Framer Motion, Zustand, Node.js, Express, Socket.IO, Zod, Prisma, and PostgreSQL.

## Architecture & Project Structure

```
metrovault/
├── client/          # React + Vite + Tailwind/DaisyUI + Framer Motion + Zustand SPA
├── server/          # Express + Socket.IO authoritative multiplayer backend
├── shared/          # Shared TypeScript types, board maps, card decks & pure game engine
├── prisma/          # PostgreSQL Prisma schema & seed script
├── render.yaml      # Render Web Service deployment blueprint
├── .env.example     # Environment variable template
└── package.json     # npm workspaces monorepo scripts
```

## Features

- **Authoritative Game Engine (`shared/src/game-engine`)**: Explicit state machine (`WAITING_FOR_PLAYERS` → `STARTING` → `ROLLING_DICE` → `MOVING_PLAYER` → `RESOLVING_LANDING` → `BUYING_PROPERTY` → `AUCTION` → `MANAGING_PROPERTIES` → `TRADING` → `END_OF_TURN` → `GAME_OVER`).
- **3 Selectable 40-Space Maps**: *Classic World*, *Grand Europe*, and *Neon Pacific* (cities with country badges, airports, utilities, taxes, Treasure & Surprise decks, Prison, Go to Prison, Vacation, and Special Events).
- **13 Functional Room Settings**: Max players (2–8), Private room, Allow AI bots, Only logged-in users, Board map selection, x2 rent on full sets, Vacation cash pool, Live auctions, No rent in prison, Mortgage/unmortgage, Even build rule, Starting cash, and Randomize player order.
- **Full Multiplayer Interactions**: Multi-asset trading (cash + properties + counteroffers), timed live auctions, houses & hotels, Treasure & Surprise cards, Prison bail/doubles/release passes, real-time room chat, disconnection/reconnection recovery, host transfer, and bankruptcy/victory rankings.

---

## 1. Install Dependencies

```bash
npm install
npm run prisma:generate
```

## 2. Set Up PostgreSQL (Local or Supabase)

Create a `.env` file at the project root by copying `.env.example`:

```bash
cp .env.example .env
```

### Option A: Zero-Install Local PostgreSQL (Embedded PGlite Server)

If you do not have PostgreSQL installed locally, start the built-in local Postgres server in Terminal 1:

```bash
npm run dev:local-db
```

Then set in `.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres?schema=public&sslmode=disable&connection_limit=1
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres?schema=public&sslmode=disable&connection_limit=1
```

### Option B: Standard Local PostgreSQL or Supabase PostgreSQL

Set `DATABASE_URL` and `DIRECT_URL` in `.env` to your Postgres connection string.

## 3. Run Prisma Migrations & Push Schema

For local development:

```bash
npm run prisma:push
```

For production/versioned migrations:

```bash
npm run prisma:migrate
```

## 4. Seed the Board Maps & Card Decks

```bash
npm run prisma:seed
```

*(Note: The server also automatically bootstraps default maps and card decks on startup if the `BoardMap` table is empty.)*

## 5. Run the Project Locally

```bash
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend API & Socket.IO**: `http://localhost:4000`
- **Health Check**: `http://localhost:4000/health`

## 6. Run Tests & Production Build

```bash
# Shared game engine unit tests (11 suites/cases)
npm test

# Full-stack HTTP + Socket.IO + PostgreSQL E2E multiplayer test
npm run test:e2e

# Production build (shared + server + client)
npm run build
```

---

## 7. Production Deployment Guide

### Step 1: Connect Production Database (Supabase PostgreSQL)

1. Create a free project on [Supabase](https://supabase.com).
2. Open **Project Settings → Database → Connection string**.
3. Copy:
   - **Transaction / Session Pooler URI** → `DATABASE_URL`
   - **Direct Connection URI** → `DIRECT_URL` (used by Prisma migrations)
4. Locally (pointing `.env` temporarily or via CI) run:
   ```bash
   npx prisma migrate deploy --schema=prisma/schema.prisma
   npx tsx prisma/seed.ts
   ```

### Step 2: Deploy the Backend (Render)

1. Push this repository to GitHub/GitLab.
2. On [Render](https://render.com), click **New → Blueprint** (uses `render.yaml`) or create a **Web Service**:
   - **Build Command**: `npm install && npm run prisma:generate && npm run build:shared && npm run build:server`
   - **Start Command**: `npm run prisma:migrate:deploy && npm --workspace=server run start`
   - **Health Check Path**: `/health`
3. Configure Environment Variables on Render:
   - `NODE_ENV=production`
   - `PORT=4000`
   - `DATABASE_URL=<Supabase Pooler URL>`
   - `DIRECT_URL=<Supabase Direct URL>`
   - `JWT_SECRET=<random 64-char secret>`
   - `CLIENT_URL=https://your-app.vercel.app`
   - `SERVER_URL=https://your-backend.onrender.com`
   - `GOOGLE_CLIENT_ID=<optional Google OAuth Client ID>`
4. WebSockets are enabled automatically on Render Web Services.

### Step 3: Deploy the Frontend (Vercel)

1. On [Vercel](https://vercel.com), import the repository.
2. Set **Root Directory** to `client` (or keep root and configure build):
   - **Root Directory**: `client`
   - **Build Command**: `cd .. && npm install && npm run build:shared && npm run build:client`
   - **Output Directory**: `dist`
3. Configure Environment Variables on Vercel:
   - `VITE_API_URL=https://your-backend.onrender.com`
   - `VITE_SOCKET_URL=https://your-backend.onrender.com`
   - `VITE_GOOGLE_CLIENT_ID=<optional Google OAuth Client ID>`
4. `client/vercel.json` is included so deep links (`/room/ABCD12`, `/game/ABCD12`) resolve properly.
5. After Vercel assigns your HTTPS URL, ensure `CLIENT_URL` on Render matches your exact Vercel URL (`https://your-app.vercel.app`).

### Step 4: Test a Multiplayer Room Using Two Different Devices

1. Open your deployed HTTPS URL (`https://your-app.vercel.app`) on **Device A** (e.g., desktop browser).
2. Click **Create Private Room**, choose your player name, avatar, and token, and click **Create Room**.
3. Click **Copy Invite Link** (e.g., `https://your-app.vercel.app/room/ABCD12`).
4. Open that invite URL on **Device B** (e.g., mobile phone on cellular or another browser).
5. Enter a player name on Device B and click **Join This Room**.
6. Verify both players appear in the lobby in real time, toggle settings on Device A, and click **Start Match**.
7. Roll dice, buy or auction properties, trade, chat, and test refreshing Device B to confirm reconnection state recovery.
