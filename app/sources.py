"""One function per source. Each returns a list of {source,title,url,score}.
To add a source: write a function and add it to SOURCES."""
import os, datetime as dt, xml.etree.ElementTree as ET
import httpx
from . import db

def hacker_news(c):
    r = c.get("https://hn.algolia.com/api/v1/search", params={"tags": "front_page", "hitsPerPage": 20}).json()
    return [dict(source="Hacker News", title=h["title"],
                 url=h.get("url") or f"https://news.ycombinator.com/item?id={h['objectID']}",
                 score=h.get("points") or 0) for h in r["hits"] if h.get("title")]

def github(c):
    since = (dt.date.today() - dt.timedelta(days=7)).isoformat()
    h = {"Accept": "application/vnd.github+json"}
    if os.getenv("GITHUB_TOKEN"):
        h["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    r = c.get("https://api.github.com/search/repositories", headers=h,
              params={"q": f"created:>{since}", "sort": "stars", "order": "desc", "per_page": 15}).json()
    return [dict(source="GitHub", title=f'{i["full_name"]}: {i.get("description") or ""}'[:200],
                 url=i["html_url"], score=i["stargazers_count"]) for i in r["items"]]

def arxiv(c):
    q = "cat:cs.AI OR cat:cs.LG OR cat:cs.RO OR cat:cs.CR"
    r = c.get("http://export.arxiv.org/api/query", params={"search_query": q, "sortBy": "submittedDate", "max_results": 15})
    ns = {"a": "http://www.w3.org/2005/Atom"}
    es = ET.fromstring(r.text).findall("a:entry", ns)
    return [dict(source="arXiv", title=" ".join(e.find("a:title", ns).text.split()),
                 url=e.find("a:id", ns).text, score=100 - i) for i, e in enumerate(es)]

def hugging_face(c):
    r = c.get("https://huggingface.co/api/models", params={"sort": "trendingScore", "limit": 15}).json()
    return [dict(source="Hugging Face", title=f'{m["id"]} ({m.get("pipeline_tag") or "model"})',
                 url="https://huggingface.co/" + m["id"], score=m.get("trendingScore") or m.get("likes") or 0) for m in r]

def dev_to(c):
    r = c.get("https://dev.to/api/articles", params={"top": 1, "per_page": 15}).json()
    return [dict(source="DEV", title=a["title"], url=a["url"], score=a["positive_reactions_count"]) for a in r]

SOURCES = [hacker_news, github, arxiv, hugging_face, dev_to]

def collect():
    rows, status = [], {}
    with httpx.Client(timeout=15, follow_redirects=True, headers={"User-Agent": "ideaforge/0.1"}) as c:
        for f in SOURCES:
            try:
                got = f(c)
                rows += got
                status[f.__name__] = len(got)
            except Exception as e:  # one broken source must not stop the rest
                status[f.__name__] = f"failed: {type(e).__name__}"
    if rows:
        db.add_signals(rows)
    return status
