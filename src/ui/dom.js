// A ~100-line hyperscript. Real DOM nodes, no virtual DOM, no dependencies.
// Views return elements; the router swaps them in.

const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set([
  'svg', 'g', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon',
  'text', 'defs', 'linearGradient', 'stop', 'title', 'tspan', 'ellipse',
]);

/**
 * h('div.card', { onclick }, child, [children])
 * Tag supports `tag.class.class#id` shorthand.
 */
export function h(spec, props = null, ...children) {
  const { tag, classes, id } = parseSpec(spec);
  const el = SVG_TAGS.has(tag)
    ? document.createElementNS(SVG_NS, tag)
    : document.createElement(tag);

  if (classes.length) el.setAttribute('class', classes.join(' '));
  if (id) el.id = id;

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === 'class' || key === 'className') {
        const merged = [...classes, ...String(value).split(/\s+/)].filter(Boolean);
        el.setAttribute('class', merged.join(' '));
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(el.style, value);
      } else if (key === 'dataset') {
        for (const [d, v] of Object.entries(value)) {
          if (v != null) el.dataset[d] = String(v);
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key === 'html') {
        el.innerHTML = value; // only ever called with app-generated markup
      } else if (key === 'ref' && typeof value === 'function') {
        value(el);
      } else if (value === true) {
        el.setAttribute(key, '');
      } else {
        el.setAttribute(key, String(value));
      }
    }
  }

  append(el, children);
  return el;
}

function parseSpec(spec) {
  if (typeof spec !== 'string') return { tag: 'div', classes: [], id: '' };
  const [head, ...rest] = spec.split('#');
  const parts = head.split('.');
  return { tag: parts[0] || 'div', classes: parts.slice(1), id: rest.join('#') };
}

function append(parent, children) {
  for (const child of children) {
    if (child == null || child === false || child === true) continue;
    if (Array.isArray(child)) {
      append(parent, child);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

export function frag(...children) {
  const f = document.createDocumentFragment();
  append(f, children);
  return f;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

export function mount(container, node) {
  clear(container);
  container.appendChild(node);
  return container;
}

/* ------------------------------------------------------------------ */
/* Icons — 20px Feather-style strokes, inlined                         */
/* ------------------------------------------------------------------ */

const PATHS = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5',
  snowflake: 'M12 2v20M4 6l16 12M20 6 4 18M12 6l3-2M12 6 9 4M12 18l3 2M12 18l-2.5 2',
  users: 'M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-2a4 4 0 0 0-3-3.9M16 2.1a4 4 0 0 1 0 7.8',
  layers: 'm12 2 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 17l9 5 9-5',
  activity: 'M3 12h4l3 8 4-16 3 8h4',
  flask: 'M9 2v6.5L4 19a2 2 0 0 0 1.8 3h12.4A2 2 0 0 0 20 19l-5-10.5V2M8 2h8M7.5 14h9',
  download: 'M12 3v12m0 0 4-4m-4 4-4-4M4 19h16',
  book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22V4.5ZM8 7h8M8 11h6',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  check: 'm4 12 5 5L20 6',
  x: 'M6 6l12 12M18 6 6 18',
  arrowUp: 'M12 20V4m0 0-6 6m6-6 6 6',
  arrowDown: 'M12 4v16m0 0 6-6m-6 6-6-6',
  chevronRight: 'm9 5 7 7-7 7',
  edit: 'M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3ZM14 6l4 4',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-4',
  redo: 'm15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h4',
  upload: 'M12 15V3m0 0L8 7m4-4 4 4M4 19h16',
  scissors: 'M6 4v10a3 3 0 1 0 0 6 3 3 0 0 0 0-6M18 4v10a3 3 0 1 1 0 6 3 3 0 0 1 0-6M6 14l12-10M18 14 6 4',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H1a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 2.6 7a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H7a1.7 1.7 0 0 0 1-1.5V1a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V7a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
};

export function icon(name, props = {}) {
  const d = PATHS[name] || PATHS.chevronRight;
  return h(
    'svg.icon',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
      ...props,
    },
    h('path', { d }),
  );
}

/* ------------------------------------------------------------------ */
/* Field builders                                                      */
/* ------------------------------------------------------------------ */

export function textField({ label, value = '', hint, placeholder, onInput, rows, prose, tall, ...rest }) {
  const id = `f_${Math.random().toString(36).slice(2, 8)}`;
  const control = rows
    ? h('textarea', {
      id,
      class: `textarea${prose ? ' textarea--prose' : ''}${tall ? ' textarea--tall' : ''}`,
      rows: String(rows),
      placeholder: placeholder || '',
      oninput: (e) => onInput?.(e.target.value, e),
      ...rest,
    }, value || '')
    : h('input.input', {
      id,
      type: 'text',
      value: value || '',
      placeholder: placeholder || '',
      oninput: (e) => onInput?.(e.target.value, e),
      ...rest,
    });

  return h('div.field', null,
    label ? h('label', { for: id }, label) : null,
    control,
    hint ? h('p.field-hint', null, hint) : null);
}

export function selectField({ label, value, options, onChange, hint, ...rest }) {
  const id = `s_${Math.random().toString(36).slice(2, 8)}`;
  return h('div.field', null,
    label ? h('label', { for: id }, label) : null,
    h('select.select', {
      id,
      onchange: (e) => onChange?.(e.target.value, e),
      ...rest,
    }, options.map((opt) => h('option', {
      value: opt.value,
      selected: String(opt.value) === String(value ?? ''),
    }, opt.label))),
    hint ? h('p.field-hint', null, hint) : null);
}

export function meterBar(percent, label) {
  return h('div.stack.stack--sm', null,
    label ? h('div.row.row--between', null,
      h('span.tiny.muted', null, label),
      h('span.tiny.mono.muted', null, `${percent}%`)) : null,
    h('div.meter', { role: 'progressbar', 'aria-valuenow': String(percent), 'aria-valuemin': '0', 'aria-valuemax': '100' },
      h('i', { style: { width: `${percent}%` } })));
}

export function stat(label, value, note) {
  return h('div.stat', null,
    h('span.stat-label', null, label),
    h('span.stat-value', null, value),
    note ? h('span.stat-note', null, note) : null);
}

export function empty(mark, title, body, action) {
  return h('div.empty', null,
    h('div.empty-mark', { 'aria-hidden': 'true' }, mark),
    h('h3', null, title),
    body ? h('p', null, body) : null,
    action || null);
}
