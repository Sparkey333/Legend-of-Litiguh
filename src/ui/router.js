// Hash router. Routes look like #/scenes or #/scenes/scn_abc.

const routes = new Map();
let notFound = null;
let onNavigate = null;
let current = { name: '', param: '' };

export function defineRoute(name, render) {
  routes.set(name, render);
}

export function setNotFound(render) {
  notFound = render;
}

export function setNavigateHook(fn) {
  onNavigate = fn;
}

export function parseHash(hash = window.location.hash) {
  const raw = String(hash || '').replace(/^#\/?/, '');
  const [name = '', param = ''] = raw.split('/');
  return { name: decodeURIComponent(name), param: decodeURIComponent(param) };
}

export function currentRoute() {
  return current;
}

export function navigate(name, param) {
  const target = param ? `#/${name}/${encodeURIComponent(param)}` : `#/${name}`;
  if (window.location.hash === target) {
    resolve();
  } else {
    window.location.hash = target;
  }
}

export function resolve() {
  const parsed = parseHash();
  const name = parsed.name || 'dashboard';
  current = { name, param: parsed.param };
  const render = routes.get(name) || notFound;
  onNavigate?.(current, render);
}

export function start() {
  window.addEventListener('hashchange', resolve);
  resolve();
}
