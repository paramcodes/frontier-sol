# SolIntent

SolIntent is a dark-terminal AI assistant for Solana devnet actions.  
Users connect a wallet, type plain-English commands, preview actions, and execute supported transactions.

## Tech stack

- Next.js (App Router, TypeScript, Tailwind)
- Solana Wallet Adapter + `@solana/web3.js`
- FastAPI backend for intent parsing
- Optional Anthropic API (free local parser fallback is included)

## Local development

### 1) Frontend

```bash
cd solintent
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

### 2) Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

Backend runs at `http://localhost:8000`.

## Environment variables

### Frontend (`solintent/.env.local`)

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

### Backend (`solintent/backend/.env`)

```bash
ANTHROPIC_API_KEY=your_key_here
FRONTEND_ORIGINS=http://localhost:3000
```

`ANTHROPIC_API_KEY` is optional. If omitted, backend uses a free local parser fallback.

## Deployment

### Frontend (Vercel)

1. Import repo into Vercel.
2. Set Root Directory to `solintent`.
3. Add environment variable:
   - `NEXT_PUBLIC_API_BASE_URL=https://your-backend-domain`
4. Deploy.

### Backend (Render/Railway)

Use root directory `solintent/backend`.

- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Environment variables:
  - `ANTHROPIC_API_KEY` (optional)
  - `FRONTEND_ORIGINS=https://your-frontend-domain`

For multiple frontend domains, use comma-separated values in `FRONTEND_ORIGINS`.
