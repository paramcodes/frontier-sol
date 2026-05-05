# SolIntent Backend

## Run locally

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Optional: add your Anthropic API key to .env
uvicorn main:app --reload --port 8000
```

If `ANTHROPIC_API_KEY` is missing, the backend uses a free local parser fallback.
