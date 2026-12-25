"""Concierge FAQ Agent: a small API that answers customer questions for any business in /knowledge."""
import os
import time
from collections import defaultdict, deque
from pathlib import Path
from typing import List, Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from agent import FaqAgent, load_businesses

load_dotenv()
BASE = Path(__file__).parent
agent = FaqAgent(load_businesses(BASE / "knowledge"))

app = FastAPI(title="Concierge FAQ Agent")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# --- simple per-visitor rate limit, so strangers can't burn through the free Gemini quota ---
PER_MINUTE, PER_DAY = 12, 150
seen = defaultdict(deque)


def allowed(ip):
    now = time.time()
    q = seen[ip]
    while q and now - q[0] > 86400:
        q.popleft()
    if len(q) >= PER_DAY or sum(1 for t in q if now - t < 60) >= PER_MINUTE:
        return False
    q.append(now)
    return True


class Turn(BaseModel):
    role: Literal["user", "bot"]
    text: str = Field(max_length=800)


class ChatIn(BaseModel):
    business: str
    message: str = Field(min_length=1, max_length=500)
    history: List[Turn] = Field(default_factory=list, max_length=12)


@app.get("/api/config/{business}")
def config(business: str):
    if business not in agent.businesses:
        raise HTTPException(404, "Unknown business")
    return agent.config(business)


@app.post("/api/chat")
def chat(body: ChatIn, request: Request):
    if body.business not in agent.businesses:
        raise HTTPException(404, "Unknown business")
    ip = request.headers.get("x-forwarded-for", request.client.host).split(",")[0].strip()
    if not allowed(ip):
        raise HTTPException(429, "Too many messages. Please wait a moment.")
    return agent.answer(body.business, body.message, [t.model_dump() for t in body.history])


@app.get("/health")
def health():
    return {"ok": True, "businesses": list(agent.businesses), "ai": bool(os.getenv("GEMINI_API_KEY"))}


@app.get("/widget.js")
def widget():
    return FileResponse(BASE / "static" / "widget.js", media_type="application/javascript")


@app.get("/")
def demo():
    return FileResponse(BASE / "static" / "demo.html")
