# Concierge — FAQ Support Agent (Agent #2)

A customer-support chatbot you can add to any business website with one line of code.
It answers from the business's own FAQ, never invents prices, and hands over to WhatsApp when it isn't sure or when a customer wants to book.

```
Customer question
      │
      ▼
 1. Retrieval (BM25) ── finds the most relevant FAQ entries for this business
      │
      ▼
 2. Gemini ─────────── answers ONLY from those entries, returns JSON {answer, handoff}
      │   (if Gemini is down / rate-limited / no key → plain FAQ matching instead)
      ▼
 3. Guardrails ──────── unsure, booking or "talk to a human" → WhatsApp button
```

## Run it on Windows

1. Install Python 3.10+ (tick "Add to PATH").
2. Double-click `start.bat`. It creates a virtual environment, installs the requirements and starts the server.
3. Open http://127.0.0.1:8000 and click the chat bubble (bottom-left).

It works immediately **without any API key**, in FAQ-only mode (it matches questions to the FAQ list).
For real AI answers:

1. Get a free key at https://aistudio.google.com (Get API key).
2. Open the `.env` file that `start.bat` created and paste it after `GEMINI_API_KEY=`.
3. Restart. `http://127.0.0.1:8000/health` should now show `"ai": true`.

Gemini model names change often. If you see "model not found" in the console, open
https://aistudio.google.com/rate-limit to see the models your key can use and put one in `GEMINI_MODEL`.
Free-tier limits are small, so the agent caches repeated questions and rate-limits each visitor
(12 messages a minute, 150 a day, edit `PER_MINUTE` / `PER_DAY` in `app.py`).

## Add it to a website

```html
<script src="https://YOUR-SERVER/widget.js" data-business="gloss-atelier"></script>
```

Optional attributes: `data-position="right"`, `data-color="#FF4F9A"`, `data-api="https://YOUR-SERVER"`.
The bubble sits bottom-left by default so it doesn't cover the Concierge WhatsApp button on your sites.

## Add a new business

Copy any file in `knowledge/`, rename it (the file name becomes the `data-business` value) and edit it:

- `name`, `whatsapp` (country code, no +), `greeting`, `color`, `suggestions` (quick-question buttons)
- `basics`: address, hours, phone (always given to the AI)
- `faqs`: question and answer pairs. Write answers the way you want them said, with exact prices.
- `info`: extra facts as plain sentences

Then run `python selftest.py` to check a few questions still behave.

## Deploy it (so live websites can use it)

The websites are static, but this agent needs a Python server (and keeps the Gemini key private).
A free host like Render works: new Web Service from your GitHub repo, build command `pip install -r requirements.txt`,
start command `uvicorn app:app --host 0.0.0.0 --port $PORT`, then add `GEMINI_API_KEY`, `GEMINI_MODEL` and
`ALLOWED_ORIGINS` (your site URLs, comma separated) as environment variables. Free instances sleep when idle,
so the first message after a quiet spell can take about a minute.
Use the Render URL in the script tag.

## Files

| File | What it does |
| --- | --- |
| `agent.py` | Retrieval, Gemini call, guardrails, FAQ-only fallback |
| `app.py` | FastAPI server: `/api/chat`, `/api/config/<business>`, `/widget.js`, `/health` |
| `static/widget.js` | The chat bubble (shadow DOM, so it can't clash with a site's CSS) |
| `knowledge/*.json` | One file per business. Samples for Gloss Atelier, Stillwater Spa and Crown & Razor |
| `selftest.py` | Offline check of retrieval and handoff behaviour |
