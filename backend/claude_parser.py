import json
import os
import re
from typing import Any, Dict

from dotenv import load_dotenv

try:
    from anthropic import AsyncAnthropic
except Exception:  # pragma: no cover
    AsyncAnthropic = None

load_dotenv()

SYSTEM_PROMPT = """
You are SolIntent, an AI that parses natural language commands into Solana blockchain actions.

Given a user message, extract the intent and return ONLY a JSON object with no extra text, no markdown, no explanation.

Supported actions:
- swap: { "type": "swap", "fromToken": "USDC", "toToken": "SOL", "amount": <number> }
- send: { "type": "send", "toAddress": "<wallet>", "amount": <number>, "token": "SOL" }
- balance: { "type": "balance" }
- unknown: { "type": "unknown", "message": "<friendly explanation of what you don't understand>" }

Token name rules:
- "SOL" or "solana" -> "SOL"
- "USDC" or "usdc" or "dollars" -> "USDC"
- If amount is missing for swap/send, set amount to null

Return ONLY the JSON. No other text.
""".strip()


def _normalize_token(raw: str | None) -> str | None:
    if not raw:
        return None
    value = raw.upper()
    if value in {"SOL", "SOLANA"}:
        return "SOL"
    if value in {"USDC", "DOLLARS", "USD"}:
        return "USDC"
    return value


def _extract_number(text: str) -> float | None:
    match = re.search(r"(\d+(?:\.\d+)?)", text)
    return float(match.group(1)) if match else None


def _fallback_parse(message: str) -> Dict[str, Any]:
    text = message.strip()
    lowered = text.lower()

    if "balance" in lowered:
        return {"type": "balance"}

    if "swap" in lowered:
        amount = _extract_number(lowered)
        token_matches = re.findall(r"\b(sol|solana|usdc|dollars)\b", lowered)
        if len(token_matches) >= 2:
            from_token = _normalize_token(token_matches[0])
            to_token = _normalize_token(token_matches[1])
            return {
                "type": "swap",
                "fromToken": from_token or "USDC",
                "toToken": to_token or "SOL",
                "amount": amount,
            }
        return {
            "type": "unknown",
            "message": "I found a swap request but couldn't detect both tokens.",
        }

    if "send" in lowered:
        amount = _extract_number(lowered)
        token_match = re.search(r"\b(sol|solana|usdc|dollars)\b", lowered)
        token = _normalize_token(token_match.group(1) if token_match else "sol")
        address_match = re.search(r"\b[1-9A-HJ-NP-Za-km-z]{32,44}\b", text)
        to_address = address_match.group(0) if address_match else ""
        if to_address:
            return {
                "type": "send",
                "toAddress": to_address,
                "amount": amount,
                "token": token or "SOL",
            }
        return {
            "type": "unknown",
            "message": "I found a send request but couldn't detect a valid wallet address.",
        }

    return {
        "type": "unknown",
        "message": "I couldn't understand that yet. Try swap, send, or balance commands.",
    }


async def parse_intent(message: str, wallet_address: str) -> Dict[str, Any]:
    api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    if not api_key or AsyncAnthropic is None:
        return _fallback_parse(message)

    client = AsyncAnthropic(api_key=api_key)
    try:
        response = await client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=300,
            system=SYSTEM_PROMPT,
            messages=[
                {
                    "role": "user",
                    "content": f"Wallet: {wallet_address}\nMessage: {message}",
                }
            ],
        )
        raw = response.content[0].text if response.content else "{}"
        parsed = json.loads(raw)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass

    return _fallback_parse(message)
