import { h, icon } from '../dom.js';
import { navigate } from '../router.js';
import { STEPS } from '../../methods/snowflake.js';
import { FD_STAGES } from '../../methods/distill.js';
import { VALUE_AXES } from '../../core/model.js';

export function guideView() {
  return h('div.view', null,
    h('header.view-head', null,
      h('span.eyebrow', null, 'Reference'),
      h('h1', null, 'One ladder, two directions'),
      h('p.measure', null,
        'Randy Ingermanson’s Snowflake Method builds a novel by repeated expansion: one sentence becomes '
        + 'a paragraph, the paragraph becomes a page, the page becomes a scene list, the scene list becomes '
        + 'a draft. Each rung is a lossless-enough summary of the one below it.')),

    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Why the reverse works'),
          h('p', null, 'The relationship between rungs is a fractal one — the same shape at every scale.'))),
      h('div.measure.stack', null,
        h('p.small', null,
          'If a novel really is a paragraph expanded, then any finished novel can be compressed back to that '
          + 'paragraph. Fractal Distillation does exactly that: it climbs the ladder upward, folding scenes into '
          + 'chapters, chapters into movements, movements into five sentences, and five sentences into one.'),
        h('p.small', null,
          'The payoff is the comparison at the top. The logline you set out to write and the logline your '
          + 'manuscript actually supports are rarely the same sentence. Where they differ, you have found either '
          + 'a drift to fix or a discovery to keep — and the diagnostics tell you which parts of the book are '
          + 'carrying which.'),
        h('p.small.muted', null,
          'The method is also called the backwards snowflake. Either name describes the same move: '
          + 'treat summary and expansion as inverse operations, then run the one you need.'))),

    h('div.grid-2', { style: { alignItems: 'start' } },
      h('section.card', null,
        h('span.eyebrow', null, '↓ Downward'),
        h('h3', null, 'Snowflake — the ten rungs'),
        h('ol.stack.stack--sm', { style: { margin: 0, paddingLeft: '1.2rem' } },
          STEPS.map((s) =>
            h('li', null,
              h('button.btn.btn--ghost.btn--sm', {
                style: { padding: 0, fontWeight: 650 },
                onclick: () => navigate('snowflake', s.id),
              }, s.title),
              h('p.tiny.muted', null, s.brief)))),
        h('button.btn.btn--primary', { onclick: () => navigate('snowflake') }, 'Open the ladder', icon('arrowDown'))),

      h('section.card', null,
        h('span.eyebrow', null, '↑ Upward'),
        h('h3', null, 'Fractal Distillation — the eight stages'),
        h('ol.stack.stack--sm', { style: { margin: 0, paddingLeft: '1.2rem' } },
          FD_STAGES.map((s) =>
            h('li', null,
              h('button.btn.btn--ghost.btn--sm', {
                style: { padding: 0, fontWeight: 650 },
                onclick: () => navigate('distill', s.id),
              }, s.title),
              h('p.tiny.muted', null, s.detail)))),
        h('button.btn.btn--primary', { onclick: () => navigate('distill') }, 'Open distillation', icon('arrowUp')))),

    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Value charge, and why scenes must turn'),
          h('p', null,
            'Every scene is measured on a value axis: it enters at one polarity and should leave at the other. '
            + 'A scene where the charge does not flip has not changed anything, which is why the diagnostics flag it.'))),
      h('div.table-wrap', null,
        h('table.grid', null,
          h('thead', null, h('tr', null, h('th', null, 'Axis'), h('th', null, 'Positive'), h('th', null, 'Negative'), h('th', null, 'Usual home'))),
          h('tbody', null, VALUE_AXES.map((a) =>
            h('tr', null,
              h('td', null, a.label),
              h('td', { style: { color: 'var(--pos)' } }, a.pos),
              h('td', { style: { color: 'var(--neg)' } }, a.neg),
              h('td.faint', null, a.genre))))))),

    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Keyboard'),
          h('p', null, 'Everything reachable without the mouse.'))),
      h('div.grid-2', null,
        shortcut('⌘K / Ctrl+K', 'Command palette — jump to any view, scene or character'),
        shortcut('/', 'Same palette, when not typing'),
        shortcut('⌘Z / Ctrl+Z', 'Undo the last change'),
        shortcut('⇧⌘Z', 'Redo'),
        shortcut('⌘S', 'Force a save now'),
        shortcut('Esc', 'Close a dialog'))),

    h('section.card', null,
      h('div.card-head', null, h('div', null, h('h3', null, 'Where your work lives'))),
      h('p.measure.small.muted', null,
        'Everything is stored in this browser’s local storage. Nothing is uploaded, and there is no account. '
        + 'That means clearing site data will delete your projects — export a JSON project file from the Library '
        + 'to back up or move between machines.'),
      h('button.btn', { onclick: () => navigate('library') }, icon('copy'), 'Open the library')),
  );
}

function shortcut(keys, description) {
  return h('div.row', { style: { alignItems: 'baseline' } },
    h('kbd', null, keys),
    h('span.small.muted', null, description));
}
