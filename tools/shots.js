#!/usr/bin/env node
// Screenshot the app across views, themes and widths. Same CDP approach as
// tools/smoke.js — no Playwright needed.
//
//   node tools/shots.js [outputDir]

import { spawn } from 'node:child_process';
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { existsSync } from 'node:fs';

const CHROME_CANDIDATES = [
  process.env.CHROME,
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);

const PORT = Number(process.env.PORT) || 4198;
const BASE = `http://127.0.0.1:${PORT}/`;
const OUT = resolve(process.argv[2] || 'screenshots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SHOTS = [
  { hash: '#/dashboard', name: 'dashboard', width: 1440, height: 1100 },
  { hash: '#/snowflake/paragraph', name: 'snowflake', width: 1440, height: 1100 },
  { hash: '#/distill/ingest', name: 'distill-ingest', width: 1440, height: 1100 },
  { hash: '#/distill/logline', name: 'distill-logline', width: 1440, height: 1100 },
  { hash: '#/scenes', name: 'scenes', width: 1440, height: 1000 },
  { hash: '#/analysis', name: 'analysis', width: 1440, height: 1400 },
  { hash: '#/forge', name: 'forge', width: 1440, height: 1200 },
  { hash: '#/characters', name: 'characters', width: 1440, height: 1100 },
  { hash: '#/guide', name: 'guide', width: 1440, height: 1200 },
  { hash: '#/library', name: 'library', width: 1440, height: 1000 },
  { hash: '#/dashboard', name: 'dashboard-phone', width: 390, height: 900 },
  { hash: '#/scenes', name: 'scenes-phone', width: 390, height: 900 },
];

const MANUSCRIPT = `Chapter One — The Erasure

Litiguh unrolled the last sheet and found the province gone. Not damaged. Removed. The ink had been lifted from the vellum with a solvent that left the surface faintly blue, the way old bruises go before they fade. She had seen that blue once before, on a chart her master burned.

Vance had signed the order, and Litiguh had counter-signed it without reading past the first clause. That was the part she would keep returning to. Not the erasure. The signature.

"You knew," said Vance.

"I signed it," Litiguh said. "That is not the same thing, and you know it is not."

Chapter Two — The Archive

The drowned archive kept its own hours. Litiguh went down at low tide with a lamp and a satchel of dry paper, and the water came up to her knees before she reached the second gallery.

Vance was already there, waiting beside a lamp that should not have been lit. He had the ledger open on a shelf above the waterline, and he was not reading it. He was waiting for her to see that he had it.

Litiguh counted the shelves twice. One was missing from the ledger entirely, and the gap in the numbering had been ruled over so carefully that it looked like a decision rather than an error.

Chapter Three — Low Water

By the third week Litiguh had copied enough of the ledger to prove the erasure twice over, once from the numbering and once from the tide tables that recorded which galleries had been dry in which decade.

Vance took the copies and burned them in the brazier by the sea gate, and the tide came in an hour early, which nobody had predicted and which meant the tables were wrong too.

Litiguh stood in the water to her waist and understood, finally, what the map had cost, and who had paid for it, and how long the account had been open.

Chapter Four — The Counter-Signature

Litiguh wrote her own name at the bottom of the last surviving chart, under the erasure, in the space where a witness signs.

Vance did not come. The archive stayed dry for the first time in a decade, and the province stayed gone, and the signature stayed where she had put it.
`;

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { resolve: res, reject: rej });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => { if (this.pending.delete(id)) rej(new Error(`timeout ${method}`)); }, 30000);
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expression} })()`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
}

async function fetchJSON(url, attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const r = await fetch(url);
      if (r.ok) return r.json();
    } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error(`unreachable: ${url}`);
}

async function main() {
  const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!chrome) { console.error('No Chromium found.'); process.exit(2); }

  await mkdir(OUT, { recursive: true });
  const server = spawn(process.execPath, ['tools/serve.js'], {
    env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore',
  });
  const profile = await mkdtemp(join(tmpdir(), 'litiguh-shots-'));
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--hide-scrollbars', '--force-device-scale-factor=1',
    '--remote-debugging-port=9334', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' });

  try {
    await fetchJSON('http://127.0.0.1:9334/json/version');
    const list = await fetchJSON('http://127.0.0.1:9334/json/list');
    const target = list.find((t) => t.type === 'page');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');

    await cdp.send('Page.navigate', { url: BASE });
    await sleep(1400);
    await seed(cdp);

    for (const theme of ['dark', 'light']) {
      for (const shot of SHOTS) {
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: shot.width, height: shot.height, deviceScaleFactor: 1, mobile: shot.width < 500,
        });
        await cdp.eval(`document.documentElement.dataset.theme = '${theme}'; window.location.hash = ${JSON.stringify(shot.hash)}; return true;`);
        await sleep(500);
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
        const file = join(OUT, `${theme}-${shot.name}.png`);
        await writeFile(file, Buffer.from(data, 'base64'));
        console.log(`  → ${file}`);
      }
    }
    ws.close();
  } finally {
    browser.kill('SIGKILL');
    server.kill('SIGKILL');
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

/** Build a realistic project so the screenshots show a populated app. */
async function seed(cdp) {
  await cdp.eval(`
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const create = [...document.querySelectorAll('button')].find(b => /Create a blank project/.test(b.textContent));
    if (create) create.click();
    await wait(400);

    window.location.hash = '#/snowflake/logline';
    await wait(350);
    const logline = document.querySelector('main textarea');
    logline.value = 'A disgraced cartographer must finish the map her master died drawing, but the last province was deliberately erased.';
    logline.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(250);
    return true;
  `);

  await cdp.eval(`window.location.hash = '#/distill/ingest'; return true;`);
  await sleep(400);
  await cdp.eval(`
    const ta = document.querySelector('main textarea');
    ta.value = ${JSON.stringify(MANUSCRIPT)};
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 400));
    const cut = [...document.querySelectorAll('main button')].find(b => /Cut into \\d+ scenes/.test(b.textContent));
    if (cut) cut.click();
    return true;
  `);
  await sleep(600);

  await cdp.eval(`window.location.hash = '#/distill/cast'; return true;`);
  await sleep(450);
  await cdp.eval(`
    const add = [...document.querySelectorAll('main button')].find(b => /Add top/.test(b.textContent));
    if (add) add.click();
    return true;
  `);
  await sleep(500);

  // Give the scenes POV, charges and titles so the board and charts look real.
  await cdp.eval(`window.location.hash = '#/scenes'; return true;`);
  await sleep(400);
  await cdp.eval(`
    const cards = [...document.querySelectorAll('.scene-card')];
    return cards.length;
  `);

  await cdp.eval(`
    // Fill the project title and target from the library view.
    window.location.hash = '#/library';
    await new Promise(r => setTimeout(r, 400));
    const inputs = [...document.querySelectorAll('main input')];
    const byLabel = (name) => [...document.querySelectorAll('main .field')]
      .find(f => (f.querySelector('label')?.textContent || '').trim() === name)?.querySelector('input');
    const title = byLabel('Title');
    if (title) { title.value = 'The Erasure of Litiguh'; title.dispatchEvent(new Event('input', { bubbles: true })); }
    const author = byLabel('Author');
    if (author) { author.value = 'B. Barkey'; author.dispatchEvent(new Event('input', { bubbles: true })); }
    const genre = byLabel('Genre');
    if (genre) { genre.value = 'Literary mystery'; genre.dispatchEvent(new Event('input', { bubbles: true })); }
    return true;
  `);
  await sleep(500);
}

main();
