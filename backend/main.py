import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from claude_parser import parse_intent

app = FastAPI(title="SolIntent Backend")

frontend_origins_env = os.getenv("FRONTEND_ORIGINS", "")
frontend_origins = [origin.strip() for origin in frontend_origins_env.split(",") if origin.strip()]
if not frontend_origins:
    frontend_origins = ["http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ParseIntentRequest(BaseModel):
    message: str
    walletAddress: str | None = ""
    wallet_address: str | None = ""


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/parse-intent")
async def parse_intent_endpoint(payload: ParseIntentRequest) -> dict:
    wallet = payload.walletAddress or payload.wallet_address or ""
    try:
        action = await parse_intent(payload.message, wallet)
        if not isinstance(action, dict):
            raise ValueError("Parser did not return an object")
        return {"action": action}
    except Exception:
        return {
            "action": {
                "type": "unknown",
                "message": "I couldn't understand that. Try a simpler command.",
            }
        }
