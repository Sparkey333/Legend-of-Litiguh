// Alt-novel forge.
//
// Two jobs:
//   1. `forgePremise` — build a fresh Snowflake scaffold from a handful of
//      answers, so a new project starts at rung 2 instead of a blank page.
//   2. `applyOperator` — take a distilled book and deliberately break one of
//      its load-bearing choices, producing a sibling project to develop.
//
// Everything is deterministic and seeded: the same inputs always give the same
// scaffold, so a writer can reproduce and compare variants.

import { deepClone, filled, seededRandom, pickFrom, uid, truncate } from '../core/util.js';
import { makeProject, VALUE_AXES } from '../core/model.js';
import { distill } from './distill.js';

/* ------------------------------------------------------------------ */
/* 1. Premise forge — net-new construction                             */
/* ------------------------------------------------------------------ */

export const PREMISE_FIELDS = [
  { id: 'who', label: 'Who', placeholder: 'a disgraced cartographer', hint: 'A role, not a name.' },
  { id: 'want', label: 'Wants', placeholder: 'to finish the map her master died drawing', hint: 'Concrete and checkable.' },
  { id: 'but', label: 'But', placeholder: 'the last province was deliberately erased', hint: 'The obstacle that will not move.' },
  { id: 'because', label: 'Because', placeholder: 'she signed the erasure order herself', hint: 'The reason it is personal.' },
  { id: 'setting', label: 'Where / when', placeholder: 'the drowned archives of Litiguh, a century after the flood', hint: 'Optional but grounding.' },
];

const DISASTER_SHAPES = [
  {
    id: 'external',
    d1: 'The world forces {who} out of {setting_short}: {but}.',
    d2: '{who} chooses to {want_short}, and the choice costs {cost}.',
    d3: 'Everything {who} built to protect {stake} is taken, leaving one door open.',
  },
  {
    id: 'betrayal',
    d1: 'Someone {who} trusted proves that {but}.',
    d2: 'Trying to {want_short}, {who} betrays someone else in the same way.',
    d3: 'The betrayal returns; {stake} is lost, and only the hardest route remains.',
  },
  {
    id: 'revelation',
    d1: 'A discovery makes {want_short} necessary and impossible at once: {but}.',
    d2: '{who} acts on the discovery and makes the situation irreversible.',
    d3: 'The truth behind the discovery — {because} — strips away every safe option.',
  },
];

function shortenClause(text, words = 9) {
  const parts = String(text || '').trim().replace(/\.$/, '').split(/\s+/).filter(Boolean);
  return parts.slice(0, words).join(' ');
}

/**
 * Build a starting project from premise answers.
 * @param {{who,want,but,because,setting,title,valueAxis,targetWords}} input
 */
export function forgePremise(input = {}) {
  const who = filled(input.who) ? input.who.trim() : 'the protagonist';
  const want = filled(input.want) ? input.want.trim().replace(/^to\s+/i, '') : 'reach the thing they have been circling';
  const but = filled(input.but) ? input.but.trim().replace(/\.$/, '') : 'the way is closed';
  const because = filled(input.because) ? input.because.trim().replace(/\.$/, '') : 'they are the reason it closed';
  const setting = filled(input.setting) ? input.setting.trim().replace(/\.$/, '') : '';

  const seedText = [who, want, but, because, setting].join('|');
  const rnd = seededRandom(seedText);
  const shape = pickFrom(DISASTER_SHAPES, rnd) || DISASTER_SHAPES[0];

  const axis = VALUE_AXES.find((a) => a.id === input.valueAxis) || VALUE_AXES[5];

  const vars = {
    who: capitalizeFirst(who),
    want_short: shortenClause(want, 10),
    but,
    because,
    setting_short: setting ? shortenClause(setting, 8) : 'the only life they know',
    cost: `their standing in ${setting ? shortenClause(setting, 5) : 'the only world they know'}`,
    stake: axis.pos.toLowerCase(),
  };

  const fill = (tpl) => tpl.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '').replace(/\s+/g, ' ').trim();

  const logline = `${capitalizeFirst(who)} must ${shortenClause(want, 12)}, but ${shortenClause(but, 12)}.`;

  const setup = setting
    ? `In ${setting}, ${who} lives inside the compromise that ${because}.`
    : `${capitalizeFirst(who)} lives inside the compromise that ${because}.`;

  const project = makeProject({
    title: filled(input.title) ? input.title.trim() : proposeTitle(who, want, rnd),
    genre: input.genre || axis.genre.split(',')[0].trim(),
    targetWords: Number(input.targetWords) > 0 ? Number(input.targetWords) : 90000,
    origin: 'construct',
    snowflake: {
      logline,
      paragraph: {
        setup,
        disaster1: fill(shape.d1),
        disaster2: fill(shape.d2),
        disaster3: fill(shape.d3),
        ending: `${capitalizeFirst(who)} ${want.startsWith('not ') ? want : `either ${shortenClause(want, 8)} or finally stops trying` } — and pays for it in ${axis.neg.toLowerCase()}.`,
      },
      onePage: ['', '', '', '', ''],
      fourPage: ['', '', '', ''],
      draftNotes: `Controlling value: ${axis.label}. Premise forged from: ${who} / ${shortenClause(want, 8)} / ${shortenClause(but, 8)}.`,
    },
    provenance: { kind: 'premise', seed: seedText, shape: shape.id, createdAt: Date.now() },
  });

  project.characters = [
    {
      ...blankCharacter('protagonist'),
      name: '',
      storyline: logline,
      motivation: because,
      goal: want,
      conflict: but,
    },
    { ...blankCharacter('antagonist'), name: '', conflict: but },
  ];

  return project;
}

function blankCharacter(role) {
  return {
    id: uid('chr'),
    name: '',
    role,
    color: '',
    storyline: '',
    motivation: '',
    goal: '',
    conflict: '',
    epiphany: '',
    arc: '',
    synopsis: '',
    bible: { age: '', appearance: '', backstory: '', voice: '', wound: '', lie: '', truth: '', ties: '', notes: '' },
  };
}

const TITLE_PATTERNS = [
  (a, b) => `The ${capitalizeFirst(a)} of ${capitalizeFirst(b)}`,
  (a, b) => `${capitalizeFirst(b)} and ${capitalizeFirst(a)}`,
  (a) => `A ${capitalizeFirst(a)} Unmade`,
  (a, b) => `What ${capitalizeFirst(a)} Left in ${capitalizeFirst(b)}`,
  (a) => `The Last ${capitalizeFirst(a)}`,
];

function proposeTitle(who, want, rnd) {
  const nounA = lastNoun(who) || 'Cartographer';
  const nounB = lastNoun(want) || 'Archive';
  const pattern = pickFrom(TITLE_PATTERNS, rnd) || TITLE_PATTERNS[0];
  return truncate(pattern(nounA, nounB), 64);
}

function lastNoun(phrase) {
  const words = String(phrase || '')
    .replace(/[^\p{L}\s]/gu, '')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 3);
  return words[words.length - 1] || '';
}

function capitalizeFirst(str) {
  const s = String(str || '').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/* ------------------------------------------------------------------ */
/* 2. Alt-novel operators                                              */
/* ------------------------------------------------------------------ */

export const OPERATORS = [
  {
    id: 'pov-swap',
    label: 'Swap the lens',
    blurb: 'Tell the same events from another character’s side of the table.',
    detail: 'Promotes a chosen character to protagonist, demotes the old lead, and rewrites every scene POV that belonged to them.',
    needsCharacter: true,
  },
  {
    id: 'mirror-arc',
    label: 'Invert the arc',
    blurb: 'A story that ends in growth now ends in refusal — or the reverse.',
    detail: 'Flips the final value charge and rewrites each major character’s epiphany as its negation.',
  },
  {
    id: 'escalate',
    label: 'Raise the ceiling',
    blurb: 'Every disaster costs one tier more.',
    detail: 'Rewrites the three disasters at a larger scale: personal → communal → existential.',
  },
  {
    id: 'regenre',
    label: 'Re-genre',
    blurb: 'Keep the plot, change the value the book turns on.',
    detail: 'Remaps every scene’s value axis to a new controlling value and reframes the spine around it.',
    needsAxis: true,
  },
  {
    id: 'reorder',
    label: 'Break the chronology',
    blurb: 'In medias res, framed, or reversed.',
    detail: 'Reorders the scene list into a new telling order and records the fabula position of each scene.',
    needsShape: true,
  },
  {
    id: 'compress',
    label: 'Compress to novella',
    blurb: 'Half the length, one thread.',
    detail: 'Keeps the protagonist’s scenes plus every disaster, drops the rest, and halves the target word count.',
  },
  {
    id: 'displace',
    label: 'Displace',
    blurb: 'Same skeleton, new world.',
    detail: 'Strips setting-specific text into notes and rebuilds the spine as setting-neutral, ready to re-dress.',
  },
];

export const REORDER_SHAPES = [
  { id: 'in-medias-res', label: 'In medias res', hint: 'Open on the second disaster, then loop back.' },
  { id: 'framed', label: 'Framed', hint: 'Last scene first and last; the rest inside it.' },
  { id: 'reverse', label: 'Reverse chronology', hint: 'End to beginning.' },
  { id: 'braided', label: 'Braided POV', hint: 'Interleave POV threads round-robin.' },
];

const ESCALATION_TIERS = [
  { from: 'personal', to: 'communal', phrase: 'and the same failure now takes down everyone who depended on them' },
  { from: 'communal', to: 'civic', phrase: 'and the institution built to prevent this collapses with it' },
  { from: 'civic', to: 'existential', phrase: 'and what is lost cannot be rebuilt by anyone, ever' },
];

/**
 * Produce a sibling project by mutating `source`.
 * @param {object} source     the project to fork
 * @param {string} operatorId one of OPERATORS[].id
 * @param {object} options    { characterId, axisId, shapeId, title }
 * @returns {{project: object, notes: string[]}}
 */
export function applyOperator(source, operatorId, options = {}) {
  const operator = OPERATORS.find((o) => o.id === operatorId);
  if (!operator) throw new Error(`Unknown operator: ${operatorId}`);

  const draft = deepClone(source);
  draft.id = undefined;
  draft.createdAt = Date.now();
  draft.updatedAt = Date.now();
  draft.origin = 'construct';
  draft.provenance = {
    kind: 'alt',
    operator: operatorId,
    sourceId: source.id,
    sourceTitle: source.title,
    options: { ...options },
    createdAt: Date.now(),
  };

  const notes = [];
  const rnd = seededRandom(`${source.id}:${operatorId}:${JSON.stringify(options)}`);

  switch (operatorId) {
    case 'pov-swap': opPovSwap(draft, options, notes); break;
    case 'mirror-arc': opMirrorArc(draft, notes); break;
    case 'escalate': opEscalate(draft, notes, rnd); break;
    case 'regenre': opRegenre(draft, options, notes); break;
    case 'reorder': opReorder(draft, options, notes); break;
    case 'compress': opCompress(draft, notes); break;
    case 'displace': opDisplace(draft, notes); break;
    default: break;
  }

  draft.title = options.title || `${source.title} — ${operator.label}`;
  draft.snowflake.draftNotes = [
    draft.snowflake.draftNotes,
    `\n\n— Alt-novel (${operator.label}) forked from “${source.title}”.`,
    ...notes.map((n) => `• ${n}`),
  ].filter(Boolean).join('\n');

  // Fresh ids throughout so the fork is fully independent.
  const idMap = new Map();
  draft.characters = draft.characters.map((c) => {
    const nextId = uid('chr');
    idMap.set(c.id, nextId);
    return { ...c, id: nextId };
  });
  draft.scenes = draft.scenes.map((s) => ({
    ...s,
    id: uid('scn'),
    povId: idMap.get(s.povId) || '',
  }));

  return { project: draft, notes };
}

function opPovSwap(draft, options, notes) {
  const target = draft.characters.find((c) => c.id === options.characterId)
    || draft.characters.find((c) => c.role === 'antagonist')
    || draft.characters[1];
  if (!target) {
    notes.push('No second character to swap to — add one and re-run.');
    return;
  }
  const oldLead = draft.characters.find((c) => c.role === 'protagonist');
  if (oldLead && oldLead.id !== target.id) {
    oldLead.role = 'antagonist';
    notes.push(`${oldLead.name || 'The former lead'} is now the antagonist — rewrite their goal as opposition.`);
  }
  target.role = 'protagonist';
  notes.push(`${target.name || 'The new lead'} carries the book. Their want, not the old lead’s, sets every scene goal.`);

  // Scenes the old lead held now need re-anchoring; scenes with no POV go to the new lead.
  let reassigned = 0;
  for (const scene of draft.scenes) {
    if (!scene.povId || (oldLead && scene.povId === oldLead.id)) {
      scene.povId = target.id;
      scene.summary = scene.summary ? `[re-lens] ${scene.summary}` : '';
      reassigned += 1;
    }
  }
  notes.push(`${reassigned} scenes re-anchored — each one needs its goal restated from the new POV.`);

  const spine = draft.snowflake.paragraph;
  spine.setup = spine.setup ? `From ${target.name || 'the new lead'}’s side: ${spine.setup}` : '';
  draft.snowflake.logline = draft.snowflake.logline
    ? `${target.name || 'The new lead'}’s version: ${draft.snowflake.logline}`
    : '';
}

function opMirrorArc(draft, notes) {
  for (const c of draft.characters) {
    if (c.role === 'minor') continue;
    if (filled(c.epiphany)) {
      c.epiphany = `Refuses the lesson: ${c.epiphany.trim().replace(/\.$/, '')} — and chooses otherwise.`;
    }
    if (filled(c.arc)) c.arc = `[inverted] ${c.arc}`;
  }
  for (const scene of draft.scenes) {
    const inCharge = scene.chargeIn;
    scene.chargeIn = scene.chargeOut;
    scene.chargeOut = inCharge;
  }
  const p = draft.snowflake.paragraph;
  if (filled(p.ending)) {
    p.ending = `The mirror ending: ${p.ending.trim().replace(/\.$/, '')} — but it does not hold, and they choose the loss instead.`;
  }
  notes.push('Every scene charge is flipped. Walk the curve and keep only the flips that still make sense.');
  notes.push('Epiphanies are negated, not deleted — the character still sees the truth, they just refuse it.');
}

function opEscalate(draft, notes, rnd) {
  const p = draft.snowflake.paragraph;
  const keys = ['disaster1', 'disaster2', 'disaster3'];
  keys.forEach((key, i) => {
    const tier = ESCALATION_TIERS[Math.min(i, ESCALATION_TIERS.length - 1)];
    if (filled(p[key])) {
      p[key] = `${p[key].trim().replace(/\.$/, '')}, ${tier.phrase}.`;
    }
  });
  draft.targetWords = Math.round((draft.targetWords || 90000) * 1.15);
  const extra = pickFrom(
    ['a public reckoning', 'a second front opening', 'an ally turning informant', 'a deadline collapsing'],
    rnd,
  );
  notes.push(`Each disaster now costs a tier more (personal → communal → existential).`);
  notes.push(`Consider adding ${extra} to the second act to carry the new weight.`);
  notes.push(`Target length raised to ${draft.targetWords.toLocaleString()} words.`);
}

function opRegenre(draft, options, notes) {
  const axis = VALUE_AXES.find((a) => a.id === options.axisId) || VALUE_AXES[0];
  for (const scene of draft.scenes) scene.valueAxis = axis.id;
  draft.genre = axis.genre.split(',')[0].trim();
  const p = draft.snowflake.paragraph;
  if (filled(p.setup)) p.setup = `${p.setup.trim().replace(/\.$/, '')} — and what is at stake is ${axis.pos.toLowerCase()}.`;
  if (filled(p.ending)) p.ending = `${p.ending.trim().replace(/\.$/, '')}, resolved on the axis of ${axis.label.toLowerCase()}.`;
  notes.push(`Controlling value is now ${axis.label}. The climax must turn on this axis or the re-genre will not land.`);
  notes.push(`Obligatory scenes change with the genre — check that ${draft.genre} conventions are present.`);
}

function opReorder(draft, options, notes) {
  const shape = REORDER_SHAPES.find((s) => s.id === options.shapeId) || REORDER_SHAPES[0];
  const scenes = draft.scenes.map((s, i) => ({ ...s, fabulaIndex: i }));
  let ordered = scenes;

  if (shape.id === 'reverse') {
    ordered = [...scenes].reverse();
  } else if (shape.id === 'framed' && scenes.length > 2) {
    const last = scenes[scenes.length - 1];
    ordered = [last, ...scenes.slice(0, -1), { ...last, id: uid('scn'), title: `${last.title} (return)` }];
  } else if (shape.id === 'in-medias-res' && scenes.length > 4) {
    const pivot = Math.floor(scenes.length * 0.45);
    ordered = [scenes[pivot], ...scenes.slice(0, pivot), ...scenes.slice(pivot + 1)];
  } else if (shape.id === 'braided') {
    const threads = new Map();
    for (const scene of scenes) {
      const key = scene.povId || '__none';
      if (!threads.has(key)) threads.set(key, []);
      threads.get(key).push(scene);
    }
    const lists = [...threads.values()];
    ordered = [];
    let i = 0;
    while (ordered.length < scenes.length) {
      for (const list of lists) if (list[i]) ordered.push(list[i]);
      i += 1;
      if (i > scenes.length) break;
    }
  }

  draft.scenes = ordered.map((s, i) => ({
    ...s,
    title: s.title,
    tags: [...new Set([...(s.tags || []), `fabula-${(s.fabulaIndex ?? i) + 1}`])],
  }));
  notes.push(`Telling order is now ${shape.label.toLowerCase()} — ${shape.hint}`);
  notes.push('Each scene keeps a fabula-N tag recording where it sat in story time.');
}

function opCompress(draft, notes) {
  const protagonist = draft.characters.find((c) => c.role === 'protagonist');
  const disasterIdx = new Set(distill(draft).disasters.map((d) => d.index));
  const before = draft.scenes.length;

  draft.scenes = draft.scenes.filter((scene, i) => {
    if (disasterIdx.has(i)) return true;
    if (i === 0 || i === before - 1) return true;
    if (protagonist && scene.povId === protagonist.id) return true;
    return false;
  });

  draft.characters = draft.characters.filter((c) => c.role !== 'minor');
  draft.targetWords = Math.max(20000, Math.round((draft.targetWords || 90000) * 0.45));
  notes.push(`${before} scenes reduced to ${draft.scenes.length} — protagonist thread, disasters, opening and close.`);
  notes.push(`Minor characters removed; fold anything they carried into a survivor.`);
  notes.push(`Target length set to ${draft.targetWords.toLocaleString()} words.`);
}

function opDisplace(draft, notes) {
  const settings = [];
  for (const scene of draft.scenes) {
    if (filled(scene.place)) settings.push(`${scene.title}: ${scene.place}`);
    scene.place = '';
    scene.time = '';
  }
  draft.notes = [
    draft.notes,
    settings.length ? `\n\nOriginal settings (recovered before displacement):\n${settings.join('\n')}` : '',
  ].filter(Boolean).join('');
  notes.push('Every place and time is cleared — the skeleton is now setting-neutral.');
  notes.push('Original settings are preserved in project notes so you can compare the re-dress.');
  notes.push('Re-dress from the top: what does each disaster mean in the new world?');
}

/** Human-readable provenance line for the UI. */
export function provenanceLabel(project) {
  const p = project.provenance;
  if (!p) return null;
  if (p.kind === 'premise') return 'Forged from a premise';
  if (p.kind === 'distill') return `Distilled from ${p.sourceName || 'a manuscript'}`;
  if (p.kind === 'alt') {
    const op = OPERATORS.find((o) => o.id === p.operator);
    return `${op?.label || 'Alt'} of “${p.sourceTitle}”`;
  }
  return null;
}
