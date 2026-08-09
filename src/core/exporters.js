// Export formats. Everything is generated client-side and handed to the user
// as a download — no upload, no server.

import { countWords, filled, slugify } from './util.js';
import { characterById, paragraphSentences, CHARACTER_ROLES } from './model.js';
import { STEPS } from '../methods/snowflake.js';
import { analyze } from '../methods/analysis.js';

const ROLE_LABEL = Object.fromEntries(CHARACTER_ROLES.map((r) => [r.id, r.label]));

/* ------------------------------------------------------------------ */
/* Markdown — the full story bible                                     */
/* ------------------------------------------------------------------ */

export function toMarkdown(project, { includeManuscript = false } = {}) {
  const L = [];
  const push = (...lines) => L.push(...lines);
  const section = (title) => push('', `## ${title}`, '');

  push(`# ${project.title}`);
  if (filled(project.author)) push('', `*by ${project.author}*`);
  const meta = [
    project.genre && `**Genre:** ${project.genre}`,
    project.targetWords && `**Target:** ${project.targetWords.toLocaleString()} words`,
    `**Scenes:** ${project.scenes.length}`,
    `**Characters:** ${project.characters.length}`,
  ].filter(Boolean);
  if (meta.length) push('', meta.join(' · '));

  section('1. One-sentence summary');
  push(filled(project.snowflake.logline) ? project.snowflake.logline : '_Not written yet._');

  section('2. One-paragraph summary');
  const [setup, d1, d2, d3, ending] = paragraphSentences(project);
  const spineRows = [
    ['Setup', setup],
    ['Disaster 1', d1],
    ['Disaster 2', d2],
    ['Disaster 3', d3],
    ['Ending', ending],
  ];
  for (const [label, text] of spineRows) {
    push(`**${label}.** ${filled(text) ? text : '_—_'}`, '');
  }

  section('3. Characters');
  if (!project.characters.length) {
    push('_No characters yet._');
  } else {
    for (const c of project.characters) {
      push(`### ${c.name || 'Unnamed'} — ${ROLE_LABEL[c.role] || c.role}`, '');
      const rows = [
        ['Storyline', c.storyline],
        ['Motivation', c.motivation],
        ['Goal', c.goal],
        ['Conflict', c.conflict],
        ['Epiphany', c.epiphany],
      ].filter(([, v]) => filled(v));
      for (const [k, v] of rows) push(`- **${k}:** ${v}`);
      if (filled(c.arc)) push('', c.arc);
      if (filled(c.synopsis)) push('', '**Their side of the story**', '', c.synopsis);
      const bible = Object.entries(c.bible || {}).filter(([, v]) => filled(v));
      if (bible.length) {
        push('', '<details><summary>Character bible</summary>', '');
        for (const [k, v] of bible) push(`- **${titleize(k)}:** ${v}`);
        push('', '</details>');
      }
      push('');
    }
  }

  section('4. One-page synopsis');
  const onePage = project.snowflake.onePage.filter(filled);
  push(onePage.length ? onePage.join('\n\n') : '_Not written yet._');

  section('6. Four-page synopsis');
  const fourPage = project.snowflake.fourPage.filter(filled);
  push(fourPage.length ? fourPage.join('\n\n') : '_Not written yet._');

  section('8. Scene list');
  if (!project.scenes.length) {
    push('_No scenes yet._');
  } else {
    push('| # | Scene | POV | Turn | Words | Summary |');
    push('|---:|---|---|:--:|---:|---|');
    project.scenes.forEach((s, i) => {
      const pov = s.povId ? characterById(project, s.povId)?.name || '—' : '—';
      const turn = `${s.chargeIn} → ${s.chargeOut}`;
      const words = countWords(s.text) || s.wordsEst || 0;
      push(`| ${i + 1} | ${escapePipes(s.title)} | ${escapePipes(pov)} | ${turn} | ${words} | ${escapePipes(s.summary)} |`);
    });
  }

  const withNarrative = project.scenes.filter((s) => filled(s.narrative));
  if (withNarrative.length) {
    section('9. Scene expansions');
    for (const s of withNarrative) {
      push(`### ${s.title}`, '', s.narrative, '');
    }
  }

  if (filled(project.snowflake.draftNotes) || filled(project.notes)) {
    section('Notes');
    if (filled(project.snowflake.draftNotes)) push(project.snowflake.draftNotes, '');
    if (filled(project.notes)) push(project.notes);
  }

  if (includeManuscript) {
    const scenesWithText = project.scenes.filter((s) => filled(s.text));
    if (scenesWithText.length) {
      section('Manuscript');
      for (const s of scenesWithText) {
        push(`### ${s.title}`, '', s.text, '');
      }
    }
  }

  return `${L.join('\n').replace(/\n{3,}/g, '\n\n')}\n`;
}

function titleize(key) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

function escapePipes(text) {
  return String(text ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ').trim();
}

/* ------------------------------------------------------------------ */
/* CSV — scene list for a spreadsheet                                  */
/* ------------------------------------------------------------------ */

const CSV_COLUMNS = [
  ['#', (s, i) => i + 1],
  ['Chapter', (s) => s.chapter],
  ['Scene', (s) => s.title],
  ['POV', (s, i, p) => (s.povId ? characterById(p, s.povId)?.name || '' : '')],
  ['Place', (s) => s.place],
  ['Time', (s) => s.time],
  ['Goal', (s) => s.goal],
  ['Conflict', (s) => s.conflict],
  ['Turn', (s) => s.turn],
  ['Outcome', (s) => s.outcome],
  ['Value axis', (s) => s.valueAxis],
  ['Charge in', (s) => s.chargeIn],
  ['Charge out', (s) => s.chargeOut],
  ['Status', (s) => s.status],
  ['Words', (s) => countWords(s.text) || s.wordsEst || 0],
  ['Summary', (s) => s.summary],
];

export function toCSV(project) {
  const lines = [CSV_COLUMNS.map(([h]) => csvCell(h)).join(',')];
  project.scenes.forEach((scene, i) => {
    lines.push(CSV_COLUMNS.map(([, fn]) => csvCell(fn(scene, i, project))).join(','));
  });
  return `${lines.join('\r\n')}\r\n`;
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/* ------------------------------------------------------------------ */
/* JSON — round-trippable project file                                 */
/* ------------------------------------------------------------------ */

export function toJSON(project) {
  return `${JSON.stringify(project, null, 2)}\n`;
}

/* ------------------------------------------------------------------ */
/* Structure report — the diagnostics, as a document                   */
/* ------------------------------------------------------------------ */

export function toReport(project) {
  const { metrics: m, findings } = analyze(project);
  const L = [];
  L.push(`# Structure report — ${project.title}`, '');
  L.push(`Generated from ${m.sceneCount} scenes and ${m.characters.total} characters.`, '');

  L.push('## Measurements', '');
  L.push('| Measure | Value |', '|---|---:|');
  L.push(`| Scenes | ${m.sceneCount} |`);
  L.push(`| Chapters | ${m.chapterCount || '—'} |`);
  L.push(`| Words written | ${m.words.written.toLocaleString()} |`);
  L.push(`| Words planned | ${m.words.planned.toLocaleString()} |`);
  L.push(`| Target | ${m.words.target ? m.words.target.toLocaleString() : '—'} |`);
  L.push(`| Median scene | ${m.scene.medianWords.toLocaleString()} words |`);
  L.push(`| Longest scene | ${m.scene.longest.toLocaleString()} words |`);
  L.push(`| Shortest scene | ${m.scene.shortest.toLocaleString()} words |`);
  L.push(`| Scenes turning positive | ${m.turns.rising} |`);
  L.push(`| Scenes turning negative | ${m.turns.falling} |`);
  L.push(`| Scenes that do not turn | ${m.turns.flat} |`);
  L.push('');

  if (m.pov.length) {
    L.push('## Point of view', '', '| POV | Scenes | Share | Words |', '|---|---:|---:|---:|');
    for (const row of m.pov) {
      L.push(`| ${row.name} | ${row.scenes} | ${Math.round(row.share * 100)}% | ${row.words.toLocaleString()} |`);
    }
    L.push('');
  }

  L.push('## Findings', '');
  if (!findings.length) {
    L.push('_Nothing flagged._');
  } else {
    for (const f of findings) {
      const badge = { high: '🔴', medium: '🟠', low: '🔵', good: '🟢' }[f.level] || '•';
      L.push(`### ${badge} ${f.title}`, '', f.body, '');
      if (f.fix) L.push(`**Try:** ${f.fix}`, '');
    }
  }

  L.push('## Snowflake ladder', '', '| Step | Rung | Complete |', '|---:|---|---:|');
  for (const step of STEPS) {
    const ratio = Math.round(Math.min(1, Math.max(0, step.measure(project))) * 100);
    L.push(`| ${step.n} | ${step.title} | ${ratio}% |`);
  }
  L.push('');

  return `${L.join('\n')}\n`;
}

/* ------------------------------------------------------------------ */
/* Download helper                                                     */
/* ------------------------------------------------------------------ */

export const FORMATS = [
  { id: 'md', label: 'Story bible (Markdown)', ext: 'md', mime: 'text/markdown', build: (p) => toMarkdown(p) },
  { id: 'md-full', label: 'Story bible + manuscript (Markdown)', ext: 'md', mime: 'text/markdown', build: (p) => toMarkdown(p, { includeManuscript: true }) },
  { id: 'csv', label: 'Scene list (CSV)', ext: 'csv', mime: 'text/csv', build: toCSV },
  { id: 'report', label: 'Structure report (Markdown)', ext: 'md', mime: 'text/markdown', build: toReport },
  { id: 'json', label: 'Project file (JSON)', ext: 'json', mime: 'application/json', build: toJSON },
];

export function download(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProject(project, formatId) {
  const format = FORMATS.find((f) => f.id === formatId);
  if (!format) throw new Error(`Unknown format: ${formatId}`);
  const suffix = formatId === 'report' ? '-structure' : formatId === 'csv' ? '-scenes' : '';
  download(`${slugify(project.title)}${suffix}.${format.ext}`, format.build(project), format.mime);
  return format;
}
