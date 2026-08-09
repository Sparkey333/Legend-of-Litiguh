// The Snowflake Method — ten rungs, climbed downward (abstract → concrete).
//
// Each step declares how to measure its own completeness so the ladder can
// show real progress instead of a checkbox the writer ticks by hand.

import { countWords, filled, pct, clamp } from '../core/util.js';
import { paragraphSentences, CHARACTER_ROLES } from '../core/model.js';

/** Ratio of items in `values` that are non-empty. */
function ratioFilled(values) {
  if (!values.length) return 0;
  return values.filter(filled).length / values.length;
}

function majorCharacters(project) {
  return project.characters.filter((c) => c.role !== 'minor');
}

export const STEPS = [
  {
    n: 1,
    id: 'logline',
    title: 'One-sentence summary',
    short: 'Logline',
    view: 'snowflake',
    brief: 'The whole novel in about fifteen words. No character names — roles.',
    guidance: [
      'Aim for 15 words or fewer; 25 is the hard ceiling.',
      'Name the protagonist by role, not by name ("a disgraced cartographer", not "Litiguh").',
      'Point at the big-picture story problem, not the opening situation.',
      'If you cannot say it in one sentence, you do not yet know what the book is about.',
    ],
    measure(project) {
      const words = countWords(project.snowflake.logline);
      if (!words) return 0;
      if (words <= 25) return 1;
      return clamp(1 - (words - 25) / 25, 0.25, 0.95);
    },
  },
  {
    n: 2,
    id: 'paragraph',
    title: 'One-paragraph summary',
    short: 'Paragraph',
    view: 'snowflake',
    brief: 'Five sentences: the setup, three disasters, and the ending.',
    guidance: [
      'Sentence 1 — the setup and the story-world backdrop.',
      'Sentence 2 — Disaster 1, forced on the protagonist from outside (~25% mark).',
      'Sentence 3 — Disaster 2, caused by the protagonist’s own choice (~50%).',
      'Sentence 4 — Disaster 3, which shuts every door but one (~75%).',
      'Sentence 5 — the ending. Write it now even if you change it later.',
    ],
    measure(project) {
      return ratioFilled(paragraphSentences(project));
    },
  },
  {
    n: 3,
    id: 'characters',
    title: 'Character summaries',
    short: 'Characters',
    view: 'characters',
    brief: 'For each major character: storyline, motivation, goal, conflict, epiphany, arc.',
    guidance: [
      'Motivation is abstract ("to be forgiven"); goal is concrete ("to reach the archive before winter").',
      'Conflict is what stands between the two.',
      'Epiphany is what they learn — for the antagonist too.',
      'Every major character deserves a one-sentence storyline of their own.',
    ],
    measure(project) {
      const majors = majorCharacters(project);
      if (!majors.length) return 0;
      const fields = ['storyline', 'motivation', 'goal', 'conflict', 'epiphany', 'arc'];
      const scores = majors.map((c) => ratioFilled(fields.map((f) => c[f])));
      const coverage = clamp(majors.length / 3, 0, 1); // want ≥3 majors
      return (scores.reduce((a, b) => a + b, 0) / majors.length) * (0.5 + 0.5 * coverage);
    },
  },
  {
    n: 4,
    id: 'one-page',
    title: 'One-page synopsis',
    short: 'One page',
    view: 'snowflake',
    brief: 'Blow each sentence of the paragraph up into a full paragraph.',
    guidance: [
      'Five paragraphs, one per sentence of step 2.',
      'Every paragraph but the last ends on a disaster.',
      'Roughly one page total — about 500–600 words.',
    ],
    measure(project) {
      const parts = project.snowflake.onePage;
      const base = ratioFilled(parts);
      const words = countWords(parts.join(' '));
      const depth = clamp(words / 450, 0, 1);
      return base * (0.6 + 0.4 * depth);
    },
  },
  {
    n: 5,
    id: 'character-synopses',
    title: 'Character synopses',
    short: 'Their side',
    view: 'characters',
    brief: 'Retell the story from inside each character’s head.',
    guidance: [
      'A page for each major character, half a page for each minor.',
      'Write it as the character would explain their own story.',
      'Contradictions you find here are the plot holes you would have found in chapter 20.',
    ],
    measure(project) {
      const majors = majorCharacters(project);
      if (!majors.length) return 0;
      const scores = majors.map((c) => clamp(countWords(c.synopsis) / 250, 0, 1));
      return scores.reduce((a, b) => a + b, 0) / majors.length;
    },
  },
  {
    n: 6,
    id: 'four-page',
    title: 'Four-page synopsis',
    short: 'Four pages',
    view: 'snowflake',
    brief: 'Expand each one-page paragraph into a full page of its own.',
    guidance: [
      'One page per act-chunk; the third disaster gets the most room.',
      'This is where the middle stops sagging — or reveals that it will.',
      'About 2,000 words total.',
    ],
    measure(project) {
      const parts = project.snowflake.fourPage;
      const base = ratioFilled(parts);
      const words = countWords(parts.join(' '));
      return base * (0.5 + 0.5 * clamp(words / 1800, 0, 1));
    },
  },
  {
    n: 7,
    id: 'bibles',
    title: 'Character bibles',
    short: 'Bibles',
    view: 'characters',
    brief: 'Everything else: wound, lie, truth, voice, backstory, ties.',
    guidance: [
      'The wound is the old injury; the lie is what it taught them; the truth is what the story teaches instead.',
      'Voice notes now save you a rewrite later — a line of dialogue only they would say.',
      'Physical detail matters less than what they are afraid of.',
    ],
    measure(project) {
      const majors = majorCharacters(project);
      if (!majors.length) return 0;
      const keys = ['wound', 'lie', 'truth', 'voice', 'backstory'];
      const scores = majors.map((c) => ratioFilled(keys.map((k) => c.bible?.[k])));
      return scores.reduce((a, b) => a + b, 0) / majors.length;
    },
  },
  {
    n: 8,
    id: 'scene-list',
    title: 'Scene list',
    short: 'Scenes',
    view: 'scenes',
    brief: 'One row per scene: POV, what happens, how long.',
    guidance: [
      'A scene is a unit where something changes. If nothing turns, it is not a scene yet.',
      'Set the POV before the summary — it changes what the scene is about.',
      'Estimate word counts; the total tells you whether the book is the length you promised.',
    ],
    measure(project) {
      const scenes = project.scenes;
      if (!scenes.length) return 0;
      const coverage = clamp(scenes.length / 40, 0, 1);
      const detailed = scenes.filter((s) => filled(s.summary) && filled(s.povId)).length / scenes.length;
      return 0.35 * coverage + 0.65 * detailed * clamp(scenes.length / 12, 0, 1);
    },
  },
  {
    n: 9,
    id: 'scene-narrative',
    title: 'Scene expansions',
    short: 'Expansions',
    view: 'scenes',
    brief: 'A few paragraphs per scene — the shape of it, before the prose.',
    guidance: [
      'Sketch the beats, the key line of dialogue, the image you are writing toward.',
      'Optional. Skip it if your scene list already sings.',
    ],
    measure(project) {
      const scenes = project.scenes;
      if (!scenes.length) return 0;
      return scenes.filter((s) => countWords(s.narrative) >= 60).length / scenes.length;
    },
  },
  {
    n: 10,
    id: 'draft',
    title: 'First draft',
    short: 'Draft',
    view: 'scenes',
    brief: 'Write it. The scaffolding has done its job.',
    guidance: [
      'Progress here is measured against your target word count.',
      'Mark scenes drafted as you go — the pacing charts wake up once real text exists.',
    ],
    measure(project) {
      const written = project.scenes.reduce((acc, s) => acc + countWords(s.text), 0);
      if (!project.targetWords) return written > 0 ? 1 : 0;
      return clamp(written / project.targetWords, 0, 1);
    },
  },
];

export const STEP_BY_ID = Object.fromEntries(STEPS.map((s) => [s.id, s]));

export function stepProgress(project, step) {
  const raw = clamp(Number(step.measure(project)) || 0, 0, 1);
  return {
    ...step,
    ratio: raw,
    percent: Math.round(raw * 100),
    state: raw >= 0.98 ? 'done' : raw > 0.02 ? 'partial' : 'empty',
  };
}

export function ladder(project) {
  return STEPS.map((step) => stepProgress(project, step));
}

/** Weighted overall completion — early steps count for more. */
export function overallProgress(project) {
  const weights = [3, 3, 3, 2, 2, 2, 1.5, 3, 1, 4];
  const rungs = ladder(project);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const earned = rungs.reduce((acc, rung, i) => acc + rung.ratio * weights[i], 0);
  return {
    rungs,
    percent: Math.round((earned / totalWeight) * 100),
    nextStep: rungs.find((r) => r.state !== 'done') || null,
  };
}

/**
 * Coaching nudges: cheap, specific, and only shown when actionable.
 * Returns [{ level, title, body, fix, view }]
 */
export function coach(project) {
  const out = [];
  const rungs = ladder(project);
  const byId = Object.fromEntries(rungs.map((r) => [r.id, r]));

  const loglineWords = countWords(project.snowflake.logline);
  if (loglineWords > 25) {
    out.push({
      level: 'medium',
      title: `Logline runs ${loglineWords} words`,
      body: 'Step 1 is a compression test. Past about 25 words it stops proving you know the story.',
      fix: 'Cut every subordinate clause, then put back only the one the book cannot lose.',
      view: 'snowflake',
    });
  }

  const sentences = paragraphSentences(project);
  const missing = ['setup', 'disaster 1', 'disaster 2', 'disaster 3', 'ending']
    .filter((_, i) => !filled(sentences[i]));
  if (filled(project.snowflake.logline) && missing.length && missing.length < 5) {
    out.push({
      level: 'medium',
      title: `Paragraph is missing ${missing.join(', ')}`,
      body: 'The five-sentence spine only diagnoses structure when all five exist.',
      fix: 'Write the ending sentence first if you are stuck — the disasters get easier once you know where they lead.',
      view: 'snowflake',
    });
  }

  const protagonists = project.characters.filter((c) => c.role === 'protagonist');
  if (project.characters.length && !protagonists.length) {
    out.push({
      level: 'high',
      title: 'No protagonist marked',
      body: 'Character analysis and POV balance both key off roles.',
      fix: 'Open Characters and set a role on the lead.',
      view: 'characters',
    });
  }
  if (project.characters.length >= 2 && !project.characters.some((c) => c.role === 'antagonist')) {
    out.push({
      level: 'medium',
      title: 'No antagonist marked',
      body: 'The Snowflake asks for the antagonist’s summary with the same rigour as the hero’s — they are the protagonist of their own book.',
      fix: 'Promote whoever is generating the most resistance.',
      view: 'characters',
    });
  }

  const noEpiphany = project.characters.filter((c) => c.role !== 'minor' && !filled(c.epiphany));
  if (noEpiphany.length) {
    out.push({
      level: 'low',
      title: `${noEpiphany.length} major character${noEpiphany.length > 1 ? 's have' : ' has'} no epiphany`,
      body: 'A character who learns nothing is set dressing.',
      fix: `Start with ${noEpiphany[0].name || 'the first one'} — what belief do they lose?`,
      view: 'characters',
    });
  }

  if (byId['scene-list'].ratio > 0 && byId.paragraph.ratio < 0.6) {
    out.push({
      level: 'high',
      title: 'Scenes exist before the spine does',
      body: 'You are building rung 8 on top of an unfinished rung 2. That is where structural rewrites come from.',
      fix: 'Fill in the five-sentence paragraph, then check the scene list still matches it.',
      view: 'snowflake',
    });
  }

  const noPov = project.scenes.filter((s) => !s.povId).length;
  if (project.scenes.length >= 5 && noPov / project.scenes.length > 0.3) {
    out.push({
      level: 'medium',
      title: `${noPov} scenes have no POV`,
      body: 'POV drives the colour coding, the balance chart, and half the diagnostics.',
      fix: 'Assign POV on the scene board — it is one click per card.',
      view: 'scenes',
    });
  }

  if (!out.length) {
    const next = rungs.find((r) => r.state !== 'done');
    out.push({
      level: 'good',
      title: next ? `Next up: step ${next.n} — ${next.title}` : 'Every rung is complete',
      body: next ? next.brief : 'The ladder is finished. Run the diagnostics and see what the shape says.',
      fix: null,
      view: next ? next.view : 'analysis',
    });
  }
  return out;
}

export const ROLE_LABELS = Object.fromEntries(CHARACTER_ROLES.map((r) => [r.id, r.label]));
export { pct };
