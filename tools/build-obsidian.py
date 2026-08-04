#!/usr/bin/env python3
"""Generate an Obsidian vault from the codex.

Obsidian is the right third tool for this project and n8n is not: it is local
markdown with backlinks and a graph view, which is exactly the shape the codex
already has. The only thing missing is the links — the codex cites with relative
paths, and Obsidian wants [[wikilinks]]. So the vault is generated, with the
links inferred from what each document actually mentions.

The vault is a VIEW. Editing a note there does not change the codex; the next run
overwrites it. Authority lives where CANON-AUTHORITY.md says it lives.

    python3 tools/build-obsidian.py            # -> dist/obsidian-vault/
"""
from __future__ import annotations
import json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "app" / "src" / "data"
BOOK = ROOT / "books" / "book-01-stone-of-matter"


def slug(s: str) -> str:
    return re.sub(r"[^\w -]", "", s).strip()


def main(out_dir: str = "dist/obsidian-vault") -> None:
    out = ROOT / out_dir
    if out.exists():
        shutil.rmtree(out)
    for d in ("Chapters", "Characters", "Places", "Codex", "Design", "Screenplay"):
        (out / d).mkdir(parents=True, exist_ok=True)

    book = json.loads((DATA / "book.json").read_text())
    atlas = json.loads((DATA / "atlas.json").read_text())
    ents = json.loads((BOOK / "metadata" / "entity-index.json").read_text())
    screen = json.loads((DATA / "screenplay.json").read_text())

    # Names worth linking: the cast and the places. Longest first so "Ammon
    # Arcanum" wins over "Ammon".
    linkable = {}
    for r in ents.get("top", [])[:40]:
        linkable[r["name"]] = f"Characters/{slug(r['name'])}"
    for p in atlas["places"]:
        linkable[p["name"]] = f"Places/{slug(p['name'])}"
    order = sorted(linkable, key=len, reverse=True)

    def wikify(text: str, skip: str = "") -> str:
        """Link the first mention of each known name, once per note."""
        done = set()
        for name in order:
            if name == skip or name in done:
                continue
            pat = re.compile(rf"(?<!\[)\b{re.escape(name)}\b(?!\])")
            m = pat.search(text)
            if m:
                target = linkable[name]
                label = target.split("/")[-1]
                link = f"[[{label}]]" if label == name else f"[[{label}|{name}]]"
                text = text[:m.start()] + link + text[m.end():]
                done.add(name)
        return text

    # One canonical note name per chapter, keyed by every casing it appears in.
    chapter_note = {}
    for part in book["parts"]:
        for c in part["chapters"]:
            canon = slug(c["name"])
            chapter_note[c["name"].lower()] = canon

    def chapter_link(name: str) -> str:
        return chapter_note.get(name.strip().lower(), slug(name))

    n = 0

    # Chapters, linked in sequence so the graph shows the spine.
    chapters = [(p, c) for p in book["parts"] for c in p["chapters"]]
    for i, (part, c) in enumerate(chapters):
        prev_c = chapters[i - 1][1]["name"] if i else None
        next_c = chapters[i + 1][1]["name"] if i + 1 < len(chapters) else None
        body = [
            "---",
            f"part: {part['roman']}",
            f"element: {part['element']}",
            f"words: {c['words']}",
            f"scenes: {c['scenes']}",
            f"kind: {c['kind']}",
            "tags: [chapter]",
            "---",
            f"# {c['name']}" + (f" — *{c['subtitle']}*" if c["subtitle"] else ""),
            "",
            f"Part {part['roman']}, **{part['title']}** · {c['words']:,} words · "
            f"{c['scenes']} scene{'s' if c['scenes'] != 1 else ''}",
            "",
        ]
        if c["epigraph"]:
            body += [f"> {c['epigraph']}", ""]
        nav = []
        if prev_c:
            nav.append(f"← [[{slug(prev_c)}]]")
        if next_c:
            nav.append(f"[[{slug(next_c)}]] →")
        if nav:
            body += [" · ".join(nav), ""]
        body += [f"Source: `{c['file']}`"]
        (out / "Chapters" / f"{slug(c['name'])}.md").write_text("\n".join(body), encoding="utf-8")
        n += 1

    # Characters.
    for r in ents.get("top", [])[:40]:
        body = ["---", f"mentions: {r['n']}", f"chapters: {r.get('chapters', '')}",
                "tags: [character]", "---",
                f"# {r['name']}", "",
                f"**{r['n']} mentions** across {r.get('chapters', '?')} chapters."]
        if r.get("first"):
            body += ["", f"First appears in `{r['first']}`."]
        body += ["", "> [!info] Authority",
                 "> Permanent facts belong in `shared/world-codex/characters/`.",
                 "> Per-book wants belong in Snowflake step 3. See [[CANON-AUTHORITY]]."]
        (out / "Characters" / f"{slug(r['name'])}.md").write_text("\n".join(body), encoding="utf-8")
        n += 1

    # Places, carrying their quoted prose.
    for p in atlas["places"]:
        body = ["---", f"mentions: {p['mentions']}", f"chapters: {p['chapters']}",
                f"region: {p['region']}", "tags: [place]", "---",
                f"# {p['name']}", "", wikify(p["blurb"], skip=p["name"]), ""]
        if p["first_seen"]:
            body += [f"First seen in [[{chapter_link(p['first_seen']['name'])}]].", ""]
        if p["passages"]:
            body += ["## In the prose", ""]
            for q in p["passages"]:
                body += [f"> {q['text']}", f"> — [[{chapter_link(q['chapter'])}]]", ""]
        (out / "Places" / f"{slug(p['name'])}.md").write_text("\n".join(body), encoding="utf-8")
        n += 1

    # Episodes.
    for e in screen["episodes"]:
        title = e["title"] or f"Episode {e['n']}"
        body = ["---", f"episode: {e['n']}", f"scenes: {e['scene_count']}",
                f"dialogue_share: {e['dialogue_share']}", "tags: [episode]", "---",
                f"# Ep {e['n']} — {title}", "",
                f"Covers **{e['covers']}** · {e['scene_count']} scenes · "
                f"{e['dialogue_share']}% dialogue", "", "## Scenes", ""]
        for i, s in enumerate(e["scenes"], 1):
            body.append(f"{i}. `{s['slug']}`")
        (out / "Screenplay" / f"Ep {e['n']}.md").write_text("\n".join(body), encoding="utf-8")
        n += 1

    # The codex and design docs, copied with links inferred.
    for src, dest in (("shared/world-codex", "Codex"),
                      ("books/book-01-stone-of-matter/story-design", "Design")):
        for p in sorted((ROOT / src).rglob("*.md")):
            text = wikify(p.read_text(encoding="utf-8", errors="replace"))
            (out / dest / f"{slug(p.stem)}.md").write_text(text, encoding="utf-8")
            n += 1

    shutil.copy(ROOT / "shared" / "CANON-AUTHORITY.md", out / "CANON-AUTHORITY.md")
    (out / "Home.md").write_text("\n".join([
        "# Legend of Litiguh", "",
        f"**{book['title']}** — {book['totals']['body_words']:,} words · "
        f"{book['totals']['chapters']} chapters · {book['totals']['scenes']} scenes", "",
        "A generated vault. Open the graph view to see the world as a graph.", "",
        "- [[CANON-AUTHORITY]] — which file wins when two disagree",
        "- `Chapters/` — the spine, linked in sequence",
        "- `Characters/`, `Places/` — counted from the manuscript",
        "- `Screenplay/` — the 8-episode adaptation",
        "- `Codex/`, `Design/` — the world and the Snowflake", "",
        "> [!warning] This vault is a view",
        "> Editing a note here does not change the codex, and the next run overwrites it.",
    ]), encoding="utf-8")
    n += 2

    print(f"{n} notes -> {out.relative_to(ROOT)}")
    for d in sorted(x for x in out.iterdir() if x.is_dir()):
        print(f"  {len(list(d.glob('*.md'))):>3}  {d.name}/")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "dist/obsidian-vault")
