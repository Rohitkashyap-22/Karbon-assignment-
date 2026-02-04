# SplitMint — Your Gateway to Karbon

Full-stack MERN expense-splitting app: auth, groups (max 3 participants + you), expenses with equal/percentage/custom splits, balance engine, and settlement suggestions.

## Prerequisites

- Node.js 18+
- MongoDB running locally (or set `MONGODB_URI`)

## Setup

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env: set MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

Server runs at `http://localhost:5000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:3000` and proxies `/api` to the backend.

## Usage

1. Register / log in with email.
2. Create a group (max 3 other participants + you).
3. Add participants, then add expenses (amount, description, date, payer, split mode).
4. View balance summary and "Settle up" suggestions per group.
5. Use search and filters on the group expenses page.

## API overview

- `POST /api/auth/register` — register
- `POST /api/auth/login` — login
- `GET/POST/PATCH/DELETE /api/groups` — groups CRUD
- `POST /api/groups/:id/participants` — add participant
- `GET/POST/PATCH/DELETE /api/expenses` — expenses (query: groupId, search, participant, dateFrom, dateTo)
- `GET /api/balance/group/:groupId` — balance and settlements for a group
- `GET /api/balance/summary` — your overall summary

All group/expense/balance routes require `Authorization: Bearer <token>`.

---

## Deploy both frontend and backend on Vercel

1. Push the repo to GitHub and import the project in [Vercel](https://vercel.com).
2. **Do not** set a Root Directory — use the repo root so both the frontend and the `api/` serverless function are used.
3. In **Settings → Environment Variables**, add:
   - `MONGODB_URI` — your MongoDB connection string (e.g. [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))
   - `JWT_SECRET` — a long random string for signing tokens
4. Deploy. Vercel will run `npm run build` (builds the frontend), serve the app from `frontend/dist`, and route `/api/*` to your Express backend as a serverless function.

**Note:** Do not set `VITE_API_URL` when deploying both on Vercel; the app uses relative `/api` so it hits the same domain.

---

## Deploy frontend and backend separately

1. **Backend** on [Railway](https://railway.app), [Render](https://render.com), or [Cyclic](https://cyclic.sh): set `MONGODB_URI` and `JWT_SECRET`. Note the backend URL.
2. **Frontend** on Vercel: set **Root Directory** to `frontend`, add env var `VITE_API_URL` = your backend URL (no trailing slash).
3. Ensure the backend allows your Vercel frontend origin (the app uses `cors({ origin: true })` by default).
