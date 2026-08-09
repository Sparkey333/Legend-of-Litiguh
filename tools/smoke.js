#!/usr/bin/env node
// Browser smoke test. Drives headless Chromium over the DevTools protocol —
// no Playwright, no npm install. Loads the app, walks every view, exercises the
// two directions end to end, and fails on any console error or page exception.
//
//   node tools/smoke.js            # uses ./tools/serve.js on a free port
//   CHROME=/path/to/chrome node tools/smoke.js

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

const CHROME_CANDIDATES = [
  process.env.CHROME,
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
].filter(Boolean);

const PORT = Number(process.env.PORT) || 4199;
const BASE = `http://127.0.0.1:${PORT}/`;

const problems = [];
const steps = [];

function ok(name, detail = '') {
  steps.push({ name, detail, ok: true });
  console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ''}`);
}
function fail(name, detail) {
  steps.push({ name, detail, ok: false });
  problems.push(`${name}: ${detail}`);
  console.log(`  ✗ ${name} — ${detail}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* CDP client                                                          */
/* ------------------------------------------------------------------ */

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.handlers.get(msg.method) || []) fn(msg.params);
      }
    });
  }

  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 30000);
    });
  }

  /** Evaluate an expression in the page and return its JSON value. */
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expression} })()`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result.value;
  }
}

async function fetchJSON(url, attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      /* not up yet */
    }
    await sleep(150);
  }
  throw new Error(`Gave up waiting for ${url}`);
}

/**
 * Chrome dropped GET support for /json/new, so prefer the tab the browser
 * already opened and only fall back to minting one with a PUT.
 */
async function findPageTarget(attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    const list = await fetchJSON('http://127.0.0.1:9333/json/list').catch(() => []);
    const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (page) return page;
    await sleep(150);
  }
  const res = await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' });
  if (res.ok) return res.json();
  throw new Error('No debuggable page target available');
}

/* ------------------------------------------------------------------ */

async function main() {
  const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!chrome) {
    console.error('No Chromium binary found. Set CHROME=/path/to/chrome.');
    process.exit(2);
  }

  console.log('Starting static server…');
  const server = spawn(process.execPath, ['tools/serve.js'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));

  const profile = await mkdtemp(join(tmpdir(), 'litiguh-smoke-'));
  console.log(`Launching ${chrome}`);
  const browser = spawn(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=9333',
    `--user-data-dir=${profile}`,
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  browser.stderr.on('data', () => {});

  let exitCode = 1;
  let ws = null;
  try {
    const version = await fetchJSON('http://127.0.0.1:9333/json/version');
    console.log(`Connected to ${version.Browser}\n`);

    const target = await findPageTarget();
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    const cdp = new CDP(ws);
    const consoleErrors = [];
    const exceptions = [];

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error' || p.type === 'assert') {
        consoleErrors.push(p.args.map((a) => a.description || a.value).join(' '));
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      exceptions.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    });
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry.level === 'error') consoleErrors.push(`[${p.entry.source}] ${p.entry.text}`);
    });

    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Page.enable');

    await runScenario(cdp, consoleErrors, exceptions);

    if (consoleErrors.length) fail('no console errors', consoleErrors.slice(0, 6).join(' | '));
    else ok('no console errors');

    if (exceptions.length) fail('no uncaught exceptions', exceptions.slice(0, 4).join(' | '));
    else ok('no uncaught exceptions');

    const failed = steps.filter((s) => !s.ok).length;
    console.log(`\n${steps.length - failed}/${steps.length} checks passed`);
    exitCode = problems.length ? 1 : 0;
  } catch (err) {
    console.error('\nSmoke run crashed:', err.message);
    exitCode = 1;
  } finally {
    try { ws?.close(); } catch { /* ignore */ }
    browser.kill('SIGKILL');
    server.kill('SIGKILL');
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
  process.exit(exitCode);
}

/* ------------------------------------------------------------------ */
/* The scenario                                                        */
/* ------------------------------------------------------------------ */

const MANUSCRIPT = `Chapter One — The Erasure

Litiguh unrolled the last sheet and found the province gone. Not damaged. Removed.
Vance had signed the order, and Litiguh had counter-signed it without reading it twice.

"You knew," said Vance.

"I signed it," Litiguh said. "That is not the same thing at all."

Chapter Two — The Archive

The drowned archive kept its own hours, and Litiguh went down at low tide.
Vance was already there, waiting beside a lamp that should not have been lit.
Litiguh counted the shelves twice and found one missing from the ledger.

Chapter Three — Low Water

By the third week Litiguh had copied enough of the ledger to prove the erasure.
Vance took the copies and burned them, and the tide came in an hour early.
Litiguh stood in the water and understood, finally, what the map had cost.

Chapter Four — The Counter-Signature

Litiguh wrote her own name at the bottom of the last surviving chart.
Vance did not come. The archive stayed dry for the first time in a decade.
`;

async function runScenario(cdp, consoleErrors, exceptions) {
  const go = async (hash) => {
    await cdp.eval(`window.location.hash = ${JSON.stringify(hash)}; return true;`);
    await sleep(220);
  };

  console.log('Loading the app…');
  await cdp.send('Page.navigate', { url: BASE });
  await sleep(1200);

  // --- boots at all ---
  const booted = await cdp.eval(`
    const app = document.getElementById('app');
    return { busy: app.getAttribute('aria-busy'), rail: !!document.querySelector('.rail'), main: !!document.getElementById('main') };
  `);
  if (booted.rail && booted.main && booted.busy === null) ok('app boots', 'rail + main mounted');
  else fail('app boots', JSON.stringify(booted));

  // --- welcome state ---
  const welcome = await cdp.eval(`return document.body.innerText.includes('Two directions on one ladder');`);
  if (welcome) ok('welcome screen shown with no projects');
  else fail('welcome screen shown with no projects', 'copy not found');

  // --- create a project ---
  const created = await cdp.eval(`
    const btn = [...document.querySelectorAll('button')].find(b => /Create a blank project/.test(b.textContent));
    if (!btn) return 'button missing';
    btn.click();
    return 'clicked';
  `);
  await sleep(400);
  const onLadder = await cdp.eval(`return { hash: location.hash, hasLadder: !!document.querySelector('.ladder') };`);
  if (created === 'clicked' && onLadder.hasLadder) ok('creates a project and lands on the ladder', onLadder.hash);
  else fail('creates a project and lands on the ladder', `${created} ${JSON.stringify(onLadder)}`);

  // --- type a logline, check the live counter updates without a re-render ---
  const typed = await cdp.eval(`
    const ta = document.querySelector('main textarea');
    if (!ta) return { error: 'no textarea' };
    ta.focus();
    ta.value = 'A disgraced cartographer must finish the map her master died drawing.';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return { focused: document.activeElement === ta, chip: document.querySelector('main .chip')?.textContent || '' };
  `);
  await sleep(300);
  if (typed.focused && /11 words/.test(typed.chip)) ok('logline field keeps focus and counts live', typed.chip.trim());
  else fail('logline field keeps focus and counts live', JSON.stringify(typed));

  // --- persistence across reload ---
  await cdp.send('Page.navigate', { url: `${BASE}#/snowflake/logline` });
  await sleep(1000);
  const persisted = await cdp.eval(`
    const ta = document.querySelector('main textarea');
    return ta ? ta.value : '';
  `);
  if (/disgraced cartographer/.test(persisted)) ok('work survives a reload');
  else fail('work survives a reload', `got "${persisted.slice(0, 40)}"`);

  // --- ingest a manuscript ---
  await go('#/distill/ingest');
  const ingested = await cdp.eval(`
    const ta = document.querySelector('main textarea');
    if (!ta) return { error: 'no ingest textarea' };
    ta.value = ${JSON.stringify(MANUSCRIPT)};
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return { ok: true };
  `);
  await sleep(400);
  const preview = await cdp.eval(`
    const chips = [...document.querySelectorAll('main .chip')].map(c => c.textContent.trim());
    const cut = [...document.querySelectorAll('main button')].find(b => /Cut into \\d+ scenes/.test(b.textContent));
    return { chips, cutLabel: cut ? cut.textContent.trim() : null };
  `);
  if (ingested.ok && /Cut into 4 scenes/.test(preview.cutLabel || '')) {
    ok('detects chapters and previews the cut', preview.chips.join(' · '));
  } else {
    fail('detects chapters and previews the cut', JSON.stringify(preview));
  }

  const cut = await cdp.eval(`
    const btn = [...document.querySelectorAll('main button')].find(b => /Cut into \\d+ scenes/.test(b.textContent));
    if (!btn) return 'missing';
    btn.click();
    return 'clicked';
  `);
  await sleep(500);
  const sceneCount = await cdp.eval(`
    const link = [...document.querySelectorAll('.nav-link')].find(a => /Scenes/.test(a.textContent));
    return link ? link.querySelector('.nav-count')?.textContent : null;
  `);
  if (cut === 'clicked' && sceneCount === '4') ok('cuts the manuscript into scenes', `${sceneCount} scenes`);
  else fail('cuts the manuscript into scenes', `cut=${cut} count=${sceneCount}`);

  // --- extract the cast ---
  await go('#/distill/cast');
  const cast = await cdp.eval(`
    const rows = [...document.querySelectorAll('main tbody tr')].map(r => r.cells[0].textContent.trim());
    const add = [...document.querySelectorAll('main button')].find(b => /Add top/.test(b.textContent));
    if (add) add.click();
    return rows.slice(0, 4);
  `);
  await sleep(400);
  const castCount = await cdp.eval(`
    const link = [...document.querySelectorAll('.nav-link')].find(a => /Characters/.test(a.textContent));
    return link ? link.querySelector('.nav-count')?.textContent : null;
  `);
  if (cast.includes('Litiguh') && Number(castCount) > 0) ok('extracts a cast from the prose', `${castCount} added — ${cast.join(', ')}`);
  else fail('extracts a cast from the prose', `${JSON.stringify(cast)} count=${castCount}`);

  // --- suggest POV from the prose ---
  await go('#/distill/scene-mechanics');
  const pov = await cdp.eval(`
    const apply = [...document.querySelectorAll('main button')].find(b => /Apply all \\d+/.test(b.textContent));
    if (!apply) return { error: 'no suggestions offered' };
    const label = apply.textContent.trim();
    apply.click();
    await new Promise(r => setTimeout(r, 500));
    window.location.hash = '#/scenes';
    await new Promise(r => setTimeout(r, 400));
    const chips = [...document.querySelectorAll('.scene-card .chip')].map(c => c.textContent.trim());
    return { label, chips, unassigned: chips.filter(c => c === 'No POV').length };
  `);
  if (pov.unassigned === 0 && pov.chips?.length === 4) ok('suggests a POV for every scene', `${pov.label} → ${[...new Set(pov.chips)].join(', ')}`);
  else fail('suggests a POV for every scene', JSON.stringify(pov));

  // --- scene cards clip their summary instead of bleeding into the footer ---
  const clipping = await cdp.eval(`
    const bad = [...document.querySelectorAll('.scene-card')].filter(card => {
      const summary = card.querySelector('.scene-summary');
      const foot = card.querySelector('.scene-foot');
      if (!summary || !foot) return false;
      return summary.getBoundingClientRect().bottom > foot.getBoundingClientRect().top + 1;
    });
    return bad.length;
  `);
  if (Number(clipping) === 0) ok('scene summaries stay inside their card');
  else fail('scene summaries stay inside their card', `${clipping} cards overlap their footer`);

  // --- climb to the logline and accept it ---
  await go('#/distill/spine');
  const spine = await cdp.eval(`
    const btn = [...document.querySelectorAll('main button')].find(b => /Accept into rung 2/.test(b.textContent));
    if (!btn) return 'missing';
    btn.click();
    return 'clicked';
  `);
  await sleep(350);
  await go('#/snowflake/paragraph');
  const spineFilled = await cdp.eval(`
    const areas = [...document.querySelectorAll('main textarea')];
    return areas.filter(t => t.value.trim().length > 0).length;
  `);
  if (spine === 'clicked' && spineFilled >= 2) ok('distilled spine writes back into rung 2', `${spineFilled}/5 sentences filled`);
  else fail('distilled spine writes back into rung 2', `spine=${spine} filled=${spineFilled}`);

  // --- every view renders ---
  for (const hash of ['#/dashboard', '#/snowflake', '#/characters', '#/scenes', '#/distill', '#/analysis', '#/forge', '#/guide', '#/library']) {
    const before = consoleErrors.length + exceptions.length;
    await go(hash);
    const state = await cdp.eval(`
      const main = document.getElementById('main');
      return {
        text: main.innerText.trim().length,
        errorBanner: main.innerText.includes('could not render'),
        title: document.title,
      };
    `);
    const after = consoleErrors.length + exceptions.length;
    if (state.text > 60 && !state.errorBanner && after === before) ok(`renders ${hash}`, `${state.text} chars`);
    else fail(`renders ${hash}`, JSON.stringify(state));
  }

  // --- charts drew ---
  await go('#/analysis');
  const charts = await cdp.eval(`
    const svgs = [...document.querySelectorAll('main svg.chart')];
    return { count: svgs.length, labelled: svgs.filter(s => s.getAttribute('aria-label')).length };
  `);
  if (charts.count >= 3 && charts.labelled === charts.count) ok('diagnostics draw labelled charts', `${charts.count} charts`);
  else fail('diagnostics draw labelled charts', JSON.stringify(charts));

  // --- scene board and its inspector ---
  await go('#/scenes');
  const board = await cdp.eval(`
    const cards = [...document.querySelectorAll('.scene-card')];
    if (!cards.length) return { error: 'no cards' };
    cards[0].click();
    return { cards: cards.length };
  `);
  await sleep(350);
  const inspector = await cdp.eval(`
    return { hasInspector: !!document.querySelector('.inspector'), hash: location.hash };
  `);
  if (board.cards === 4 && inspector.hasInspector) ok('scene board opens an inspector', inspector.hash);
  else fail('scene board opens an inspector', `${JSON.stringify(board)} ${JSON.stringify(inspector)}`);

  // --- table mode ---
  const table = await cdp.eval(`
    const btn = [...document.querySelectorAll('.direction-toggle button')].find(b => b.textContent.trim() === 'Table');
    if (!btn) return 'missing';
    btn.click();
    return document.querySelectorAll('main table.grid tbody tr').length;
  `);
  if (Number(table) === 4) ok('scene board switches to table mode', `${table} rows`);
  else fail('scene board switches to table mode', String(table));

  // --- forge an alt-novel ---
  await go('#/forge');
  const forged = await cdp.eval(`
    const btn = [...document.querySelectorAll('main button')].find(b => /^Fork with/.test(b.textContent.trim()));
    if (!btn) return 'missing';
    btn.click();
    return 'clicked';
  `);
  await sleep(500);
  const projectCount = await cdp.eval(`
    location.hash = '#/library';
    return new Promise(r => setTimeout(() => r(document.querySelectorAll('main article.card').length), 300));
  `);
  if (forged === 'clicked' && projectCount >= 2) ok('forks an alt-novel into a second project', `${projectCount} projects`);
  else fail('forks an alt-novel into a second project', `forged=${forged} count=${projectCount}`);

  // --- premise forge ---
  await go('#/forge');
  const premise = await cdp.eval(`
    const labelled = (name) => [...document.querySelectorAll('main .field')]
      .find(f => (f.querySelector('label')?.textContent || '').trim() === name)
      ?.querySelector('textarea, input');
    const who = labelled('Who');
    const want = labelled('Wants');
    if (!who || !want) {
      return { error: 'fields missing', labels: [...document.querySelectorAll('main .field label')].map(l => l.textContent.trim()) };
    }
    who.value = 'a disgraced cartographer';
    who.dispatchEvent(new Event('input', { bubbles: true }));
    want.value = 'finish the map her master died drawing';
    want.dispatchEvent(new Event('input', { bubbles: true }));
    return { ok: true };
  `);
  await sleep(300);
  const forgePreview = await cdp.eval(`
    const card = [...document.querySelectorAll('main section.card')]
      .find(c => /Forge a premise/.test(c.textContent));
    return {
      hasSpine: !!card && card.textContent.includes('Proposed spine'),
      tail: card ? card.innerText.slice(-220) : '(no premise card)',
    };
  `);
  if (premise.ok && forgePreview.hasSpine) ok('premise forge previews a spine live');
  else fail('premise forge previews a spine live', `${JSON.stringify(premise)} ${JSON.stringify(forgePreview)}`);

  // --- command palette ---
  await go('#/dashboard');
  const palette = await cdp.eval(`
    const btn = document.querySelector('.omni');
    if (!btn) return { error: 'no omni' };
    btn.click();
    return new Promise(r => setTimeout(() => {
      const input = document.querySelector('.palette-input');
      if (!input) return r({ error: 'no palette' });
      input.value = 'struct';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      setTimeout(() => {
        const items = [...document.querySelectorAll('.palette-item')].map(i => i.textContent.trim());
        const first = document.querySelector('.palette-item');
        if (first) first.click();
        r({ items });
      }, 150);
    }, 250));
  `);
  await sleep(400);
  const afterPalette = await cdp.eval(`return { hash: location.hash, modalOpen: !document.getElementById('modal-region').hidden };`);
  if (palette.items?.length && !afterPalette.modalOpen) ok('command palette filters and navigates', palette.items[0]);
  else fail('command palette filters and navigates', `${JSON.stringify(palette)} ${JSON.stringify(afterPalette)}`);

  // --- theme toggle ---
  const theme = await cdp.eval(`
    const before = document.documentElement.dataset.theme || 'system';
    const btn = [...document.querySelectorAll('.rail button')].find(b => /Switch theme/.test(b.getAttribute('aria-label') || ''));
    if (!btn) return { error: 'no theme button' };
    btn.click();
    return new Promise(r => setTimeout(() => r({ before, after: document.documentElement.dataset.theme || 'system' }), 250));
  `);
  if (theme.before !== theme.after) ok('theme toggle changes the document theme', `${theme.before} → ${theme.after}`);
  else fail('theme toggle changes the document theme', JSON.stringify(theme));

  // --- both themes paint a real background ---
  for (const mode of ['light', 'dark']) {
    const painted = await cdp.eval(`
      document.documentElement.dataset.theme = '${mode}';
      return new Promise(r => setTimeout(() => {
        const bg = getComputedStyle(document.body).backgroundColor;
        const fg = getComputedStyle(document.body).color;
        r({ bg, fg });
      }, 120));
    `);
    const transparent = /rgba\(0, 0, 0, 0\)|transparent/.test(painted.bg);
    if (!transparent && painted.bg !== painted.fg) ok(`${mode} theme paints a background`, painted.bg);
    else fail(`${mode} theme paints a background`, JSON.stringify(painted));
  }

  // --- undo ---
  await cdp.eval(`document.documentElement.dataset.theme = 'dark'; return true;`);
  await go('#/scenes');
  const boardBtn = await cdp.eval(`
    const btn = [...document.querySelectorAll('.direction-toggle button')].find(b => b.textContent.trim() === 'Board');
    if (btn) btn.click();
    await new Promise(r => setTimeout(r, 250));
    return document.querySelectorAll('.scene-card').length;
  `);
  const undo = await cdp.eval(`
    const count = () => document.querySelectorAll('.scene-card').length;
    const before = count();
    const add = [...document.querySelectorAll('main button')].find(b => /^Add scene$/.test(b.textContent.trim()));
    if (!add) return { error: 'no add button' };
    add.click();
    await new Promise(r => setTimeout(r, 400));
    const added = count();
    const undoBtn = [...document.querySelectorAll('.rail button')].find(b => (b.getAttribute('aria-label') || '') === 'Undo');
    undoBtn.click();
    await new Promise(r => setTimeout(r, 400));
    return { before, added, after: count() };
  `);
  if (Number(boardBtn) > 0 && undo.added === undo.before + 1 && undo.after === undo.before) {
    ok('undo reverses a change', `${undo.before} → ${undo.added} → ${undo.after} scenes`);
  } else {
    fail('undo reverses a change', `boardCards=${boardBtn} ${JSON.stringify(undo)}`);
  }

  // --- responsive layout does not overflow ---
  for (const [w, hgt, label] of [[390, 780, 'phone'], [820, 900, 'tablet'], [1440, 900, 'desktop']]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: w, height: hgt, deviceScaleFactor: 1, mobile: w < 500,
    });
    await sleep(320);
    const overflow = await cdp.eval(`
      return {
        doc: document.documentElement.scrollWidth,
        win: window.innerWidth,
      };
    `);
    if (overflow.doc <= overflow.win + 1) ok(`no horizontal overflow at ${label}`, `${overflow.doc}px ≤ ${overflow.win}px`);
    else fail(`no horizontal overflow at ${label}`, `${overflow.doc}px > ${overflow.win}px`);
  }
  await cdp.send('Emulation.clearDeviceMetricsOverride');

  // --- accessibility basics ---
  const a11y = await cdp.eval(`
    await new Promise(r => setTimeout(r, 200));
    const imgless = [...document.querySelectorAll('button')].filter(b => !b.textContent.trim() && !b.getAttribute('aria-label')).length;
    const inputsWithoutLabel = [...document.querySelectorAll('main input, main textarea, main select')]
      .filter(el => !el.getAttribute('aria-label') && !(el.id && document.querySelector('label[for="' + el.id + '"]')) && !el.closest('label'))
      .length;
    return { imgless, inputsWithoutLabel, h1: document.querySelectorAll('main h1').length, lang: document.documentElement.lang };
  `);
  if (a11y.imgless === 0 && a11y.h1 === 1 && a11y.lang === 'en') {
    ok('accessibility basics', `every button named, one h1, lang=${a11y.lang}`);
  } else {
    fail('accessibility basics', JSON.stringify(a11y));
  }
}

main();
