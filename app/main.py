import os, time, secrets, threading
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from apscheduler.schedulers.background import BackgroundScheduler
from . import db, sources, ideas

lock = threading.Lock()
RATE = int(os.getenv("RATE_LIMIT_PER_MIN", "60"))
REFRESH_RATE = 5                                   # /api/refresh: 5 tries a minute per visitor
TRUST_PROXY = os.getenv("TRUST_PROXY", "1") == "1"  # host puts the real visitor IP in X-Forwarded-For
hits = defaultdict(deque)
last_refresh = 0.0

CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
       "font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; "
       "base-uri 'none'; form-action 'none'; frame-ancestors 'none'")

def pipeline():
    """collect signals -> match ideas -> store"""
    with lock:
        status = sources.collect()
        out = ideas.generate(db.top_signals())
        db.save_ideas(out)
        return {"sources": status, "ideas": len(out)}

@asynccontextmanager
async def lifespan(app):
    db.init()
    if not db.latest_ideas()[1]:
        db.save_ideas(ideas.generate([]))  # site has ideas immediately, even before the first fetch
    threading.Thread(target=pipeline, daemon=True).start()  # fetch on every startup
    sched = BackgroundScheduler()
    sched.add_job(pipeline, "interval", hours=float(os.getenv("REFRESH_HOURS", "6")))
    sched.start()
    yield
    sched.shutdown(wait=False)

# no /docs, /redoc or /openapi.json: nobody needs a map of the API
app = FastAPI(title="IdeaForge", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

if os.getenv("ALLOWED_HOSTS"):  # e.g. ALLOWED_HOSTS=myapp.onrender.com
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=[h.strip() for h in os.environ["ALLOWED_HOSTS"].split(",")])

def client_ip(request: Request):
    if TRUST_PROXY:
        fwd = request.headers.get("x-forwarded-for")
        if fwd:  # the host's proxy appends the real IP at the END; the left side can be faked by the visitor
            return fwd.split(",")[-1].strip()
    return request.client.host if request.client else "?"

@app.middleware("http")
async def guard(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/"):
        key = client_ip(request) + ("|r" if path == "/api/refresh" else "|a")
        limit = REFRESH_RATE if path == "/api/refresh" else RATE
        q, now = hits[key], time.time()
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= limit:
            return JSONResponse({"detail": "Too many requests, try again in a minute"}, status_code=429)
        q.append(now)
        if len(hits) > 5000:
            hits.clear()
    resp = await call_next(request)
    h = resp.headers
    h["Content-Security-Policy"] = CSP
    h["X-Content-Type-Options"] = "nosniff"
    h["X-Frame-Options"] = "DENY"
    h["Referrer-Policy"] = "no-referrer"
    h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.headers.get("x-forwarded-proto") == "https":
        h["Strict-Transport-Security"] = "max-age=31536000"
    if path in ("/api/ideas", "/api/signals"):
        h["Cache-Control"] = "public, max-age=60"
    return resp

@app.get("/api/ideas")
def get_ideas():
    made, items = db.latest_ideas()
    return {"updated": made, "ideas": items}

@app.get("/api/signals")
def get_signals():
    return {"signals": db.top_signals(per_source=5)}

@app.post("/api/refresh")
def refresh(x_admin_token: str = Header(default="")):
    global last_refresh
    want = os.getenv("ADMIN_TOKEN", "")
    if len(want) < 16 or not secrets.compare_digest(x_admin_token.encode(), want.encode()):
        raise HTTPException(403, "Refresh is disabled or the token is wrong")
    if time.time() - last_refresh < 60:
        raise HTTPException(429, "Refreshed less than a minute ago")
    last_refresh = time.time()
    return pipeline()

app.mount("/", StaticFiles(directory="static", html=True), name="static")
