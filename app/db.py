import sqlite3, json, os, time

P = os.getenv("DB_PATH", "ideaforge.db")

def c():
    x = sqlite3.connect(P)
    x.row_factory = sqlite3.Row
    return x

def init():
    with c() as x:
        x.execute("create table if not exists signals(url text primary key, source text, title text, score real, seen integer)")
        x.execute("create table if not exists ideas(id integer primary key, made integer, data text)")

def add_signals(rows):
    now = int(time.time())
    rows = [r for r in rows if str(r.get("url", "")).lower().startswith(("http://", "https://")) and r.get("title")]
    for r in rows:
        r["title"], r["url"] = str(r["title"])[:300], str(r["url"])[:500]
    with c() as x:
        x.executemany("insert or replace into signals values(?,?,?,?,?)",
                      [(r["url"], r["source"], r["title"], r["score"], now) for r in rows])

def top_signals(per_source=8, days=7):
    cutoff = int(time.time()) - days * 86400
    with c() as x:
        rows = x.execute("select * from signals where seen>? order by score desc", (cutoff,)).fetchall()
    out, count = [], {}
    for r in rows:
        if count.get(r["source"], 0) < per_source:
            count[r["source"]] = count.get(r["source"], 0) + 1
            out.append(dict(r))
    return out

def save_ideas(items):
    with c() as x:
        x.execute("insert into ideas(made,data) values(?,?)", (int(time.time()), json.dumps(items)))

def latest_ideas():
    with c() as x:
        r = x.execute("select made,data from ideas order by id desc limit 1").fetchone()
    return (r["made"], json.loads(r["data"])) if r else (None, [])
