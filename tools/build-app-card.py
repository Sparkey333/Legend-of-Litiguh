#!/usr/bin/env python3
"""Build the project's app card — one page that answers "where does this thing stand".

The card has two halves and they are kept strictly apart.

  POLICY   app-card/<slug>.json — human decisions. Which gates are cleared, which
           credentials exist, what is still owed and who can unblock it. Hand-maintained.
  DERIVED  read out of the repo at build time. Counts, ladder tallies, guard results,
           git state. Never written into the policy file, because a number that is
           stored twice is a number that will disagree with itself.

That split is the same rule the rest of this repo runs on, applied to the build itself.

    python3 tools/build-app-card.py                       # default slug, redacted
    python3 tools/build-app-card.py legend-of-litiguh
    python3 tools/build-app-card.py --out /tmp --reveal    # merge app-card/local.json

CREDENTIALS ARE NEVER STORED IN THE TRACKED CARD. The policy file records that a secret
exists and where to go get it, not what it is. `check_policy_is_clean` refuses to build if
a value that looks like a credential has been pasted in, because the tempting thing to do
with a field called "team_id" is put the team ID in it. Real values belong in
app-card/local.json, which is gitignored and merged only under --reveal, into a copy that
is written outside the repo.
"""
from __future__ import annotations

import html
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CARDS = ROOT / "app-card"

# ---------------------------------------------------------------- the secret guard

# Shapes that mean somebody pasted a real value where a status belongs. Deliberately
# broad: a false positive costs one rename, a false negative commits a credential.
CREDENTIAL_SHAPES = [
    (re.compile(r"[A-Za-z0-9+/]{120,}={0,2}"), "a base64 blob — that is a certificate"),
    (re.compile(r"\b[a-z]{4}-[a-z]{4}-[a-z]{4}-[a-z]{4}\b"), "an app-specific password"),
    (re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b"), "an email address"),
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY"), "a private key"),
]
# Fields that describe a credential rather than holding one. Their prose legitimately
# names the thing, so only the value-bearing keys are scanned.
VALUE_KEYS = {"value", "secret", "password", "token", "certificate", "id_value"}


def check_policy_is_clean(policy: dict, path: Path) -> None:
    """Refuse to build a card out of a file that has a credential in it."""
    problems: list[str] = []

    def walk(node, trail: str) -> None:
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, f"{trail}.{k}" if trail else k)
        elif isinstance(node, list):
            for i, v in enumerate(node):
                walk(v, f"{trail}[{i}]")
        elif isinstance(node, str):
            leaf = trail.rsplit(".", 1)[-1]
            # Prose fields are allowed to mention shapes; value fields are not.
            explanatory = leaf in {"note", "detail", "get_it_at", "shape", "lives_in"}
            for rx, what in CREDENTIAL_SHAPES:
                if rx.search(node) and not explanatory:
                    problems.append(f"  {trail} looks like {what}")
            if leaf in VALUE_KEYS:
                problems.append(f"  {trail} is a value-bearing key and must not exist here")

    walk(policy, "")
    if problems:
        rel = path.relative_to(ROOT)
        sys.exit(
            f"REFUSING TO BUILD — {rel} appears to contain a credential:\n"
            + "\n".join(problems)
            + f"\n\nThe tracked card records presence, not values. Move the real value to\n"
            f"app-card/local.json (gitignored) and rebuild with --reveal."
        )


# ---------------------------------------------------------------- derived facts


def load(rel: str):
    p = ROOT / rel
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def run_guard(script: str) -> dict:
    """Guards are part of the card's truth: a card that claims green while check-canon
    fails is exactly the drift this repo exists to prevent."""
    try:
        r = subprocess.run(
            [sys.executable, str(ROOT / "tools" / script)],
            capture_output=True, text=True, cwd=ROOT, timeout=180,
        )
    except Exception as e:  # a guard that cannot run is not a guard that passed
        return {"name": script, "ok": False, "summary": f"could not run: {e}"}
    lines = [ln.strip() for ln in (r.stdout or r.stderr).splitlines() if ln.strip()]
    if r.returncode == 0:
        summary = lines[0] if lines else "passed"
    else:
        # On failure the useful line is the section heading that names the count —
        # "DEAD REFERENCES (7)" — not the file tally the run opens with.
        heads = [ln for ln in lines if re.match(r"^[A-Z][A-Z ]+\(\d+\)$", ln)]
        summary = heads[0] if heads else (lines[-1] if lines else "failed")
    return {"name": script, "ok": r.returncode == 0, "summary": summary}


STONE_HEAD = re.compile(r"^### Stone of (\w+) — (\d+) mention", re.M)
STONE_BEARER = re.compile(r"\*\*(Wielder|Prison):\*\*\s*\*\*([^*]+?)\*\*")


def read_stones() -> list[dict]:
    """The seven-pip rail on the card face. Parsed from the codex rather than listed
    here, so a stone that gains a wielder lights up without anyone editing this file."""
    p = ROOT / "shared/world-codex/cosmology/creation-stones-and-wielders.md"
    if not p.exists():
        return []
    text = p.read_text(encoding="utf-8")
    heads = list(STONE_HEAD.finditer(text))
    out = []
    for i, m in enumerate(heads):
        end = heads[i + 1].start() if i + 1 < len(heads) else len(text)
        body = text[m.end():end]
        bearer = STONE_BEARER.search(body)
        out.append({
            "name": m.group(1),
            "mentions": int(m.group(2)),
            "role": bearer.group(1) if bearer else None,
            "bearer": bearer.group(2).rstrip(".") if bearer else None,
        })
    return out


def git(*args: str) -> str:
    try:
        return subprocess.run(["git", *args], capture_output=True, text=True,
                              cwd=ROOT, timeout=30).stdout.strip()
    except Exception:
        return ""


def derive() -> dict:
    book = load("app/src/data/book.json") or {}
    screen = load("app/src/data/screenplay.json") or {}
    memory = load("app/src/data/memory.json") or {}
    distil = load("app/src/data/distillation.json") or {}

    routes = sorted(p.stem for p in (ROOT / "app/src/routes").glob("*.tsx")
                    if not p.stem.startswith("__"))
    dist = []
    if (ROOT / "dist").exists():
        for p in sorted((ROOT / "dist").iterdir()):
            if p.is_file():
                dist.append({"name": p.name, "kb": round(p.stat().st_size / 1024)})

    return {
        "built_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "novel": book.get("totals", {}),
        "screenplay": screen.get("totals", {}),
        "conform": {k: memory.get("totals", {}).get(k)
                    for k in ("strong", "weak", "unmatched")},
        "ladders": [{"id": L["id"], "label": L["label"], "tally": L["tally"]}
                    for L in distil.get("ladders", [])],
        "stones": read_stones(),
        "counts": {
            "routes": len(routes),
            "tools": len(list((ROOT / "tools").glob("*.py")))
                     + len(list((ROOT / "tools").glob("*.sh"))),
            "app_data": len(list((ROOT / "app/src/data").glob("*.json"))),
            "codex_docs": len(list((ROOT / "shared").rglob("*.md"))),
        },
        "routes": routes,
        "dist": dist,
        "guards": [run_guard("check-canon.py"), run_guard("check-links.py")],
        "git": {
            "branch": git("rev-parse", "--abbrev-ref", "HEAD"),
            "sha": git("rev-parse", "--short", "HEAD"),
            "commits": git("rev-list", "--count", "HEAD"),
        },
    }


# ---------------------------------------------------------------- the card face

CSS = """
*{box-sizing:border-box;margin:0;padding:0}

/* Page tokens. Bare :root is the complete light palette; dark is redefined
   token-only and guarded both ways, so the un-stamped "system" state works too. */
:root{--pg:#f4f2ee;--tx:#1a1d24;--mut:#5c6472;--rule:#ddd8cf;--panel:#fff}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){
  --pg:#0d1017;--tx:#e6e2d8;--mut:#8793a3;--rule:#232a36;--panel:#141a24}}
:root[data-theme="dark"]{--pg:#0d1017;--tx:#e6e2d8;--mut:#8793a3;--rule:#232a36;--panel:#141a24}

/* The card commits to one visual world on purpose: a foil card is dark or it is
   not a foil card. Every colour on it is literal and self-sufficient. */
:root{--ink:#0b0e14;--deep:#161d2b;--parch:#ece4d3;--gold:#d4a843;--dim:#8793a3;
      --ok:#5fd08a;--wait:#e0a53c;--todo:#59657a}

html{-webkit-text-size-adjust:100%}
body{background:var(--pg);color:var(--tx);font:16px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
     -webkit-font-smoothing:antialiased;overflow-x:hidden;padding:2.5rem 1.25rem 4rem}
.wrap{max-width:60rem;margin:0 auto;display:flex;flex-direction:column;gap:2.5rem}
.serif{font-family:ui-serif,Georgia,"Iowan Old Style","Palatino Linotype",serif}
.num{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums}

/* ---- the 3D stage ---- */
.stage{perspective:1500px;display:flex;justify-content:center;padding:1.5rem 0}

/* The entrance and the pointer tilt live on different elements on purpose. Both want
   `transform`, and an animation beats an inline style, so sharing one element means the
   entrance silently swallows the tilt. The floater rises once; the card tilts forever.
   The rise is one-shot rather than a loop: perpetual motion under a cursor makes the
   card a moving target, and motion that runs longer than five seconds has to be
   pausable to be accessible. The only ongoing motion here is motion you are causing. */
.floater{width:min(380px,88vw);transform-style:preserve-3d}
@media(prefers-reduced-motion:no-preference){
  .floater{animation:rise .9s cubic-bezier(.16,.84,.3,1) both}}
@keyframes rise{from{transform:translateY(30px) scale(.955);opacity:0}
                to{transform:none;opacity:1}}

.card{width:100%;aspect-ratio:5/7;position:relative;transform-style:preserve-3d;
  cursor:pointer;border:0;background:none;padding:0;display:block;
  transform:rotateX(var(--rx,0deg)) rotateY(calc(var(--ry,-5deg) + var(--flip,0deg)));
  transition:transform .55s cubic-bezier(.2,.7,.3,1)}
.card.live{transition:transform .08s linear}
.card.flipped{--flip:180deg;transition:transform .55s cubic-bezier(.2,.7,.3,1)}
.card:focus-visible{outline:2px solid var(--gold);outline-offset:8px;border-radius:20px}

.face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;
  border-radius:18px;overflow:hidden;text-align:left;
  background:linear-gradient(160deg,#1b2436 0%,var(--ink) 46%,#10151f 100%);
  border:1px solid rgba(212,168,67,.34);
  box-shadow:0 30px 60px -22px rgba(0,0,0,.75),0 0 0 1px rgba(255,255,255,.04) inset;
  color:var(--parch);padding:1.15rem 1.2rem;display:flex;flex-direction:column;gap:.7rem}
.face.back{transform:rotateY(180deg)}

/* Specular sweep. Pointer-driven, so it reads as a surface catching light rather
   than as an animation playing at you. */
.foil{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;opacity:.5;
  background:radial-gradient(340px circle at var(--mx,50%) var(--my,0%),
    rgba(212,168,67,.5),rgba(120,180,255,.18) 42%,transparent 66%)}
@media(prefers-reduced-motion:reduce){.foil{opacity:.22;background:
  linear-gradient(160deg,rgba(212,168,67,.28),transparent 60%)}}
.edge{position:absolute;inset:0;pointer-events:none;border-radius:18px;
  box-shadow:0 0 0 1px rgba(212,168,67,.18) inset,0 0 34px rgba(212,168,67,.09) inset}

.eyebrow{font-size:.56rem;letter-spacing:.26em;text-transform:uppercase;color:var(--gold)}
.face h1{font-size:1.62rem;line-height:1.04;letter-spacing:-.01em;font-weight:600;color:#fff}
.face h2{font-size:.82rem;font-weight:500;color:var(--dim)}
.hr{height:1px;background:linear-gradient(90deg,rgba(212,168,67,.5),transparent)}

.pips{display:flex;gap:.34rem;align-items:center}
.pip{width:.62rem;height:.62rem;border-radius:50%;border:1px solid rgba(212,168,67,.55)}
.pip.held{background:var(--gold);box-shadow:0 0 9px rgba(212,168,67,.85)}
.pipnote{font-size:.6rem;color:var(--dim);margin-left:.35rem}

.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:.45rem}
.stat{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.07);
  border-radius:9px;padding:.42rem .5rem}
.stat b{display:block;font-size:1.02rem;color:#fff}
.stat span{font-size:.53rem;letter-spacing:.13em;text-transform:uppercase;color:var(--dim)}

/* Ladder bars. One segment per step, coloured by how done that step says it is —
   so the shape of the remaining work is legible at a glance, not just its count. */
.lads{display:flex;flex-direction:column;gap:.5rem;margin-top:.1rem}
.lrow{display:flex;justify-content:space-between;font-size:.6rem;color:var(--dim);
  letter-spacing:.06em;margin-bottom:.22rem}
.lrow b{color:var(--parch);font-weight:500}
.bar{display:flex;gap:2px;height:.42rem}
.seg{flex:1;border-radius:2px;background:rgba(255,255,255,.09)}
.seg.complete{background:var(--gold)}
.seg.partial{background:rgba(212,168,67,.42)}
.seg.deferred{background:rgba(255,255,255,.17)}

.rail{display:flex;flex-direction:column;gap:.26rem;margin-top:auto}
.gate{display:flex;align-items:center;gap:.45rem;font-size:.68rem;color:var(--parch)}
.dot{width:.46rem;height:.46rem;border-radius:50%;flex:0 0 auto}
.dot.done{background:var(--ok)}.dot.blocked{background:var(--wait)}
.dot.todo{background:var(--todo)}.dot.unverified{background:var(--todo);opacity:.55}
.gate .who{margin-left:auto;font-size:.55rem;letter-spacing:.1em;text-transform:uppercase;color:var(--dim)}
.foot{display:flex;justify-content:space-between;font-size:.55rem;color:var(--dim);
  letter-spacing:.08em}

/* back face */
.face.back h3{font-size:.58rem;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}
.led{display:flex;flex-direction:column;gap:.22rem;font-size:.63rem}
.led div{display:flex;gap:.4rem;align-items:baseline}
.led .st{font-size:.5rem;letter-spacing:.1em;text-transform:uppercase;margin-left:auto;color:var(--dim)}
/* flex:1 makes the outstanding list absorb the slack, so the footer sits on the
   bottom edge instead of leaving a hole under the last item. */
.left{font-size:.63rem;color:var(--dim);display:flex;flex-direction:column;gap:.24rem;flex:1}
.left b{color:var(--parch);font-weight:500}
.left .own{color:var(--wait)}
.hint{text-align:center;font-size:.68rem;color:var(--mut)}

/* ---- the flat record below ---- */
.panel{background:var(--panel);border:1px solid var(--rule);border-radius:12px;padding:1.4rem}
.panel h2{font-size:1.05rem;font-weight:600;letter-spacing:-.01em}
.panel > p{color:var(--mut);font-size:.88rem;margin-top:.3rem;max-width:44rem}
.scroll{overflow-x:auto;margin-top:1rem}
table{border-collapse:collapse;width:100%;font-size:.85rem;min-width:34rem}
th,td{text-align:left;padding:.44rem .6rem;border-bottom:1px solid var(--rule);vertical-align:top}
th{font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);font-weight:600}
td.c{text-align:center;font-size:1rem}
.chip{display:inline-block;font-size:.6rem;letter-spacing:.1em;text-transform:uppercase;
  padding:.1rem .42rem;border-radius:999px;border:1px solid currentColor}
.c-done{color:#1f8a4c}.c-blocked{color:#a2701a}.c-todo{color:var(--mut)}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .c-done{color:#5fd08a}
  :root:not([data-theme="light"]) .c-blocked{color:#e0a53c}}
:root[data-theme="dark"] .c-done{color:#5fd08a}
:root[data-theme="dark"] .c-blocked{color:#e0a53c}
.where{color:var(--mut);font-size:.78rem}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.85em;
  background:color-mix(in srgb,var(--mut) 16%,transparent);padding:.08rem .3rem;border-radius:4px}
a{color:inherit}
footer{color:var(--mut);font-size:.8rem;text-align:center}
"""

JS = """
const card=document.getElementById('card'),stage=document.getElementById('stage');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduce){
  stage.addEventListener('pointermove',e=>{
    const r=card.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
    card.classList.add('live');
    card.style.setProperty('--ry',((x-.5)*22).toFixed(2)+'deg');
    card.style.setProperty('--rx',((.5-y)*16).toFixed(2)+'deg');
    card.style.setProperty('--mx',(x*100).toFixed(1)+'%');
    card.style.setProperty('--my',(y*100).toFixed(1)+'%');
  });
  stage.addEventListener('pointerleave',()=>{
    card.classList.remove('live');
    card.style.removeProperty('--rx');card.style.removeProperty('--ry');
  });
}
const flip=()=>{const f=card.classList.toggle('flipped');
  card.setAttribute('aria-pressed',String(f));};
card.addEventListener('click',flip);
card.addEventListener('keydown',e=>{
  if(e.key===' '||e.key==='Enter'){e.preventDefault();flip();}});
"""

CELL = {"yes": ("●", "supported"), "partial": ("◐", "partial"),
        "no": ("○", "not supported"), "n-a": ("—", "not applicable")}


def e(x) -> str:
    return html.escape(str(x if x is not None else ""))


def render(policy: dict, d: dict, revealed: bool) -> str:
    nv, sp, cf = d["novel"], d["screenplay"], d["conform"]
    gates = policy["shipping"]
    cleared = sum(1 for g in gates if g["state"] == "done")
    stones = d["stones"]
    held = sum(1 for s in stones if s["bearer"])

    pips = "".join(
        f'<span class="pip{" held" if s["bearer"] else ""}" '
        f'title="Stone of {e(s["name"])} — {e(s["bearer"] or "no bearer named")}"></span>'
        for s in stones)

    stats = "".join(
        f'<div class="stat"><b class="num">{e(v)}</b><span>{e(k)}</span></div>'
        for k, v in [
            ("chapters", nv.get("chapters")), ("scenes", nv.get("scenes")),
            ("words", f'{nv.get("body_words", 0):,}'),
            ("episodes", sp.get("episodes")), ("screen sc.", sp.get("scenes")),
            ("conformed", cf.get("strong")),
        ])

    lads = ""
    for L in d["ladders"]:
        t = L["tally"]
        total = sum(t.values()) or 1
        segs = "".join(f'<span class="seg {b}" title="{e(b)}"></span>'
                       for b in ("complete", "partial", "open", "deferred")
                       for _ in range(t.get(b, 0)))
        lads += (f'<div><div class="lrow"><b>{e(L["label"])}</b>'
                 f'<span class="num">{t.get("complete", 0)}/{total} complete</span></div>'
                 f'<div class="bar">{segs}</div></div>')

    rail = "".join(
        f'<div class="gate"><span class="dot {e(g["state"])}"></span>'
        f'<span>{e(g["gate"])}</span>'
        f'<span class="who">{e(g["owner"] if g["state"] != "done" else "")}</span></div>'
        for g in gates)

    ledger = "".join(
        f'<div><span>{e(x["label"])}</span>'
        f'<span class="st">{e(x["state"])}</span></div>'
        for x in policy["identity"]["entries"])

    # The whole point of the back face is that nothing is quietly dropped, so it shows
    # every outstanding item and marks the ones only you can clear.
    left = "".join(
        f'<span>· <b>{e(o["item"])}</b>'
        + (' <span class="own">— yours</span>' if o["owner"] == "you" else "")
        + "</span>" for o in policy["outstanding"])

    guards = " · ".join(
        f'{g["name"].replace("check-", "").replace(".py", "")} '
        f'{"pass" if g["ok"] else "FAIL"}' for g in d["guards"])

    # -- flat record --------------------------------------------------------
    ship_rows = "".join(
        f'<tr><td>{e(g["gate"])}</td>'
        f'<td><span class="chip c-{e(g["state"])}">{e(g["state"])}</span></td>'
        f'<td>{e(g["owner"])}</td><td>{e(g["detail"])}'
        + (f'<br><span class="where"><code>{e(g["where"])}</code></span>'
           if g.get("where") else "")
        + "</td></tr>" for g in gates)

    id_rows = "".join(
        f'<tr><td>{e(x["label"])}</td>'
        f'<td><span class="chip c-{"done" if x["state"] == "held" else "blocked"}">'
        f'{e(x["state"])}</span></td>'
        f'<td>{e(x.get("lives_in", "—"))}</td>'
        f'<td>{e(x.get("get_it_at", ""))}'
        + (f'<br><span class="where">{e(x["note"])}</span>' if x.get("note") else "")
        + "</td></tr>" for x in policy["identity"]["entries"])

    surfaces = policy["parity"]["surfaces"]
    par_head = "".join(f"<th>{e(s)}</th>" for s in surfaces)
    par_rows = "".join(
        f'<tr><td>{e(f["name"])}</td>' + "".join(
            f'<td class="c" title="{CELL.get(c, ("", c))[1]}">{CELL.get(c, ("?", c))[0]}</td>'
            for c in f["cells"]) + "</tr>"
        for f in policy["parity"]["features"])

    out_rows = "".join(
        f'<tr><td>{e(o["item"])}</td><td>{e(o["owner"])}</td>'
        f'<td>{e(o["detail"])}<br><span class="where"><code>{e(o["where"])}</code></span></td></tr>'
        for o in policy["outstanding"])

    guard_rows = "".join(
        f'<tr><td><code>{e(g["name"])}</code></td>'
        f'<td><span class="chip c-{"done" if g["ok"] else "blocked"}">'
        f'{"pass" if g["ok"] else "fail"}</span></td>'
        f'<td>{e(g["summary"])}</td></tr>' for g in d["guards"])

    ladders = "".join(
        f'<tr><td>{e(L["label"])}</td>'
        + "".join(f'<td class="c num">{e(L["tally"].get(k, 0))}</td>'
                  for k in ("complete", "partial", "open", "deferred"))
        + "</tr>" for L in d["ladders"])

    stone_rows = "".join(
        f'<tr><td>Stone of {e(s["name"])}</td><td class="c num">{e(s["mentions"])}</td>'
        f'<td>{e(s["role"] or "—")}</td>'
        f'<td>{e(s["bearer"] or "OPEN — no bearer named in Book 1")}</td></tr>'
        for s in stones)

    privacy = ("This copy was built with <code>--reveal</code> and may contain values "
               "from <code>app-card/local.json</code>. It is written outside the repo "
               "and must not be committed."
               if revealed else
               "Credentials are recorded as present-or-missing and never as values. "
               "This copy is safe to commit and safe to share.")

    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(policy['name'])} — App Card</title>
<style>{CSS}</style></head><body>
<div class="wrap">

<div class="stage" id="stage">
 <div class="floater">
  <button class="card" id="card" aria-pressed="false"
          aria-label="Project card. Activate to flip to the checklist on the back.">
    <div class="face front">
      <div class="foil"></div><div class="edge"></div>
      <div class="eyebrow">{e(policy['kind'])}</div>
      <div>
        <h1 class="serif">{e(policy['name'])}</h1>
        <h2>{e(policy['subtitle'])}</h2>
      </div>
      <div class="pips">{pips}<span class="pipnote">{held}/{len(stones)} stones borne</span></div>
      <div class="hr"></div>
      <div class="stats">{stats}</div>
      <div class="lads">{lads}</div>
      <div class="rail">{rail}</div>
      <div class="hr"></div>
      <div class="foot"><span>{cleared}/{len(gates)} GATES</span>
        <span class="num">{e(d['git']['sha'])}</span>
        <span>{e(guards.upper())}</span></div>
    </div>

    <div class="face back">
      <div class="foil"></div><div class="edge"></div>
      <div class="eyebrow">What is still owed</div>
      <h3>Credentials</h3>
      <div class="led">{ledger}</div>
      <div class="hr"></div>
      <h3>Outstanding</h3>
      <div class="left">{left}</div>
      <div class="hr"></div>
      <div class="foot"><span>{e(d['built_at'])}</span>
        <span class="num">{e(d['git']['commits'])} commits</span></div>
    </div>
  </button>
 </div>
</div>
<p class="hint">Click the card, or focus it and press Enter, to turn it over.</p>

<section class="panel">
  <h2>Shipping ladder</h2>
  <p>Eight gates between a compile and a stranger double-clicking the icon without a warning.
     <strong>{cleared} cleared.</strong> Every gate that is not cleared names who can clear it.</p>
  <div class="scroll"><table><thead><tr>
    <th>Gate</th><th>State</th><th>Owner</th><th>Detail</th></tr></thead>
    <tbody>{ship_rows}</tbody></table></div>
</section>

<section class="panel">
  <h2>Credential ledger</h2>
  <p>{privacy}</p>
  <div class="scroll"><table><thead><tr>
    <th>Credential</th><th>State</th><th>Lives in</th><th>Where to get it</th></tr></thead>
    <tbody>{id_rows}</tbody></table></div>
</section>

<section class="panel">
  <h2>Feature parity</h2>
  <p>● supported &nbsp; ◐ partial &nbsp; ○ not supported. Six surfaces built from one
     source; this is where they diverge and why.</p>
  <div class="scroll"><table><thead><tr>
    <th>Feature</th>{par_head}</tr></thead><tbody>{par_rows}</tbody></table></div>
</section>

<section class="panel">
  <h2>Guards</h2>
  <p>{e(policy.get('guards_note', 'Run before committing. A guard that cannot run is not a guard that passed.'))}</p>
  <div class="scroll"><table><thead><tr>
    <th>Guard</th><th>Verdict</th><th>Says</th></tr></thead>
    <tbody>{guard_rows}</tbody></table></div>
</section>

<section class="panel">
  <h2>Distillation ladders</h2>
  <p>Read out of each step's own <code>**Status:**</code> marker, so the tally cannot
     drift from the documents it counts.</p>
  <div class="scroll"><table><thead><tr>
    <th>Ladder</th><th>Complete</th><th>Partial</th><th>Open</th><th>Deferred</th>
    </tr></thead><tbody>{ladders}</tbody></table></div>
</section>

<section class="panel">
  <h2>The seven Creation Stones</h2>
  <p>Parsed from <code>shared/world-codex/cosmology/creation-stones-and-wielders.md</code>.
     A Stone is not carried — it is housed in a person, and that person is its Prison.</p>
  <div class="scroll"><table><thead><tr>
    <th>Stone</th><th>Mentions</th><th>Role</th><th>Bearer</th></tr></thead>
    <tbody>{stone_rows}</tbody></table></div>
</section>

<section class="panel">
  <h2>Still to grab</h2>
  <p>Ranked. <code>owner: you</code> means it cannot be done from inside the repo.</p>
  <div class="scroll"><table><thead><tr>
    <th>Item</th><th>Owner</th><th>Detail</th></tr></thead>
    <tbody>{out_rows}</tbody></table></div>
</section>

<footer>Generated by <code>tools/build-app-card.py</code> at {e(d['built_at'])} ·
  branch <code>{e(d['git']['branch'])}</code> · {e(d['counts']['routes'])} routes ·
  {e(d['counts']['tools'])} tools · guards: {e(guards)}.<br>
  This card is a view and has no authority; see <code>shared/CANON-AUTHORITY.md</code>.</footer>
</div>
<script>{JS}</script>
</body></html>"""


# ---------------------------------------------------------------- main


def main(argv: list[str]) -> None:
    reveal = "--reveal" in argv
    rest = [a for a in argv if not a.startswith("--")]
    out_dir = ROOT / "dist"
    if "--out" in argv:
        out_dir = Path(argv[argv.index("--out") + 1]).resolve()
        rest = [a for a in rest if a != str(out_dir) and Path(a).resolve() != out_dir]

    # local.json holds credential values, not a project. It is never a slug — offering it
    # as one would invite building a card straight out of the secrets file.
    slug = rest[0] if rest else "legend-of-litiguh"
    if slug == "local":
        sys.exit("`local` is the credential overlay, not a project. Use --reveal instead.")
    path = CARDS / f"{slug}.json"
    if not path.exists():
        available = ", ".join(sorted(p.stem for p in CARDS.glob("*.json")
                                     if p.stem != "local")) or "none yet"
        sys.exit(f"No card at {path.relative_to(ROOT)}. Available: {available}")

    policy = json.loads(path.read_text(encoding="utf-8"))
    check_policy_is_clean(policy, path)

    if reveal:
        local = CARDS / "local.json"
        if local.exists():
            policy = merge(policy, json.loads(local.read_text(encoding="utf-8")))
            print(f"merged {local.relative_to(ROOT)} — this copy must not be committed")
        else:
            print(f"--reveal given but {local.relative_to(ROOT)} does not exist; "
                  "nothing to merge")

    d = derive()
    card = {"policy": policy, "derived": d, "revealed": reveal}

    out_dir.mkdir(parents=True, exist_ok=True)
    stem = "LoL-App-Card" if slug == "legend-of-litiguh" else f"{slug}-card"
    hp, jp = out_dir / f"{stem}.html", out_dir / f"{stem}.json"
    hp.write_text(render(policy, d, reveal), encoding="utf-8")
    if not reveal:  # the composed snapshot is only ever written redacted
        jp.write_text(json.dumps(card, indent=2) + "\n", encoding="utf-8")

    cleared = sum(1 for g in policy["shipping"] if g["state"] == "done")
    print(f"{hp} — {hp.stat().st_size / 1024:.0f} KB, self-contained")
    if not reveal:
        print(f"{jp} — composed snapshot")
    print(f"{cleared}/{len(policy['shipping'])} gates cleared · "
          f"{sum(1 for x in policy['identity']['entries'] if x['state'] == 'held')}"
          f"/{len(policy['identity']['entries'])} credentials held · "
          f"{len(policy['outstanding'])} items outstanding")
    for g in d["guards"]:
        print(f"  {g['name']}: {'pass' if g['ok'] else 'FAIL'} — {g['summary']}")


def merge(base: dict, over: dict) -> dict:
    """Shallow-merge local overrides, and per-entry merge the credential ledger so a
    local file can flip one credential to `held` without restating the other six."""
    out = {**base, **{k: v for k, v in over.items() if k != "identity"}}
    if "identity" in over:
        by_key = {x["key"]: x for x in base["identity"]["entries"]}
        for x in over["identity"].get("entries", []):
            by_key.setdefault(x["key"], {}).update(x)
        out["identity"] = {**base["identity"], "entries": list(by_key.values())}
    return out


if __name__ == "__main__":
    main(sys.argv[1:])
