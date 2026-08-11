#!/usr/bin/env python3
"""Build the landing page as one self-contained HTML file.

Everything inlined — CSS, and the hero as a data URI — so it opens from a phone,
an AirDrop, or a USB stick with no server and no network. Same content and same
numbers as the app's landing route, read from the same generated JSON.

    python3 tools/build-landing.py            # -> dist/LoL-Landing.html
"""
from __future__ import annotations
import base64, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "app" / "src" / "data"
ART = ROOT / "app" / "public" / "art"


def data_uri(p: Path) -> str:
    mime = "image/jpeg" if p.suffix in (".jpg", ".jpeg") else "image/png"
    return f"data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}"


def main(out_path: str = "dist/LoL-Landing.html", artifact: bool = False) -> None:
    book = json.loads((DATA / "book.json").read_text())
    atlas = json.loads((DATA / "atlas.json").read_text())
    screen = json.loads((DATA / "screenplay.json").read_text())
    memory = json.loads((DATA / "memory.json").read_text())
    dist = json.loads((DATA / "distillation.json").read_text())
    worlds = json.loads((DATA / "worlds.json").read_text())
    novel = next(l for l in dist["ladders"] if l["id"] == "novel")

    hero = data_uri(ART / "hero-cephas.jpg")
    t = book["totals"]

    stages = [
        ("01 · Source", t["chapters"], f"chapters, {t['scenes']} scenes", "What exists"),
        ("02 · Distil", f"{novel['tally']['complete']}/{len(novel['steps'])}",
         "Snowflake steps complete", "Structure recovered from it"),
        ("03 · World", len(atlas["places"]), "places, drawn from the prose",
         "Facts, held in one place"),
        ("04 · Adapt", screen["totals"]["episodes"],
         f"episodes, {memory['totals']['strong']} scenes conformed",
         "The same story, other ladders"),
        ("05 · Produce", worlds["totals"]["realms"], "realms, running at once",
         "Where it gets made"),
    ]

    parts = "".join(
        f'''<article class="part" style="--hue:{book['elements'][p['element']]['hue']}">
      <div class="eyebrow">Part {p['roman']} · {p['share']}%</div>
      <h3>{p['title']}</h3>
      <p>{len(p['chapters'])} chapters · {p['words']:,} words</p>
    </article>''' for p in book["parts"])

    stage_html = "".join(
        f'''<li><span class="eyebrow">{label}</span>
      <strong>{n}</strong><span class="unit">{unit}</span><p>{blurb}</p></li>'''
        for label, n, unit, blurb in stages)

    STONES = [
        ("Matter", "Gwendolyn", "the Lady Wielder of Matter", "#d9a441", True),
        ("Voids", "Venetia", "her Prison; the Morningstar holds it", "#7c5cff", False),
        ("Energy", "Naomi / Reverence", "contested; the Prison unnamed", "#3fd0d4", False),
        ("Dominion", "Conqueror", "commands against nature", "#e0574c", False),
        ("Water", "unnamed", "the dark host led a flood through it", "#4a8fe0", False),
        ("Light", "\u2014", "named once, nothing attached", "#f2f0e6", False),
        ("Phases", "Drowning", "the essence of reshaping truth", "#b98cc9", False),
    ]
    stones = "".join(
        f'''<li class="stone{" lit" if lit else ""}" style="--hue:{hue}">
      <span class="sname">{name}</span>
      <span class="swho">{who}</span>
      <span class="snote">{note}</span></li>'''
        for name, who, note, hue, lit in STONES)

    realms = "".join(
        f'''<li class="realm" style="--hue:{r["hue"]}">
      <strong>{r["name"]}</strong><span>{r["gloss"]}</span></li>'''
        for r in worlds["realms"])

    secrets = "".join(
        f'''<li><div class="srow"><strong>{s['name']}</strong><span
      class="tag">{s['status']}</span></div><p>{s['why']}</p></li>'''
        for s in worlds["secrets"])

    html = f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{book['title']} — {book['series']}</title>
<meta name="description" content="{book['logline']}">
<meta name="color-scheme" content="dark light">
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
:root{{--bg:#0a0f18;--fg:#e8edf5;--mut:#94a3b8;--line:#1e293b;--card:#111827}}
@media(prefers-color-scheme:light){{:root{{--bg:#f8fafc;--fg:#0f172a;--mut:#475569;--line:#e2e8f0;--card:#fff}}}}
html{{-webkit-text-size-adjust:100%}}
body{{background:var(--bg);color:var(--fg);font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
 -webkit-font-smoothing:antialiased;overflow-x:hidden}}
.wrap{{max-width:64rem;margin:0 auto;padding:0 1.25rem}}
.hero{{position:relative;overflow:hidden;border-bottom:1px solid var(--line)}}
.hero img{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:58% 60%}}
.hero .veil{{position:absolute;inset:0;background:
 radial-gradient(ellipse 75% 85% at 18% 45%,rgba(10,15,24,.9) 0%,rgba(10,15,24,.6) 45%,transparent 78%),
 linear-gradient(180deg,rgba(10,15,24,.55) 0%,transparent 35%,rgba(10,15,24,.6) 78%,var(--bg) 100%)}}
.hero .inner{{position:relative;padding:5rem 0 4rem}}
.hero{{color:#e8edf5}}
.hero h1{{color:#e8edf5}}
.hero .eyebrow,.hero .award .eyebrow{{color:#a8b8ca}}
.hero .lede{{color:#c8d3e0}}
.eyebrow{{font-size:.7rem;letter-spacing:.3em;text-transform:uppercase;color:var(--mut)}}
h1{{font-size:clamp(2.4rem,9vw,4.5rem);line-height:1.02;letter-spacing:-.02em;margin:.75rem 0 0;font-weight:650}}
.lede{{margin-top:1.25rem;max-width:38rem;font-size:clamp(1rem,3.6vw,1.2rem);color:var(--mut)}}
.award{{margin-top:2.5rem;display:flex;align-items:center;gap:1rem}}
.award .ring{{width:3.2rem;height:3.2rem;border:1px solid #d4a843;border-radius:50%;display:grid;place-items:center;
 color:#d4a843;font-size:.55rem;font-weight:700;letter-spacing:.1em}}
section{{padding:3.5rem 0;border-bottom:1px solid var(--line)}}
h2{{font-size:clamp(1.5rem,5vw,2rem);letter-spacing:-.01em;font-weight:640}}
section>.wrap>p{{margin-top:.75rem;color:var(--mut);max-width:44rem}}
ul,ol{{list-style:none}}
.flow{{display:grid;gap:.75rem;margin-top:2rem;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr))}}
.flow li{{border:1px solid var(--line);border-radius:.6rem;background:var(--card);padding:1.1rem}}
.flow strong{{display:block;font-size:1.6rem;margin-top:.5rem;font-variant-numeric:tabular-nums}}
.flow .unit{{font-size:.75rem;color:var(--mut)}}
.flow p{{margin-top:.7rem;font-size:.85rem;color:var(--mut)}}
.parts{{display:grid;gap:.75rem;margin-top:2rem;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr))}}
.part{{border:1px solid var(--line);border-left:3px solid var(--hue);border-radius:.6rem;background:var(--card);padding:1.1rem}}
.part h3{{color:var(--hue);font-size:1.15rem;margin:.35rem 0;font-weight:620}}
.part p{{font-size:.82rem;color:var(--mut)}}
.secrets li{{border:1px solid var(--line);border-radius:.6rem;background:var(--card);padding:1.1rem;margin-top:.75rem}}
.srow{{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:space-between;align-items:baseline}}
.tag{{font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;color:var(--mut)}}
.secrets p{{margin-top:.5rem;font-size:.88rem;color:var(--mut)}}
.stones{{display:grid;gap:.6rem;margin-top:2rem;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr))}}
.stone{{border:1px solid var(--line);border-left:3px solid var(--hue);border-radius:.6rem;
 background:var(--card);padding:.9rem 1rem;opacity:.62}}
.stone.lit{{opacity:1;box-shadow:0 0 0 1px var(--hue) inset}}
.sname{{display:block;color:var(--hue);font-weight:620}}
.swho{{display:block;margin-top:.15rem;font-size:.9rem}}
.snote{{display:block;margin-top:.3rem;font-size:.78rem;color:var(--mut)}}
.realms{{display:grid;gap:.6rem;margin-top:2rem;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr))}}
.realm{{border:1px solid var(--line);border-top:3px solid var(--hue);border-radius:.6rem;
 background:var(--card);padding:.9rem 1rem}}
.realm strong{{color:var(--hue)}}
.realm span{{display:block;margin-top:.3rem;font-size:.82rem;color:var(--mut)}}
footer{{padding:3rem 0;color:var(--mut);font-size:.82rem}}
code{{background:rgba(148,163,184,.15);padding:.1rem .35rem;border-radius:.25rem;font-size:.85em}}
</style></head><body>

<header class="hero">
  <img src="{hero}" alt="Cephas Island at sunrise">
  <div class="veil"></div>
  <div class="inner"><div class="wrap">
    <p class="eyebrow">{book['series']} · Book I</p>
    <h1>{book['title']},<br>broken into light.</h1>
    <p class="lede">One manuscript. {t['parts']} Parts. {t['chapters']} chapters.
      {t['scenes']} scenes. Broken into a working codex — the world, the Snowflake design,
      and the shot-level fractal underneath it.</p>
    <!-- Was "CIPA EVVY Book Award". Nothing substantiates that claim; the Red Ribbon
         is the one that is documented. See shared/publishing/rights.json before
         restoring anything here — this page is public marketing copy. -->
    <div class="award"><div class="ring">4&#9733;</div>
      <div class="eyebrow">Red Ribbon Winner<br>
      <span style="letter-spacing:.15em;opacity:.75">The Wishing Shelf Book Awards</span></div></div>
  </div></div>
</header>

<section><div class="wrap">
  <h2>How the work moves</h2>
  <p>Each stage is derived from the one before it. Nothing downstream is hand-written, which
     is why these are counts rather than claims.</p>
  <ol class="flow">{stage_html}</ol>
</div></section>

<section><div class="wrap">
  <h2>The four Parts</h2>
  <p>Four movements, and a fifth thing running underneath all of them: the celestial tier,
     watching, forbidden to intervene.</p>
  <div class="parts">{parts}</div>
</div></section>

<section><div class="wrap">
  <h2>The seven Creation Stones</h2>
  <p>Torin shaped the world with these seven, each in its destined order, a thousand years at
     a time. A Stone is not carried — it is housed in a person, and that person is called its
     <strong>Prison</strong>. Only Matter is in play in Book&nbsp;I.</p>
  <ul class="stones">{stones}</ul>
</div></section>

<section><div class="wrap">
  <h2>Five realms, running at once</h2>
  <p>The island is not the only world the book runs in. Every crossing between them is drawn
     from a line of the prose.</p>
  <ul class="realms">{realms}</ul>
</div></section>

<section><div class="wrap">
  <h2>Left unresolved</h2>
  <p>Canon things standing off the critical path. The book names each one and explains none
     of them — which is a decision, not an oversight.</p>
  <ul class="secrets">{secrets}</ul>
</div></section>

<footer><div class="wrap">
  <p>Generated from the repository by <code>tools/build-landing.py</code>. Self-contained —
  no network required. This page is a view and has no authority; see
  <code>shared/CANON-AUTHORITY.md</code>.</p>
</div></footer>
</body></html>"""

    if artifact:
        # Strip the standalone skeleton; keep <title>, <style> and the content.
        body = html.split("<body>", 1)[1].rsplit("</body>", 1)[0]
        style = html.split("<style>", 1)[1].split("</style>", 1)[0]
        title = f"{book['title']} \u2014 {book['series']}"
        # Bare :root is light; dark is redefined token-only, guarded both ways.
        style = style.replace(
            "@media(prefers-color-scheme:light){:root{--bg:#f8fafc;--fg:#0f172a;"
            "--mut:#475569;--line:#e2e8f0;--card:#fff}}",
            "")
        style = style.replace(
            ":root{--bg:#0a0f18;--fg:#e8edf5;--mut:#94a3b8;--line:#1e293b;--card:#111827}",
            ":root{--bg:#f8fafc;--fg:#0f172a;--mut:#475569;--line:#e2e8f0;--card:#fff}\n"
            "@media(prefers-color-scheme:dark){:root:not([data-theme=\"light\"]){"
            "--bg:#0a0f18;--fg:#e8edf5;--mut:#94a3b8;--line:#1e293b;--card:#111827}}\n"
            ":root[data-theme=\"dark\"]{--bg:#0a0f18;--fg:#e8edf5;--mut:#94a3b8;"
            "--line:#1e293b;--card:#111827}")
        html = f"<title>{title}</title>\n<style>{style}</style>\n{body}"

    dest = ROOT / out_path
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(html, encoding="utf-8")
    print(f"{dest.relative_to(ROOT)} — {dest.stat().st_size/1024:.0f} KB, self-contained")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--artifact"]
    main(args[0] if args else "dist/LoL-Landing.html", artifact="--artifact" in sys.argv)
