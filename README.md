# IdeaForge backend

Collects what's trending (Hacker News, GitHub, arXiv, Hugging Face, DEV), turns it into scoped
project ideas, and serves them to the web page. No AI key is needed.

## How everything connects

```
 Hacker News ─┐
 GitHub ──────┤                       ┌───────────────┐
 arXiv ───────┼─► sources.py ─► SQLite ─► ideas.py ──► │ ideas table   │
 Hugging Face ┤   (every 6h)  signals   (keyword match)   └──────┬────────┘
 DEV ─────────┘                                               │
                                          GET /api/ideas ◄────┤
 Browser (static/index.html) ─────────── GET /api/signals ◄───┘
   scores ideas against the student's skills/interests/time/goal in the browser
```

- Ideas come from a hand-written catalog (`app/catalog.json`). Each is matched to the best live headline, repo or paper, so "why now" links to something real.
- Everything is free to run: no paid API.
- Personalisation (skills, interests, time, goal) runs in the browser, so no accounts are needed yet.

## Run locally

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Open http://localhost:8000. Live matches appear a few seconds after startup.

## Endpoints

| Route | What it does |
|---|---|
| GET /api/ideas | latest generated ideas |
| GET /api/signals | top collected items per source |
| POST /api/refresh | run the pipeline now (needs header `x-admin-token`, set `ADMIN_TOKEN` first) |

## Add ideas or sources

In `app/sources.py` write a function returning `[{source,title,url,score}]` and add it to `SOURCES`.
To add an idea, append it to `app/catalog.json` and add matching keywords in `app/ideas.py`. Source ideas: Product Hunt, Devpost, Reddit (needs an API key), job-board skill counts.

## Deploy

Any host that runs Python works (Render, Railway, Fly.io). Start command:
`uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set the env vars from `.env.example`.
SQLite needs a persistent disk; for more scale move to Postgres.

## Before launching publicly

- Respect each source's terms and rate limits; set `GITHUB_TOKEN`.
- Add rate limiting on the API and keep `ADMIN_TOKEN` secret.
- Check generated ideas for quality before showing them (a review queue is a good next step).

## Settings (environment variables)

| Name | What it does |
|---|---|
| `ADMIN_TOKEN` | A password you invent. Anyone who sends it in the `x-admin-token` header can call `POST /api/refresh` to force a fetch now. Empty means that route is switched off. Visitors never need it. |
| `GITHUB_TOKEN` | Optional. A free token from github.com/settings/tokens (no permissions needed) that raises GitHub's request limit. The app makes one GitHub call per refresh, so you rarely need it. |
| `REFRESH_HOURS` | Hours between fetches (default 6). It also fetches on every startup. |
| `RATE_LIMIT_PER_MIN` | Max API requests per visitor per minute (default 60). Over the limit gets a 429. |
| `DB_PATH` | Where the SQLite file lives. |

Set these in your host's dashboard, never in the code or in git. Locally: `uvicorn app.main:app --env-file .env`.

## Keeping the database across restarts

Free hosts often wipe files on restart. That is OK here: the 48 ideas are in `catalog.json` and live items are re-fetched on every startup, so the site rebuilds itself in seconds. If you want history to survive, attach a small persistent disk and set `DB_PATH` to a path on it (e.g. `/data/ideaforge.db`).

## Feedback link

In `static/index.html`, set `FEEDBACK_URL` near the top of the script to your Google Form link. While it still says `REPLACE_ME`, the link is hidden.

## Security

What is already built in:
- **No logins, no user data, no uploads.** Nothing personal is stored on the server. Saved ideas stay in each visitor's browser.
- **Rate limiting** on the API (60/min per visitor) and a much stricter one on `/api/refresh` (5/min).
- **Admin route off by default.** It needs `ADMIN_TOKEN` of at least 16 characters, compares it safely, and has a one-minute cooldown.
- **Security headers:** a strict Content-Security-Policy (only your own script may run), no framing (clickjacking), no MIME sniffing, HTTPS-only after the first visit, no referrer sent.
- **Links from outside sources are checked:** only `http(s)` links are saved or shown, so a malicious `javascript:` link cannot appear on a card. Outside text is always inserted as plain text, never as HTML.
- **No SQL injection:** every database query is parameterized.
- **Fixed outbound requests only:** the server fetches just the five hard-coded source URLs, never an address a visitor supplies.
- **API docs pages are disabled**, and `ALLOWED_HOSTS` can lock the app to your own domain.

What you still need to do:
1. Use a long random `ADMIN_TOKEN`, set it only in the host's dashboard, and never commit `.env`.
2. If a token ever leaks (a screenshot, a public repo), create a new one and delete the old one.
3. Keep dependencies updated: run `pip install pip-audit && pip-audit` now and then. Turn on Dependabot and secret scanning in your GitHub repo.
4. Set `ALLOWED_HOSTS` to your site's address once you have it.
5. Use your host's HTTPS (Render and Railway do this automatically) and never run the app as an admin or root user.
6. If you later add accounts, forms or comments, re-check security before launching: that is where real risks begin.
