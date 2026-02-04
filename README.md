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

## Deploy frontend to Vercel

1. **Deploy the backend first** (required for the app to work):

   - Use [Railway](https://railway.app), [Render](https://render.com), or [Cyclic](https://cyclic.sh).
   - Set env vars: `MONGODB_URI` (e.g. [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) connection string), `JWT_SECRET`.
   - Note your backend URL (e.g. `https://your-app.railway.app`).

2. **Deploy the frontend to Vercel**:

   - Push the repo to GitHub and import the project in [Vercel](https://vercel.com).
   - Set **Root Directory** to `frontend` (in Project Settings → General).
   - Add **Environment Variable**:
     - Name: `VITE_API_URL`
     - Value: your backend URL, e.g. `https://your-app.railway.app`
     - Apply to Production (and Preview if you want).
   - Deploy. Vercel will run `npm run build` and serve the `dist` folder.

3. **CORS**: Your backend must allow the Vercel frontend origin. The backend already uses `cors({ origin: true })`, which allows any origin; for production you can restrict to your Vercel domain, e.g. `https://your-project.vercel.app`.
