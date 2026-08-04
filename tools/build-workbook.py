#!/usr/bin/env python3
"""Export the whole codex as one master reference workbook.

For working outside the repo — on a phone, in a meeting, with a collaborator who
does not want a git clone. Every sheet is generated, so the workbook is a view
and never a source. Edits made in Excel are lost on the next run, by design:
authority lives in the files, per shared/CANON-AUTHORITY.md.

    python3 tools/build-workbook.py            # -> dist/LoL-Master-Reference.xlsx
"""
from __future__ import annotations
import json, sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "app" / "src" / "data"
BOOK = ROOT / "books" / "book-01-stone-of-matter"

HEAD_FILL = PatternFill("solid", fgColor="1B2430")
HEAD_FONT = Font(bold=True, color="FFFFFF", size=11)


def load(p: Path):
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def sheet(wb, title, headers, rows, widths=None, first=False):
    ws = wb.active if first else wb.create_sheet()
    ws.title = title[:31]
    ws.append(headers)
    for c in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=c)
        cell.fill, cell.font = HEAD_FILL, HEAD_FONT
        cell.alignment = Alignment(vertical="center")
    for r in rows:
        ws.append(r)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{ws.max_row}"
    for i, w in enumerate(widths or [], start=1):
        ws.column_dimensions[get_column_letter(i)].width = w
    return ws


def main(out_path: str = "dist/LoL-Master-Reference.xlsx") -> None:
    book = load(DATA / "book.json")
    atlas = load(DATA / "atlas.json")
    screen = load(DATA / "screenplay.json")
    memory = load(DATA / "memory.json")
    dist = load(DATA / "distillation.json")
    ents = load(BOOK / "metadata" / "entity-index.json")

    wb = Workbook()

    # Chapters — the spine.
    rows = []
    for part in book["parts"]:
        for c in part["chapters"]:
            rows.append([part["roman"], part["title"], part["element"], c["num"], c["kind"],
                         c["name"], c["subtitle"], c["words"], c["scenes"], c["file"]])
    sheet(wb, "Chapters", ["Part", "Part title", "Element", "#", "Kind", "Chapter",
                           "Subtitle", "Words", "Scenes", "File"],
          rows, [6, 20, 10, 5, 11, 16, 34, 9, 8, 52], first=True)

    # Characters, with counts straight from the index.
    if ents:
        rows = [[r["name"], r["n"], r.get("chapters", ""), r.get("first", "")]
                for r in ents.get("top", [])]
        sheet(wb, "Characters", ["Name", "Mentions", "Chapters", "First appears"],
              rows, [26, 11, 11, 40])

    # Places.
    if atlas:
        rows = [[p["name"], p["region"], p["kind"], p["mentions"], p["chapters"],
                 (p["first_seen"] or {}).get("name", ""), p["blurb"]]
                for p in atlas["places"]]
        sheet(wb, "Places", ["Place", "Region", "Kind", "Mentions", "Chapters",
                             "First seen", "What it is"], rows, [20, 13, 12, 10, 10, 16, 70])

    # Screenplay scenes.
    if screen:
        rows = []
        for e in screen["episodes"]:
            for i, s in enumerate(e["scenes"], 1):
                rows.append([e["n"], e["title"] or "(untitled)", e["covers"], i, s["slug"],
                             s.get("location", ""), s["action_lines"], s["dialogue_lines"],
                             ", ".join(s["characters"])])
        sheet(wb, "Screenplay scenes", ["Ep", "Episode", "Covers", "#", "Slug line",
                                        "Location", "Action", "Dialogue", "Speaking"],
              rows, [5, 30, 20, 5, 34, 20, 8, 9, 40])

    # The proposed conform — the join between mediums.
    if memory:
        N, S = memory["novel_scenes"], memory["screenplay_scenes"]
        rows = []
        for p in memory["conform"]:
            s = S[p["screen"]]
            n = N[p["novel"]] if p["novel"] is not None else None
            rows.append([s["episode"], s["scene_in_episode"], s["slug"],
                         n["chapter"] if n else "— none —",
                         n["scene_in_chapter"] if n else "",
                         n["part"] if n else "", p["score"], p["confidence"], p["status"]])
        sheet(wb, "Conform (PROPOSED)", ["Ep", "Sc", "Slug line", "Novel chapter", "Sc",
                                         "Part", "Score", "Confidence", "Status"],
              rows, [5, 5, 34, 16, 5, 6, 8, 12, 11])

    # Ladder status.
    if dist:
        rows = []
        for l in dist["ladders"]:
            for s in l["steps"]:
                rows.append([l["label"], s["n"], s.get("title", ""), s["status"],
                             s["bucket"], s.get("next") or ""])
        sheet(wb, "Distillation", ["Ladder", "#", "Step", "Status", "Bucket",
                                   "Next iteration"], rows, [22, 5, 34, 34, 11, 90])

    # Where authority lives, so the workbook cannot be mistaken for a source.
    sheet(wb, "READ ME", ["Field", "Value"], [
        ["What this is", "A generated view of the Legend of Litiguh codex."],
        ["Authority", "This workbook has NONE. See shared/CANON-AUTHORITY.md."],
        ["Editing", "Edits here are lost on the next run. Change the source files."],
        ["Regenerate", "python3 tools/build-workbook.py"],
        ["Conform sheet", "Every row is PROPOSED. Nothing is canon until a human confirms."],
        ["Novel", f"{book['title']} — {book['totals']['body_words']:,} words, "
                  f"{book['totals']['chapters']} chapters, {book['totals']['scenes']} scenes"],
    ], [22, 96])

    out = ROOT / out_path
    out.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out)
    print(f"{len(wb.sheetnames)} sheets -> {out.relative_to(ROOT)}")
    for name in wb.sheetnames:
        print(f"  {wb[name].max_row - 1:>4} rows  {name}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "dist/LoL-Master-Reference.xlsx")
