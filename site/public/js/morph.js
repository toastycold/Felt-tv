// Redraw as little as possible. Games draw their screens by setting `el.innerHTML` to the whole
// screen every time anything changes. That used to throw away every card and button and build new
// ones, so cards flashed and animations replayed whenever anyone tapped anything.
//
// morphable(el) makes `el.innerHTML = html` patch the screen instead: elements that are the same stay
// exactly where they are, and only what actually changed is touched (a card's class, a score's text,
// a card that was played). A game needs no changes for this.
//
// To keep the old behavior where it matters:
// - Games add their button listeners again after every redraw. On an element that stayed, adding the
//   same listener again replaces the old one, so a tap never fires twice.
// - A <canvas> is always replaced, so a new drawing never starts with the last one on it.
// - Inputs take the value the game writes, unless someone is typing in that box right now.
// - <script> never runs from a redraw (as with innerHTML).

const roots = new Set();
const desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');

// Inside a morphable screen, adding the same listener (same code) to the same element again replaces
// the old one, like a fresh element would have had only the new one.
const addL = EventTarget.prototype.addEventListener;
const capOf = (o) => (typeof o === 'boolean' ? o : !!o?.capture);
EventTarget.prototype.addEventListener = function (type, fn, opts) {
  if (roots.size && fn && this instanceof Element) {
    for (const r of roots) {
      if (r === this || !r.contains(this)) continue;
      const list = (this.__felt_ls ||= []);
      const src = String(fn), cap = capOf(opts);
      const old = list.findIndex((x) => x.type === type && x.src === src && x.cap === cap);
      if (old >= 0) { this.removeEventListener(type, list[old].fn, cap); list.splice(old, 1); }
      list.push({ type, src, cap, fn });
      break;
    }
  }
  return addL.call(this, type, fn, opts);
};

const keyOf = (n) => (n.nodeType === 1 ? (n.id || n.getAttribute('data-key') || n.getAttribute('data-c') || n.getAttribute('data-card') || n.getAttribute('data-id') || n.getAttribute('data-tid') || null) : null);
const same = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.tagName === b.tagName && a.namespaceURI === b.namespaceURI));
const isField = (n) => n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.tagName === 'SELECT';

const roleOf = (n) => [...n.attributes].map((a) => a.name).filter((x) => x !== 'class' && x !== 'style').sort().join(' ');
function dropListeners(n) {
  for (const x of n.__felt_ls || []) n.removeEventListener(x.type, x.fn, x.cap);
  n.__felt_ls = [];
}
function patchAttrs(to, from) {
  // A button that now does something else (other data-* attributes) loses the old button's listeners,
  // so a tap never runs the old job too.
  if (to.nodeType === 1 && roleOf(to) !== roleOf(from)) {
    if (to.__felt_ls?.length) dropListeners(to);
    for (const h of ['onclick', 'onpointerdown', 'onpointerup', 'oninput', 'onchange', 'onkeydown']) if (to[h]) to[h] = null;
  }
  for (const { name } of [...to.attributes]) if (!from.hasAttribute(name)) to.removeAttribute(name);
  for (const { name, value } of [...from.attributes]) {
    let v = value;
    // Short-lived effect classes added by fly.js / drag.js stay until they finish.
    if (name === 'class') { const keep = [...to.classList].filter((c) => /^(fly-|fd-)/.test(c) && !` ${v} `.includes(` ${c} `)); if (keep.length) v = `${v} ${keep.join(' ')}`; }
    if (to.getAttribute(name) !== v) to.setAttribute(name, v);
  }
  if (isField(to) && to !== document.activeElement) {
    if (to.type === 'checkbox' || to.type === 'radio') to.checked = from.hasAttribute('checked');
    else if (to.tagName === 'TEXTAREA') { if (to.value !== from.value) to.value = from.value; }
    else if (to.tagName !== 'SELECT') { const v = from.getAttribute('value') ?? ''; if (to.value !== v) to.value = v; }
  }
}

function patchNode(to, from) {
  if (to.nodeType === 3 || to.nodeType === 8) { if (to.nodeValue !== from.nodeValue) to.nodeValue = from.nodeValue; return to; }
  if (to.tagName === 'CANVAS' || to.tagName === 'SCRIPT') { to.replaceWith(from); return from; }
  patchAttrs(to, from);
  if (to.tagName === 'TEXTAREA') return to;   // its text is its value, handled above
  patchChildren(to, from);
  if (to.tagName === 'SELECT' && to !== document.activeElement) {
    const sel = from.querySelector('option[selected]');
    to.value = sel ? sel.value : (to.options[0]?.value ?? '');
  }
  return to;
}

function patchChildren(to, from, top = false) {
  const keyed = new Map();
  for (const c of to.childNodes) { const k = keyOf(c); if (k) keyed.set(k, c); }
  let cur = to.firstChild;
  for (const want of [...from.childNodes]) {
    const k = keyOf(want);
    let match = null;
    if (k && keyed.has(k) && same(keyed.get(k), want)) match = keyed.get(k);
    else if (cur && same(cur, want) && !(keyOf(cur) && keyOf(cur) !== k)
      // A whole different screen (another class on the outer box) is built fresh, as before.
      && !(top && cur.nodeType === 1 && cur.getAttribute('class') !== want.getAttribute('class'))) match = cur;
    if (match) {
      if (k) keyed.delete(k);
      if (match !== cur) to.insertBefore(match, cur);
      const kept = patchNode(match, want);
      cur = kept.nextSibling;
    } else {
      to.insertBefore(want, cur);   // new: move the parsed node in
    }
  }
  while (cur) { const next = cur.nextSibling; cur.remove(); cur = next; }
}

const tpl = document.createElement('template');
export function morph(el, html) {
  el.__felt_gen = (el.__felt_gen || 0) + 1;   // a new drawing (drag.js checks this)
  if (!el.firstChild || !html) { desc.set.call(el, html); return; }
  tpl.innerHTML = String(html);
  patchChildren(el, tpl.content, true);
}

/** From now on, `el.innerHTML = html` patches instead of rebuilding. */
export function morphable(el) {
  if (!el || roots.has(el)) return el;
  roots.add(el);
  Object.defineProperty(el, 'innerHTML', {
    configurable: true,
    get() { return desc.get.call(this); },
    set(html) { morph(this, html); },
  });
  return el;
}
