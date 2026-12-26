// Skip-Bo drawing: cards, building piles, a player's stockpile and discard piles.
import { injectStyles, esc } from '../../js/ui.js';
import { color, WILD } from './rules.js';

/** A card. v: 1-12, 0 = Skip-Bo wild, null = empty spot. as: the number a wild stands for. */
export function card(v, { attr = '', cls = '', as = 0, count = 0 } = {}) {
  if (v == null) return `<button class="sk-card empty ${cls}" ${attr}>${count ? '' : ''}</button>`;
  const wild = v === WILD;
  return `<button class="sk-card ${color(v)} ${cls}" ${attr}>${wild ? `<b class="sk-w">SKIP<br>BO</b>${as ? `<small>${as}</small>` : ''}` : `<b>${v}</b><i>${v}</i>`}${count ? `<em>${count}</em>` : ''}</button>`;
}
export function buildHtml(s, { tap = false, hot = null } = {}) {
  return `<div class="sk-build">${s.build.map((pile, b) => {
    const top = pile[pile.length - 1];
    const v = top == null ? null : top < 0 ? WILD : top;
    return `<div class="sk-slot">${card(v, { attr: tap ? `data-to="${b}"` : '', cls: `${hot === b ? 'hot' : ''} ${tap ? 'target' : ''}`, as: top < 0 ? -top : 0 })}<small>${pile.length ? `next: ${pile.length + 1}` : 'start with 1'}</small></div>`;
  }).join('')}</div>`;
}
/** A player's stockpile top + 4 discard piles (tops, with the cards under peeking out). */
export function areaHtml(s, id, { tapStock = false, tapDisc = false, sel = null, discTarget = false } = {}) {
  const st = s.stock[id] || { n: 0, top: null };
  return `<div class="sk-area"><div class="sk-stock">${card(st.top, { attr: tapStock && st.top != null ? 'data-src="stock"' : '', cls: sel?.from === 'stock' ? 'sel' : '', count: st.n })}<small>Stock: ${st.n}</small></div>
    <div class="sk-discs">${(s.discards[id] || []).map((d, i) => `<div class="sk-disc">${d.slice(-4, -1).map((v) => `<span class="sk-under ${color(v)}">${v === WILD ? 'S' : v}</span>`).join('')}${card(d.length ? d[d.length - 1] : null, { attr: discTarget ? `data-pile="${i}"` : tapDisc && d.length ? `data-src="disc" data-i="${i}"` : '', cls: `${sel?.from === 'disc' && sel.i === i ? 'sel' : ''} ${discTarget ? 'target' : ''}` })}</div>`).join('')}</div></div>`;
}
export function setupHtml(s, boss) {
  const b = (n, sub) => `<button class="sk-opt ${s.stockSize === n ? 'on' : ''}" data-stock="${n}" ${boss ? '' : 'disabled'}><b>${n} card stockpile</b><small>${sub}</small></button>`;
  return `<div class="sk-setup"><h2>Skip-Bo</h2><p class="sk-note">Be the first to play every card in your stockpile.</p>
    <div class="sk-row">${b(10, 'Quick')}${b(20, 'Medium')}${b(30, 'The real game (20 with 5-6 players)')}</div>
    ${boss ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="sk-note">The host is picking…</p>'}</div>`;
}
export function wireSetup(root, send) {
  root.querySelectorAll('[data-stock]').forEach((x) => (x.onclick = () => send('game:set', { stock: Number(x.dataset.stock) })));
  root.querySelector('[data-begin]')?.addEventListener('click', () => send('game:begin'));
}
export { esc };
export function skStyles() {
  injectStyles('skip-bo', `
    .sk-card { position: relative; width: var(--cw, 3.6rem); aspect-ratio: .68; border-radius: .45rem; border: 0; padding: 0; background: #fffdf6; box-shadow: 0 2px 0 rgba(0,0,0,.25), 0 3px 6px rgba(0,0,0,.3); display: grid; place-items: center; font: 900 calc(var(--cw, 3.6rem) * .5) var(--display, system-ui); cursor: default; flex: none; }
    .sk-card b { color: var(--k); text-shadow: 0 1px 0 rgba(0,0,0,.15); }
    .sk-card i { position: absolute; top: 4%; left: 8%; font: 800 calc(var(--cw, 3.6rem) * .2) system-ui; font-style: normal; color: var(--k); }
    .sk-card.blue { --k: #1f5fbf; } .sk-card.green { --k: #1e8a3a; } .sk-card.red { --k: #c62828; }
    .sk-card.wild { background: linear-gradient(135deg, #ff9f1c, #e5383b); } .sk-card.wild .sk-w { color: #fff; font-size: calc(var(--cw, 3.6rem) * .2); line-height: 1.05; text-align: center; letter-spacing: .04em; }
    .sk-card.wild small { position: absolute; bottom: 4%; right: 8%; color: #fff; font-size: calc(var(--cw, 3.6rem) * .22); }
    .sk-card.empty { background: rgba(0,0,0,.18); box-shadow: inset 0 0 0 2px rgba(255,255,255,.25); }
    .sk-card em { position: absolute; bottom: -.4rem; right: -.4rem; font: 800 .7rem system-ui; font-style: normal; background: #222; color: #fff; border-radius: 99px; padding: .1rem .35rem; }
    .sk-card[data-src], .sk-card[data-to], .sk-card[data-pile], .sk-card[data-h] { cursor: pointer; }
    .sk-card.sel { transform: translateY(-10%); box-shadow: 0 0 0 3px #ffe27a, 0 6px 10px rgba(0,0,0,.4); }
    .sk-card.target { box-shadow: 0 0 0 3px rgba(255,226,122,.85), 0 3px 6px rgba(0,0,0,.3); }
    .sk-card.dim { opacity: .45; }
    .sk-card.hot { animation: sk-pop .45s ease-out; } @keyframes sk-pop { from { transform: scale(1.3); } }
    .sk-build { display: flex; gap: .6rem; justify-content: center; }
    .sk-slot { display: grid; gap: .2rem; justify-items: center; font-size: .72rem; opacity: .95; }
    .sk-area { display: flex; gap: .6rem; align-items: flex-end; justify-content: center; }
    .sk-stock { display: grid; gap: .15rem; justify-items: center; font-size: .7rem; font-weight: 700; padding-right: .5rem; border-right: 2px dashed rgba(255,255,255,.25); }
    .sk-discs { display: flex; gap: .35rem; }
    .sk-disc { display: grid; justify-items: center; }
    .sk-under { display: block; width: calc(var(--cw, 3.6rem) * .9); height: .55rem; margin-bottom: -2px; border-radius: 4px 4px 0 0; background: #fffdf6; font: 800 .5rem/0.6rem system-ui; text-align: right; padding-right: 3px; box-sizing: border-box; box-shadow: 0 -1px 2px rgba(0,0,0,.2); }
    .sk-under.blue { color: #1f5fbf; } .sk-under.green { color: #1e8a3a; } .sk-under.red { color: #c62828; } .sk-under.wild { background: #ff9f1c; color: #fff; }
    .sk-hand { display: flex; gap: .35rem; justify-content: center; flex-wrap: wrap; }
    .sk-setup { display: flex; flex-direction: column; gap: .7rem; align-items: center; text-align: center; padding: .5rem; }
    .sk-setup h2 { margin: 0; font: 900 clamp(1.6rem, 5vh, 2.6rem) var(--display); color: #ff9f1c; }
    .sk-row { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
    .sk-opt { display: grid; gap: .1rem; padding: .45rem .9rem; border-radius: 14px; border: 2px solid rgba(255,255,255,.3); background: rgba(0,0,0,.25); color: inherit; font: inherit; cursor: pointer; }
    .sk-opt small { opacity: .8; font-size: .75rem; } .sk-opt.on { border-color: var(--gold); background: rgba(242,194,48,.25); } .sk-opt:focus { outline: 3px solid var(--gold); outline-offset: 2px; }
    .sk-note { opacity: .85; margin: 0; }
    .sk-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .sk-tv { display: grid; grid-template-rows: auto 1fr; gap: .8rem; height: calc(100vh - 120px); --cw: clamp(2.6rem, 7.5vh, 5rem); }
    .sk-center { display: flex; flex-direction: column; align-items: center; gap: .4rem; }
    .sk-players { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: .6rem; align-content: start; --cw: clamp(2rem, 5.5vh, 3.6rem); }
    .sk-p { background: rgba(0,0,0,.22); border-radius: 14px; padding: .5rem; display: grid; gap: .35rem; justify-items: center; }
    .sk-p.now { box-shadow: inset 0 0 0 3px #ffe27a; }
    .sk-p h3 { margin: 0; font-size: 1rem; }
    .sk-phone { display: flex; flex-direction: column; gap: .55rem; text-align: center; --cw: clamp(2.6rem, 15vw, 3.8rem); }
    .sk-others { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; font-size: .78rem; }
    .sk-others span { background: rgba(0,0,0,.25); border-radius: 99px; padding: .15rem .55rem; } .sk-others span.now { box-shadow: inset 0 0 0 2px #ffe27a; }
  `);
}
