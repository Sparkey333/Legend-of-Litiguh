// Fractal Distillation — the Snowflake climbed upward.
//
// A finished manuscript is the bottom rung. FD walks back up it: split the text
// into scenes, distil each scene to its mechanics, roll the scenes into chapter
// and act summaries, then compress those into the five-sentence spine and
// finally a single line. What you get at the top is the book's actual skeleton
// — which is very often not the one the author thought they wrote.
//
// Everything here is mechanical and deterministic. Where a judgement call is
// needed (what is this scene's *goal*?) the app extracts evidence and marks the
// field as needing the writer, rather than inventing an answer.

import {
  countWords,
  splitSentences,
  firstSentence,
  truncate,
  filled,
  clamp,
  uid,
  groupBy,
} from '../core/util.js';
import { makeScene, makeCharacter } from '../core/model.js';

/* ------------------------------------------------------------------ */
/* Stage definitions (the upward ladder)                               */
/* ------------------------------------------------------------------ */

export const FD_STAGES = [
  {
    n: 1,
    id: 'ingest',
    title: 'Ingest',
    brief: 'Load the manuscript and cut it at its own seams.',
    detail: 'Chapter headings, scene breaks, or a blank-line rule — whichever the text actually uses.',
  },
  {
    n: 2,
    id: 'scene-mechanics',
    title: 'Scene mechanics',
    brief: 'Per scene: POV, goal, conflict, turn, value charge.',
    detail: 'The rung-8 scene list, recovered. Auto-fills length, cast and opening/closing lines; you supply the turn.',
  },
  {
    n: 3,
    id: 'cast',
    title: 'Cast extraction',
    brief: 'Who is actually in this book, and how much of it.',
    detail: 'Recurring proper nouns become candidate characters, ranked by presence and scene span.',
  },
  {
    n: 4,
    id: 'chapter-rollup',
    title: 'Chapter roll-up',
    brief: 'Scenes fold into chapter summaries.',
    detail: 'The inverse of rung 9 → rung 8.',
  },
  {
    n: 5,
    id: 'four-page',
    title: 'Four-page synopsis',
    brief: 'Chapters fold into four movements.',
    detail: 'Quartered by word count, not by chapter count — this is where pacing distortions show up.',
  },
  {
    n: 6,
    id: 'one-page',
    title: 'One-page synopsis',
    brief: 'Four movements fold into five paragraphs.',
    detail: 'The inverse of rung 4.',
  },
  {
    n: 7,
    id: 'spine',
    title: 'Five-sentence spine',
    brief: 'Setup, three disasters, ending.',
    detail: 'Disasters are proposed from the largest negative value swings in the book.',
  },
  {
    n: 8,
    id: 'logline',
    title: 'Logline',
    brief: 'One sentence. The book, distilled.',
    detail: 'If the recovered logline surprises you, the book is not about what you thought.',
  },
];

/* ------------------------------------------------------------------ */
/* Stage 1 — segmentation                                              */
/* ------------------------------------------------------------------ */

const CHAPTER_RE = /^\s{0,3}(?:#{1,3}\s*)?(?:chapter|chap\.?|part|book)\s+([0-9]+|[ivxlcdm]+|[a-z\- ]{1,20})\s*[:.—-]?\s*(.*)$/i;
const NUMBER_HEADING_RE = /^\s{0,3}(?:#{1,3}\s*)?(\d{1,3})\s*[:.—-]?\s{0,3}(.{0,60})$/;
const BREAK_RE = /^\s*(?:[*#~•·+=_-]\s*){3,}\s*$|^\s*(?:\*\s?){3}\s*$|^\s*<hr\s*\/?>\s*$/i;

export const SEGMENT_MODES = [
  { id: 'auto', label: 'Auto-detect', hint: 'Chapter headings first, then scene-break glyphs, then blank lines.' },
  { id: 'chapter', label: 'Chapter headings', hint: 'Lines like “Chapter 4” or “## Four”.' },
  { id: 'break', label: 'Scene-break glyphs', hint: 'Lines of ***, ---, • • • and friends.' },
  { id: 'blank', label: 'Blank-line groups', hint: 'Two or more blank lines start a new scene.' },
  { id: 'length', label: 'Fixed length', hint: 'Cut every ~1,500 words at the nearest paragraph edge.' },
];

/** Which separator does this manuscript actually use? */
export function detectSegmentMode(raw) {
  const lines = String(raw || '').split(/\r?\n/);
  let chapters = 0;
  let breaks = 0;
  for (const line of lines) {
    if (CHAPTER_RE.test(line.trim())) chapters += 1;
    else if (BREAK_RE.test(line)) breaks += 1;
  }
  if (chapters >= 2) return 'chapter';
  if (breaks >= 2) return 'break';
  const blankGroups = (String(raw || '').match(/\n[ \t]*\n[ \t]*\n/g) || []).length;
  if (blankGroups >= 2) return 'blank';
  return 'length';
}

function headingLabel(line) {
  const trimmed = line.trim();
  const m = trimmed.match(CHAPTER_RE);
  if (m) {
    const num = (m[1] || '').trim();
    const rest = (m[2] || '').trim();
    return rest ? `${capitalizeWord(trimmed.split(/\s+/)[0])} ${num} — ${rest}` : truncate(trimmed.replace(/^#+\s*/, ''), 60);
  }
  return truncate(trimmed.replace(/^#+\s*/, ''), 60);
}

function capitalizeWord(w) {
  const clean = String(w).replace(/^#+/, '');
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

/**
 * Split a manuscript into segments.
 * @returns {{mode:string, segments:{title:string, text:string, words:number, chapter:string}[]}}
 */
export function segmentManuscript(raw, mode = 'auto', { targetWords = 1500 } = {}) {
  const text = String(raw || '').replace(/\r\n?/g, '\n').trim();
  if (!text) return { mode: 'auto', segments: [] };

  const resolved = mode === 'auto' ? detectSegmentMode(text) : mode;
  let segments = [];

  if (resolved === 'chapter' || resolved === 'break') {
    const lines = text.split('\n');
    const test = resolved === 'chapter'
      ? (l) => CHAPTER_RE.test(l.trim()) || (NUMBER_HEADING_RE.test(l.trim()) && l.trim().length < 40)
      : (l) => BREAK_RE.test(l);

    let current = { title: '', lines: [] };
    for (const line of lines) {
      if (test(line)) {
        if (current.lines.join('').trim()) segments.push(current);
        current = { title: resolved === 'chapter' ? headingLabel(line) : '', lines: [] };
      } else {
        current.lines.push(line);
      }
    }
    if (current.lines.join('').trim()) segments.push(current);
    segments = segments.map((s) => ({ title: s.title, text: s.lines.join('\n').trim() }));
  } else if (resolved === 'blank') {
    segments = text
      .split(/\n[ \t]*\n[ \t]*\n+/)
      .map((chunk) => ({ title: '', text: chunk.trim() }))
      .filter((s) => s.text);
  } else {
    // Fixed length, cut at paragraph edges.
    const paras = text.split(/\n[ \t]*\n/).map((p) => p.trim()).filter(Boolean);
    let bucket = [];
    let words = 0;
    for (const para of paras) {
      bucket.push(para);
      words += countWords(para);
      if (words >= targetWords) {
        segments.push({ title: '', text: bucket.join('\n\n') });
        bucket = [];
        words = 0;
      }
    }
    if (bucket.length) segments.push({ title: '', text: bucket.join('\n\n') });
  }

  // A chapter-split manuscript often has front matter before chapter 1.
  segments = segments.filter((s) => countWords(s.text) >= 5);

  return {
    mode: resolved,
    segments: segments.map((s, i) => ({
      title: s.title || `Scene ${i + 1}`,
      chapter: resolved === 'chapter' ? (s.title || `Chapter ${i + 1}`) : '',
      text: s.text,
      words: countWords(s.text),
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Stage 2 — scene mechanics                                           */
/* ------------------------------------------------------------------ */

/** Words that start sentences and would otherwise look like names. */
const NAME_STOPWORDS = new Set([
  'The', 'A', 'An', 'And', 'But', 'Or', 'So', 'For', 'Yet', 'Nor', 'If', 'When', 'While', 'After',
  'Before', 'Then', 'Now', 'Here', 'There', 'That', 'This', 'These', 'Those', 'It', 'He', 'She',
  'They', 'We', 'You', 'I', 'His', 'Her', 'Their', 'Our', 'My', 'Your', 'Its', 'What', 'Where',
  'Who', 'Why', 'How', 'Which', 'Not', 'No', 'Yes', 'Once', 'Still', 'Even', 'Only', 'Just',
  'Every', 'All', 'Some', 'One', 'Two', 'Three', 'Chapter', 'Part', 'Book', 'Mr', 'Mrs', 'Ms',
  'Dr', 'Sir', 'Lady', 'Lord', 'God', 'Something', 'Nothing', 'Someone', 'Nobody', 'Everything',
  'Perhaps', 'Maybe', 'Later', 'Instead', 'Because', 'Though', 'Although', 'Until', 'Since',
  'Above', 'Below', 'Inside', 'Outside', 'Behind', 'Beyond', 'Across', 'Around', 'Through',
]);

const CAPITALIZED_RE = /[A-Z][\p{L}’']*/gu;

/**
 * Runs of adjacent capitalised words in one sentence, with a flag for whether
 * the run opened the sentence. Leading stopwords are stripped, so "Suddenly
 * Marlow" yields "Marlow" and marks it as *not* sentence-initial — which is
 * exactly the evidence that tells a name apart from an adverb.
 */
function capitalizedRuns(sentence) {
  const matches = [...sentence.matchAll(CAPITALIZED_RE)];
  const runs = [];
  let current = null;

  for (const match of matches) {
    const start = match.index;
    const end = start + match[0].length;
    if (current && start === current.end + 1 && sentence[current.end] === ' ') {
      current.words.push(match[0]);
      current.end = end;
    } else {
      if (current) runs.push(current);
      current = { words: [match[0]], start, end };
    }
  }
  if (current) runs.push(current);

  const out = [];
  for (const run of runs) {
    let offset = 0;
    while (offset < run.words.length && NAME_STOPWORDS.has(run.words[offset])) offset += 1;
    const words = run.words.slice(offset);
    if (!words.length) continue;

    const openedSentence = run.start === 0 && offset === 0;
    out.push({ name: words.join(' '), sentenceInitial: openedSentence });

    // "Suddenly Marlow arrived." and "Doctor Vance arrived." look identical to
    // a regex. When a multi-word run opens a sentence, offer the tail as a
    // second reading too and let repetition across the text settle which is
    // the real name.
    if (openedSentence && words.length > 1) {
      out.push({ name: words.slice(1).join(' '), sentenceInitial: false });
    }
  }
  return out;
}

/**
 * Candidate proper nouns in a chunk of text, with frequencies.
 *
 * In strict mode (the default) a name must either repeat or appear somewhere
 * other than the start of a sentence — otherwise every "Perhaps" and "Later"
 * would read as a character. Callers that aggregate across many scenes should
 * pass `{ strict: false }` and apply that test against the whole book instead.
 */
export function extractNames(text, { strict = true } = {}) {
  const counts = new Map();

  for (const sentence of splitSentences(String(text || ''))) {
    for (const { name, sentenceInitial } of capitalizedRuns(sentence)) {
      if (!counts.has(name)) counts.set(name, { name, count: 0, nonInitial: false });
      const rec = counts.get(name);
      rec.count += 1;
      if (!sentenceInitial) rec.nonInitial = true;
    }
  }

  return [...counts.values()]
    .filter((rec) => (strict ? rec.count >= 2 || rec.nonInitial : true))
    .sort((a, b) => b.count - a.count);
}

/** Share of lines that are dialogue — a decent proxy for scene texture. */
export function dialogueRatio(text) {
  const paras = String(text || '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (!paras.length) return 0;
  const speaking = paras.filter((p) => /^["“'‘—–]/.test(p) || /["“][^"”]{3,}["”]/.test(p)).length;
  return speaking / paras.length;
}

/**
 * Everything a machine can honestly say about a scene's text.
 * Judgement fields (goal/conflict/turn) come back as `null` with evidence
 * attached, so the UI can prompt rather than fabricate.
 */
export function readScene(text) {
  const clean = String(text || '').trim();
  const sentences = splitSentences(clean);
  const names = extractNames(clean);
  const words = countWords(clean);
  return {
    words,
    sentences: sentences.length,
    avgSentenceWords: sentences.length ? Math.round(words / sentences.length) : 0,
    opening: firstSentence(clean, 180),
    closing: truncate(sentences[sentences.length - 1] || '', 180),
    dialogueRatio: dialogueRatio(clean),
    names: names.slice(0, 8),
    likelyPov: names[0]?.name || '',
    paragraphs: clean.split(/\n[ \t]*\n/).filter((p) => p.trim()).length,
  };
}

/** A one-line précis assembled from a scene's own text. Editable, not final. */
export function proposeSummary(text, { maxWords = 34 } = {}) {
  const sentences = splitSentences(text);
  if (!sentences.length) return '';
  const opening = sentences[0];
  const closing = sentences.length > 2 ? sentences[sentences.length - 1] : '';
  const parts = [truncate(opening, 130)];
  if (closing && closing !== opening) parts.push(truncate(closing, 130));
  const joined = parts.join(' … ');
  const words = joined.split(/\s+/);
  return words.length <= maxWords ? joined : `${words.slice(0, maxWords).join(' ')}…`;
}

/** Turn raw manuscript segments into Scene objects, ready for the board. */
export function scenesFromSegments(segments) {
  return segments.map((seg, i) => {
    const read = readScene(seg.text);
    return makeScene({
      title: seg.title || `Scene ${i + 1}`,
      chapter: seg.chapter || '',
      text: seg.text,
      wordsEst: read.words,
      summary: proposeSummary(seg.text),
      place: '',
      time: '',
      status: 'drafted',
      // Charges start neutral-negative; the writer sets the real turn.
      chargeIn: '+',
      chargeOut: '-',
      tags: read.dialogueRatio > 0.55 ? ['dialogue-heavy'] : read.dialogueRatio < 0.12 ? ['narration-heavy'] : [],
    });
  });
}

/* ------------------------------------------------------------------ */
/* Stage 3 — cast extraction                                           */
/* ------------------------------------------------------------------ */

/**
 * Candidate cast for a whole project, ranked by mentions and scene span.
 * `scenesPresent` is the better signal — a name in 40 scenes is a character,
 * a name mentioned 40 times in one scene is a place or a MacGuffin.
 */
export function extractCast(scenes, { limit = 20, minMentions = 3 } = {}) {
  const totals = new Map();
  scenes.forEach((scene, index) => {
    const seen = new Set();
    // Non-strict: gather raw candidates here and judge them against the whole
    // book below, so a name that only opens sentences in one scene is not lost.
    for (const { name, count, nonInitial } of extractNames(scene.text, { strict: false })) {
      if (!totals.has(name)) {
        totals.set(name, { name, mentions: 0, scenes: 0, first: index, last: index, nonInitial: false });
      }
      const rec = totals.get(name);
      rec.mentions += count;
      rec.last = index;
      rec.nonInitial = rec.nonInitial || nonInitial;
      if (!seen.has(name)) {
        rec.scenes += 1;
        seen.add(name);
      }
    }
  });

  const sceneCount = Math.max(scenes.length, 1);
  return [...totals.values()]
    .filter((rec) => rec.mentions >= minMentions && (rec.nonInitial || rec.mentions >= minMentions + 1))
    .map((rec) => ({
      name: rec.name,
      mentions: rec.mentions,
      scenes: rec.scenes,
      first: rec.first,
      last: rec.last,
      span: (rec.last - rec.first + 1) / sceneCount,
      presence: rec.scenes / sceneCount,
      score: rec.scenes * 3 + Math.sqrt(rec.mentions),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Propose a POV character for each scene by counting how often each cast
 * member is named in it. Cheap, transparent, and wrong often enough that the
 * UI presents it as a suggestion the writer confirms — but it beats leaving
 * every scene unassigned, which silently disables half the diagnostics.
 *
 * @returns {{sceneId:string, characterId:string, name:string, mentions:number, confidence:number}[]}
 */
export function suggestPov(scenes, characters) {
  const cast = characters
    .filter((c) => filled(c.name))
    .map((c) => ({
      id: c.id,
      name: c.name.trim(),
      // Match "Vance" inside "Inspector Vance" too.
      keys: [...new Set(c.name.trim().split(/\s+/).concat(c.name.trim()))].map((k) => k.toLowerCase()),
    }));
  if (!cast.length) return [];

  const out = [];
  for (const scene of scenes) {
    const names = extractNames(scene.text, { strict: false });
    if (!names.length) continue;

    const tally = new Map();
    for (const { name, count } of names) {
      const lower = name.toLowerCase();
      for (const member of cast) {
        if (member.keys.some((k) => lower === k || lower.endsWith(` ${k}`) || lower.startsWith(`${k} `))) {
          tally.set(member.id, (tally.get(member.id) || 0) + count);
        }
      }
    }
    if (!tally.size) continue;

    const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1]);
    const total = ranked.reduce((a, [, n]) => a + n, 0);
    const [id, mentions] = ranked[0];
    out.push({
      sceneId: scene.id,
      characterId: id,
      name: cast.find((c) => c.id === id).name,
      mentions,
      confidence: total ? mentions / total : 0,
    });
  }
  return out;
}

export function castToCharacters(candidates) {
  return candidates.map((c, i) =>
    makeCharacter({
      name: c.name,
      role: i === 0 ? 'protagonist' : i === 1 ? 'antagonist' : i < 6 ? 'major' : 'minor',
      storyline: '',
      bible: {
        age: '',
        appearance: '',
        backstory: '',
        voice: '',
        wound: '',
        lie: '',
        truth: '',
        ties: '',
        notes: `Recovered from manuscript: ${c.mentions} mentions across ${c.scenes} scenes.`,
      },
    }),
  );
}

/* ------------------------------------------------------------------ */
/* Stages 4–8 — the roll-up                                            */
/* ------------------------------------------------------------------ */

function sceneLine(scene, index) {
  const summary = filled(scene.summary) ? scene.summary.trim() : proposeSummary(scene.text);
  const label = filled(scene.title) ? scene.title.trim() : `Scene ${index + 1}`;
  return filled(summary) ? summary.replace(/\s+/g, ' ') : label;
}

/** Group scenes by chapter (or by runs of ~5 when the book has no chapters). */
export function chapterRollup(scenes) {
  const hasChapters = scenes.some((s) => filled(s.chapter));
  if (hasChapters) {
    const grouped = groupBy(scenes, (s) => s.chapter || 'Unassigned');
    return [...grouped.entries()].map(([chapter, group]) => ({
      title: chapter,
      scenes: group,
      words: group.reduce((a, s) => a + (s.wordsEst || countWords(s.text)), 0),
      summary: group.map(sceneLine).join(' '),
    }));
  }
  const out = [];
  for (let i = 0; i < scenes.length; i += 5) {
    const group = scenes.slice(i, i + 5);
    out.push({
      title: `Scenes ${i + 1}–${i + group.length}`,
      scenes: group,
      words: group.reduce((a, s) => a + (s.wordsEst || countWords(s.text)), 0),
      summary: group.map(sceneLine).join(' '),
    });
  }
  return out;
}

/** Split scenes into N movements of roughly equal *word count*. */
export function movements(scenes, count = 4) {
  const weights = scenes.map((s) => Math.max(1, s.wordsEst || countWords(s.text) || 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const target = total / count;
  const buckets = Array.from({ length: count }, () => []);
  let acc = 0;
  let bucket = 0;
  scenes.forEach((scene, i) => {
    buckets[Math.min(bucket, count - 1)].push(scene);
    acc += weights[i];
    if (acc >= target * (bucket + 1) && bucket < count - 1) bucket += 1;
  });
  return buckets;
}

/** The largest downward value swings — candidate disasters. */
export function findDisasters(scenes, count = 3) {
  const negatives = scenes
    .map((scene, index) => ({ scene, index }))
    .filter(({ scene }) => scene.chargeIn === '+' && scene.chargeOut === '-');

  if (negatives.length <= count) return negatives;

  // Prefer the swings nearest the 25 / 50 / 75% marks, measured at each
  // scene's midpoint in cumulative word count rather than by scene number.
  const weights = scenes.map((s) => Math.max(1, s.wordsEst || countWords(s.text) || 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const midpoints = [];
  let acc = 0;
  for (const w of weights) {
    midpoints.push((acc + w / 2) / total);
    acc += w;
  }

  const marks = Array.from({ length: count }, (_, i) => (i + 1) / (count + 1));
  const chosen = [];
  const taken = new Set();
  for (const mark of marks) {
    let best = null;
    let bestDist = Infinity;
    for (const cand of negatives) {
      if (taken.has(cand.index)) continue;
      const dist = Math.abs(midpoints[cand.index] - mark);
      if (dist < bestDist) {
        bestDist = dist;
        best = cand;
      }
    }
    if (best) {
      chosen.push(best);
      taken.add(best.index);
    }
  }
  return chosen.sort((a, b) => a.index - b.index);
}

/**
 * The full upward distillation. Returns proposals for every rung — the writer
 * accepts, edits, or ignores each one.
 */
export function distill(project) {
  const scenes = project.scenes;
  const chapters = chapterRollup(scenes);
  const parts = movements(scenes, 4);

  const fourPage = parts.map((group, i) => {
    if (!group.length) return '';
    const label = ['Opening movement', 'Second movement', 'Third movement', 'Final movement'][i];
    return `${label}. ${group.map(sceneLine).join(' ')}`;
  });

  const fiveParts = movements(scenes, 5);
  const onePage = fiveParts.map((group) => (group.length ? group.map(sceneLine).join(' ') : ''));

  const disasters = findDisasters(scenes, 3);
  const first = scenes[0];
  const last = scenes[scenes.length - 1];

  const spine = {
    setup: first ? condense(sceneLine(first, 0), 30) : '',
    disaster1: disasters[0] ? condense(sceneLine(disasters[0].scene, disasters[0].index), 30) : '',
    disaster2: disasters[1] ? condense(sceneLine(disasters[1].scene, disasters[1].index), 30) : '',
    disaster3: disasters[2] ? condense(sceneLine(disasters[2].scene, disasters[2].index), 30) : '',
    ending: last ? condense(sceneLine(last, scenes.length - 1), 30) : '',
  };

  const protagonist = project.characters.find((c) => c.role === 'protagonist');
  const antagonist = project.characters.find((c) => c.role === 'antagonist');
  const logline = proposeLogline({ protagonist, antagonist, spine, project });

  return {
    chapters,
    fourPage,
    onePage,
    spine,
    logline,
    disasters,
    coverage: coverage(project),
  };
}

function condense(text, maxWords) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ')}…`;
}

/**
 * A logline skeleton built from what we actually know. It reads as a template
 * on purpose — it is a prompt for the writer, not a finished line.
 */
export function proposeLogline({ protagonist, antagonist, spine, project }) {
  const who = protagonist?.name || 'The protagonist';
  const want = filled(protagonist?.goal) ? protagonist.goal.trim().replace(/\.$/, '') : '';
  const foe = antagonist?.name ? ` against ${antagonist.name}` : '';
  const trigger = filled(spine.disaster1) ? condense(spine.disaster1, 14) : '';
  const stake = filled(spine.disaster3) ? condense(spine.disaster3, 14) : '';

  if (!want && !trigger) {
    return filled(project?.snowflake?.logline) ? project.snowflake.logline : '';
  }
  const clauses = [];
  clauses.push(want ? `${who} must ${want}` : `${who} is thrown off course`);
  if (trigger) clauses.push(`when ${lowerFirst(trigger)}`);
  if (stake) clauses.push(`— and ${lowerFirst(stake)}`);
  return `${clauses.join(' ')}${foe}.`.replace(/\s+/g, ' ').replace(/\s([,.])/g, '$1');
}

function lowerFirst(str) {
  const s = String(str || '').trim();
  if (!s) return s;
  // Keep proper nouns capitalised.
  const [first] = s.split(/\s+/);
  if (first.length > 1 && first[0] === first[0].toUpperCase() && first[1] === first[1].toLowerCase()) {
    return s;
  }
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** How much of the upward ladder has real content behind it. */
export function coverage(project) {
  const scenes = project.scenes;
  const has = (fn) => (scenes.length ? scenes.filter(fn).length / scenes.length : 0);
  return {
    ingest: filled(project.manuscript.raw) || scenes.some((s) => filled(s.text)) ? 1 : 0,
    'scene-mechanics': scenes.length
      ? 0.4 * has((s) => filled(s.summary)) + 0.3 * has((s) => filled(s.povId)) + 0.3 * has((s) => filled(s.turn))
      : 0,
    cast: clamp(project.characters.length / 5, 0, 1),
    'chapter-rollup': scenes.length ? has((s) => filled(s.summary)) : 0,
    'four-page': ratio(project.snowflake.fourPage),
    'one-page': ratio(project.snowflake.onePage),
    spine: ratio(Object.values(project.snowflake.paragraph)),
    logline: filled(project.snowflake.logline) ? 1 : 0,
  };
}

function ratio(values) {
  const arr = Array.isArray(values) ? values : [];
  if (!arr.length) return 0;
  return arr.filter(filled).length / arr.length;
}

/** Fresh scene ids when a distillation is forked into a new project. */
export function reidScenes(scenes) {
  return scenes.map((s) => ({ ...s, id: uid('scn') }));
}
