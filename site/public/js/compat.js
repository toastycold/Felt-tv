// Fills in a few newer browser features that older TV browsers (Samsung's Tizen, older Android TV
// web views) don't have yet, so games run the same everywhere. Loaded first, as a plain script.
// Samsung TVs lay pages out at the full 1920 pixels, so everything looked tiny ("way zoomed out").
// Lay out at 1280 like the other TV apps, scaled up to fill the screen. If the TV ignores that,
// zoom the page instead.
(function () {
  if (!/Tizen|SMART-TV/i.test(navigator.userAgent)) return;
  var W = 1280, m = document.querySelector('meta[name=viewport]');
  if (!m) { m = document.createElement('meta'); m.name = 'viewport'; (document.head || document.documentElement).appendChild(m); }
  m.content = 'width=' + W + ', user-scalable=no';
  var fit = function () {
    var w = window.innerWidth;
    if (w > W * 1.15) { document.documentElement.style.zoom = (w / W).toFixed(3); document.documentElement.classList.add('tv-zoomed'); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fit); else fit();
})();

(function () {
  var def = function (obj, name, fn) { if (obj && !obj[name]) Object.defineProperty(obj, name, { value: fn, writable: true, configurable: true }); };
  // Canvas rounded rectangles (Chrome 99). Supports one radius or [radius] like most of our games use.
  var rr = function (x, y, w, h, r) {
    if (Array.isArray(r)) r = r[0] || 0;
    if (r && typeof r === 'object') r = r.x || 0;
    r = Math.max(0, Math.min(+r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
  if (typeof CanvasRenderingContext2D !== 'undefined') def(CanvasRenderingContext2D.prototype, 'roundRect', rr);
  if (typeof OffscreenCanvasRenderingContext2D !== 'undefined') def(OffscreenCanvasRenderingContext2D.prototype, 'roundRect', rr);
  if (typeof Path2D !== 'undefined') def(Path2D.prototype, 'roundRect', rr);
  // Array/string .at() (Chrome 92)
  var at = function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return i < 0 || i >= this.length ? undefined : this[i]; };
  def(Array.prototype, 'at', at);
  def(String.prototype, 'at', function (i) { var s = String(this); i = Math.trunc(i) || 0; if (i < 0) i += s.length; return s.charAt(i) || undefined; });
  if (typeof Int8Array !== 'undefined') def(Object.getPrototypeOf(Int8Array.prototype), 'at', at);
  def(Array.prototype, 'findLast', function (f, t) { for (var i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return this[i]; });
  def(Array.prototype, 'findLastIndex', function (f, t) { for (var i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return i; return -1; });
  def(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  def(String.prototype, 'replaceAll', function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(typeof b === 'function' ? b(a) : b); });
  if (typeof Element !== 'undefined') def(Element.prototype, 'replaceChildren', function () { while (this.firstChild) this.removeChild(this.firstChild); this.append.apply(this, arguments); });
  if (typeof window !== 'undefined' && !window.structuredClone) window.structuredClone = function (v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
})();
