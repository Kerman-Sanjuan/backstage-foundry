"""The existing app for demo 1: a meeting summary API without AI.

`GET /meetings/{id}` returns the transcript. `POST /decisions/{id}` is the endpoint that
should return the minutes, but starts as a 501: the app has no project and no gateway key.
When `AI_GATEWAY_URL` and `AI_GATEWAY_KEY` are set, the same endpoint calls the gateway
alias and returns the structured minutes.

This is the app the team already has. It is not the generated reference implementation in
`demo/ai-actas-bot`; that one is what the platform template gives the team.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse

load_dotenv()

BASE_DIR = Path(__file__).parent
MEETINGS: dict[str, dict[str, Any]] = {
    item["id"]: item for item in json.loads((BASE_DIR / "meetings.json").read_text(encoding="utf-8"))
}

SYSTEM = """You are a meeting-minutes assistant. You receive a raw meeting transcript and \
return structured minutes as a single JSON object.

Rules:
- Return only JSON. No prose, no markdown fences.
- "summary": at most three sentences, in the language of the transcript.
- "decisions": only things the group actually agreed on. Discussions, open questions and \
proposals that were rejected are not decisions. Each decision may carry a short "rationale".
- "action_items": only concrete tasks somebody accepted. Each item has "task", "owner" and \
"due".
- "owner": copy the name exactly as it appears in the transcript. If the transcript does \
not say who owns the task, use null. Never guess a name, never infer one from a role.
- "due": an ISO date (YYYY-MM-DD) only if the transcript states one. Otherwise null.
- Do not add fields that were not asked for.

Output shape:
{
  "summary": "string",
  "decisions": [{"text": "string", "rationale": "string"}],
  "action_items": [{"task": "string", "owner": "string|null", "due": "string|null"}]
}
"""

app = FastAPI(title="Meetings API", version="1.0.0")


def _meeting(meeting_id: str) -> dict[str, Any]:
    meeting = MEETINGS.get(meeting_id)
    if meeting is None:
        raise HTTPException(status_code=404, detail=f"unknown meeting: {meeting_id}")
    return meeting


def _gateway_url() -> str:
    """Accept the alias URL or a base URL; the gateway route is /openai/v1/chat/completions."""
    url = os.environ.get("AI_GATEWAY_URL", "").strip().rstrip("/")
    if not url:
        raise RuntimeError("AI_GATEWAY_URL is not set")
    if url.endswith("/chat/completions"):
        return url
    if url.endswith("/openai/v1"):
        return f"{url}/chat/completions"
    return f"{url}/openai/v1/chat/completions"


def _json_content(content: str) -> dict[str, Any]:
    text = content.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1] if "\n" in text else text
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()
    try:
        value = json.loads(text)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=502, detail=f"model did not return JSON: {exc}") from exc
    if not isinstance(value, dict):
        raise HTTPException(status_code=502, detail="model returned JSON that is not an object")
    return value


@app.get("/")
def root() -> dict[str, str]:
    return {"service": "meetings-api", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health() -> dict[str, bool]:
    return {"ok": True}


@app.get("/meetings/{meeting_id}")
def meeting(meeting_id: str) -> dict[str, Any]:
    item = _meeting(meeting_id)
    return {"id": item["id"], "topic": item["topic"], "transcript": item["transcript"]}


@app.post("/decisions/{meeting_id}")
def decisions(meeting_id: str) -> JSONResponse:
    item = _meeting(meeting_id)
    url = os.environ.get("AI_GATEWAY_URL", "").strip()
    key = os.environ.get("AI_GATEWAY_KEY", "").strip()
    if not url or not key:
        return JSONResponse(
            status_code=501,
            content={"detail": "AI not configured: set AI_GATEWAY_URL and AI_GATEWAY_KEY"},
        )

    model = os.environ.get("AI_GATEWAY_MODEL", "chat")
    body = {
        "model": model,
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": f"Transcript:\n\n{item['transcript']}\n\nReturn the minutes as JSON."},
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.1,
    }
    try:
        response = httpx.post(
            _gateway_url(),
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json=body,
            timeout=60,
        )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"gateway call failed: {exc}") from exc

    if response.status_code == 429:
        retry_after = response.headers.get("Retry-After", "10")
        return JSONResponse(
            status_code=429,
            content={"detail": "gateway limit reached", "retry_after": retry_after},
            headers={"Retry-After": retry_after},
        )
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"gateway answered {response.status_code}: {response.text}")

    payload = response.json()
    try:
        content = payload["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail=f"unexpected gateway response: {payload}") from exc
    return JSONResponse(status_code=200, content=_json_content(content))
