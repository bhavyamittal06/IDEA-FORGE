"""No AI key needed. Ideas come from a hand-written catalog (app/catalog.json).
Each idea has keywords ("k"). On every refresh we find the best live signal for each idea,
so 'why now' shows a real, linked headline. Ideas with no match keep their default text."""
import json, pathlib

CATALOG = json.loads((pathlib.Path(__file__).parent / "catalog.json").read_text(encoding="utf-8"))

def generate(signals):
    out = []
    for idea in CATALOG:
        best, top = None, 0
        for s in signals:
            t = s["title"].lower()
            n = sum(1 for k in idea.get("k", []) if k in t)
            if n > top:
                best, top = s, n
        item = {k: v for k, v in idea.items() if k != "k"}
        if best:
            item.update(sig="Trending on %s: %s" % (best["source"], best["title"][:100]), src=best["source"], u=best["url"])
        out.append(item)
    out.sort(key=lambda x: "u" not in x)  # ideas backed by a live signal first
    return out
