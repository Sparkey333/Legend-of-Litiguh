// Keystroke-safe live updates.
//
// Re-rendering a whole view while someone is typing destroys the caret. Text
// fields therefore commit with `{ silent: true }` (persisted, no re-render) and
// then call `pingLive()`. Each view registers a hook that refreshes only the
// derived widgets — progress meters, counters, charts — leaving inputs alone.

let hook = null;
let pending = null;

export function setLiveHook(fn) {
  hook = fn;
}

export function clearLiveHook() {
  hook = null;
  if (pending) {
    cancelAnimationFrame(pending);
    pending = null;
  }
}

export function pingLive() {
  if (!hook || pending) return;
  pending = requestAnimationFrame(() => {
    pending = null;
    try {
      hook();
    } catch (err) {
      console.error('live refresh failed', err);
    }
  });
}

/**
 * Helper for views: keep a slot that can be re-rendered in place.
 * `slot.node` is the element to mount; `slot.refresh()` swaps its contents.
 */
export function makeSlot(render, tag = 'div') {
  const node = document.createElement(tag);
  const refresh = () => {
    const next = render();
    node.replaceChildren(...(next ? [next] : []));
  };
  refresh();
  return { node, refresh };
}
