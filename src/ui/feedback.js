// Toasts, modals, and confirmation dialogs.

import { h, clear, icon } from './dom.js';

const toastRegion = () => document.getElementById('toast-region');
const modalRegion = () => document.getElementById('modal-region');

let lastFocused = null;

export function toast(message, { kind = 'info', duration = 3600 } = {}) {
  const region = toastRegion();
  if (!region) return;
  const node = h('div.toast', { dataset: { kind } },
    kind === 'success' ? icon('check') : kind === 'error' ? icon('x') : null,
    h('span', null, message));
  region.appendChild(node);
  const remove = () => node.remove();
  setTimeout(() => {
    node.style.transition = 'opacity 200ms, transform 200ms';
    node.style.opacity = '0';
    node.style.transform = 'translateY(6px)';
    setTimeout(remove, 220);
  }, duration);
}

/** Close whatever modal is open. */
export function closeModal() {
  const region = modalRegion();
  if (!region) return;
  clear(region);
  region.hidden = true;
  document.body.style.removeProperty('overflow');
  if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
  lastFocused = null;
}

export function isModalOpen() {
  const region = modalRegion();
  return region ? !region.hidden : false;
}

/**
 * Open a modal. `render(close)` returns the modal body element.
 */
export function openModal(render, { labelledBy } = {}) {
  const region = modalRegion();
  if (!region) return;
  lastFocused = document.activeElement;
  clear(region);
  region.hidden = false;
  document.body.style.overflow = 'hidden';

  const content = render(closeModal);
  const wrapper = h('div', {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': labelledBy || null,
    onkeydown: (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeModal();
      } else if (e.key === 'Tab') {
        trapFocus(e, wrapper);
      }
    },
  }, content);

  region.appendChild(wrapper);
  region.onclick = (e) => {
    if (e.target === region) closeModal();
  };

  const focusable = firstFocusable(wrapper);
  if (focusable) focusable.focus();
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function firstFocusable(root) {
  return root.querySelector(FOCUSABLE);
}

function trapFocus(event, root) {
  const items = [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Standard modal chrome. */
export function modalShell({ title, body, footer, close }) {
  const id = `m_${Math.random().toString(36).slice(2, 8)}`;
  return h('div.modal', null,
    h('div.modal-head', null,
      h('h3', { id }, title),
      h('button.btn.btn--ghost.btn--sm', { onclick: close, 'aria-label': 'Close' }, icon('x'))),
    h('div.modal-body', null, body),
    footer ? h('div.modal-foot', null, footer) : null);
}

/** Promise-based confirm. Resolves true/false. */
export function confirmDialog({ title, body, confirmLabel = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    openModal((close) => {
      const finish = (value) => {
        close();
        resolve(value);
      };
      return modalShell({
        title,
        close: () => finish(false),
        body: h('p.measure', null, body),
        footer: [
          h('button.btn', { onclick: () => finish(false) }, 'Cancel'),
          h('button.btn', {
            class: danger ? 'btn--danger' : 'btn--primary',
            onclick: () => finish(true),
          }, confirmLabel),
        ],
      });
    });
  });
}

/** Promise-based single-value prompt. Resolves string or null. */
export function promptDialog({ title, label, value = '', placeholder = '', confirmLabel = 'Save', multiline = false }) {
  return new Promise((resolve) => {
    openModal((close) => {
      let current = value;
      const finish = (v) => {
        close();
        resolve(v);
      };
      const control = multiline
        ? h('textarea.textarea.textarea--tall', {
          placeholder,
          oninput: (e) => { current = e.target.value; },
        }, value)
        : h('input.input', {
          value,
          placeholder,
          oninput: (e) => { current = e.target.value; },
          onkeydown: (e) => { if (e.key === 'Enter') finish(current); },
        });

      return modalShell({
        title,
        close: () => finish(null),
        body: h('div.field', null, label ? h('span.label', null, label) : null, control),
        footer: [
          h('button.btn', { onclick: () => finish(null) }, 'Cancel'),
          h('button.btn.btn--primary', { onclick: () => finish(current) }, confirmLabel),
        ],
      });
    });
  });
}
