#!/usr/bin/env python3
"""Mine proper nouns from the extracted manuscript: frequency, first appearance,
and per-chapter distribution."""
import glob, re, json, os, sys
from collections import Counter, defaultdict

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out_ms'

STOP = set("""The A An And But Or So Yet For Nor If Then Than That This These Those There Here
He She It They We You I His Her Its Their Our Your My Him Them Us Me Himself Herself Itself
What When Where Why How Who Whom Whose Which While Because Although Though Since Until After
Before During Within Without Through Across Around Between Among Against Toward Towards Upon
Onto Into Over Under Above Below Beyond Behind Beside Beneath Along Amid Despite Except
No Not Never Always Now Then Once Again Still Even Just Only Also Too Very Much Many Most
More Less Least Few Several Some Any All Both Each Every Other Another Same Such Own
Yes Oh Ah Well Okay Come Go Let Do Did Does Done Have Has Had Will Would Can Could Shall
Should May Might Must Am Is Are Was Were Be Been Being Get Got Make Made Take Took See Saw
Say Said Know Knew Think Thought Look Looked Feel Felt Want Wanted Need Needed Tell Told
Good Bad Great Small Large Long Short High Low New Old Young First Second Third Last Next
One Two Three Four Five Six Seven Eight Nine Ten Hundred Thousand Million
Mr Mrs Ms Dr Sir Madam Lord Lady King Queen Prince Princess Master Mister
Perhaps Maybe Instead Rather However Therefore Thus Hence Meanwhile Suddenly Finally
Everything Nothing Something Anything Everyone Nobody Someone Anyone Everybody
Please Thank Thanks Sorry Hello Goodbye Yeah Nope Hey Wow Huh
Chapter Prologue Epilogue Part End Interlude Prelude Contents
Day Night Morning Evening Afternoon Today Tomorrow Yesterday Time Year Years
Stop Wait Run Move Keep Give Put Set Turn Bring Leave Hold Hear Heard Watch Watched""".split())

files = sorted(glob.glob(os.path.join(OUT, '**', '*.md'), recursive=True))
files = [f for f in files if not os.path.basename(f).startswith('_')]

counts = Counter()
first_seen = {}
per_chapter = defaultdict(set)
bigrams = Counter()

# Capitalised token, allowing internal apostrophes/hyphens
TOK = re.compile(r"\b[A-Z][a-z]+(?:['’-][A-Za-z]+)*\b")

order = []
for f in files:
    label = os.path.basename(f).replace('.md', '')
    order.append(label)
    text = open(f).read()
    text = re.sub(r'^#.*$', '', text, flags=re.M)          # drop headings
    text = re.sub(r'[*]+', '', text)                        # drop emphasis marks
    # sentence-initial words are ambiguous; blank the first word after . ? ! " openers
    masked = re.sub(r'(^|[.!?“”"]\s+)([A-Z][a-z]+)', r'\1 ', text)
    for m in TOK.finditer(masked):
        w = m.group(0)
        if w in STOP or len(w) < 3:
            continue
        counts[w] += 1
        per_chapter[w].add(label)
        if w not in first_seen:
            first_seen[w] = label
    # two-word proper phrases (unmasked, so we catch "Cloud Mountain" etc.)
    for m in re.finditer(r"\b([A-Z][a-z]+)\s+([A-Z][a-z]+)\b", text):
        a, b = m.group(1), m.group(2)
        if a in STOP or b in STOP:
            continue
        bigrams[f"{a} {b}"] += 1

res = dict(
    order=order,
    top=[dict(name=w, n=n, first=first_seen[w], chapters=len(per_chapter[w]))
         for w, n in counts.most_common(220)],
    phrases=[dict(name=p, n=n) for p, n in bigrams.most_common(90) if n >= 4],
)
json.dump(res, open('entities.json', 'w'), indent=2)

print("=== TOP SINGLE-WORD PROPER NOUNS (name, count, chapters, first) ===")
for e in res['top'][:110]:
    print(f"{e['name']:<18}{e['n']:>5}  ch={e['chapters']:<3} first={e['first'][:42]}")
print()
print("=== TOP PROPER PHRASES ===")
for e in res['phrases'][:60]:
    print(f"{e['name']:<32}{e['n']:>4}")
