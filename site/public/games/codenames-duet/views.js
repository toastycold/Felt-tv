// Codenames Duet: TV board and phone screens.
import { esc, nameOf, injectStyles } from '../../js/ui.js';
import { TURNS } from './engine.js';

const art = (f) => new URL(`./art/${f}.webp`, import.meta.url).href;
const SIDE_COLOR = { A: '#e8913a', B: '#3fb6a8' };
const agentPic = (i) => art(`agent${(i % 3) + 1}`);

function styles() {
  injectStyles('duet', `
    .du { --g: #3f8f4e; --g2: #2c6b38; --cream: #f2ead3; --ink2: #1f231c; }
    body:has(.du-tv) { background: radial-gradient(ellipse at 50% 30%, #23402b, #111a13 75%); }
    .du-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 1rem; margin-bottom: .7rem; color: var(--cream); }
    .du-tokens { display: flex; gap: .3rem; flex-wrap: wrap; }
    .du-tokens i { width: clamp(16px, 2.6vh, 26px); aspect-ratio: 1; border-radius: 50%; background: #e9c46a; box-shadow: inset 0 -3px 0 rgba(0,0,0,.25); }
    .du-tokens i.used { background: rgba(255,255,255,.12); box-shadow: none; }
    .du-found { text-align: right; font: 800 clamp(1.4rem, 4vh, 2.4rem) var(--display); }
    .du-found small { display: block; font: 600 .9rem var(--body); opacity: .8; }
    .du-mid { text-align: center; }
    .du-mid .who { font: 700 clamp(.95rem, 2.2vh, 1.2rem) var(--body); opacity: .9; }
    .du-clue { font: 800 clamp(1.6rem, 5vh, 2.8rem)/1.1 var(--display); letter-spacing: .03em; }
    .du-clue .n { display: inline-grid; place-items: center; min-width: 1.4em; margin-left: .3em; border-radius: 10px; background: #e9c46a; color: var(--ink2); }
    .du-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: clamp(.35rem, 1vh, .7rem); }
    .du-card { position: relative; border-radius: 10px; border: 0; background: var(--cream); color: var(--ink2); font: 800 clamp(.8rem, 2.3vh, 1.35rem) var(--body);
      text-transform: uppercase; letter-spacing: .03em; display: grid; place-items: center; text-align: center; box-shadow: 0 3px 0 #b9ad8a; overflow: hidden; padding: .3rem; }
    .du-tv .du-card { height: calc((100vh - 15rem) / 5); }
    .du-card .w { position: relative; z-index: 2; }
    .du-card.found { background: var(--g) center 22% / cover; color: #fff; box-shadow: 0 3px 0 var(--g2); }
    .du-card.found::before { content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0; background: linear-gradient(to bottom, transparent 40%, rgba(0,0,0,.75)); z-index: 1; }
    .du-card.found .w { align-self: end; text-shadow: 0 2px 4px #000; }
    .du-card.found.pop { animation: du-pop .6s cubic-bezier(.2,.9,.3,1.3); }
    @keyframes du-pop { from { transform: scale(.6) rotate(-6deg); } }
    .du-card.dead { background: #8f876f; color: #f2ead3; }
    .du-card .bys { position: absolute; bottom: 4px; z-index: 3; width: 32%; max-width: 46px; aspect-ratio: 1; border-radius: 50%; background: #f2ead3 center / cover; box-shadow: 0 0 0 3px var(--c); }
    .du-card .bys.A { left: 4px; } .du-card .bys.B { right: 4px; }
    .du-card.x { background: #111 center / cover; color: #fff; }
    .du-key { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; grid-template-columns: 1fr 1fr; z-index: 0; opacity: .9; }
    .du-key i.G { background: #4fa85e; } .du-key i.X { background: #111; } .du-key i.N { background: #d8ceb0; }
    .du-over .du-card .w { background: rgba(255,255,255,.8); color: #111; padding: 0 .3rem; border-radius: 6px; }
    .du-log { list-style: none; padding: 0; margin: .6rem 0 0; display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; color: var(--cream); font: 600 .9rem var(--body); }
    .du-log li { background: rgba(0,0,0,.35); padding: .25rem .6rem; border-radius: 8px; }
    .du-sides { display: flex; gap: .8rem; justify-content: center; margin-top: .4rem; font: 700 .95rem var(--body); }
    .du-sides span { padding: .15rem .6rem; border-radius: 999px; color: #1f231c; }
    .du-banner { position: fixed; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; z-index: 30; background: rgba(0,0,0,.6); color: var(--cream); text-align: center; pointer-events: none; }
    .du-banner > div { pointer-events: auto; }

    /* phone */
    .du-phone .du-grid { gap: .3rem; }
    .du-phone .du-card { min-height: 3.3rem; font-size: .68rem; letter-spacing: 0; padding: .15rem; }
    .du-phone .du-card.mykey-G { box-shadow: inset 0 0 0 3px #3f8f4e, 0 3px 0 #b9ad8a; }
    .du-phone .du-card.mykey-X { box-shadow: inset 0 0 0 3px #111, 0 3px 0 #b9ad8a; }
    .du-phone .du-card.mykey-X::after { content: '☠'; position: absolute; top: 1px; right: 3px; font-size: .7rem; z-index: 3; }
    .du-phone .du-card.sel { outline: 4px solid #e9c46a; transform: scale(1.04); z-index: 4; }
    .du-phone .du-card.found { background-image: none !important; }
    .du-phone .du-card .bys { width: 14px; }
    .du-phone h2 { text-align: center; font: 800 1.4rem var(--display); margin: .2rem 0; }
    .du-phone .hint { text-align: center; font: 600 .9rem var(--body); margin: .2rem 0 .6rem; }
    .du-form { display: grid; grid-template-columns: 1fr 4.5rem; gap: .5rem; margin-bottom: .8rem; }
    .du-form input, .du-form select { font: 700 1.2rem var(--body); padding: .6rem; border-radius: 10px; border: 2px solid var(--card-edge, #ccc); background: var(--card, #fff); color: var(--ink, #222); }
    .du-form button { grid-column: 1 / -1; }
    .du-err { color: #ffb37a; text-align: center; font-weight: 800; min-height: 1.1rem; }
    .du-acts { display: flex; gap: .5rem; justify-content: center; margin-top: .8rem; flex-wrap: wrap; }
  `);
}

const sideNames = (s, side, players, me) => s.sides[side].map((id) => (id === me ? 'You' : esc(nameOf(id, players)))).join(' & ');

function cardInner(s, i, { tv }) {
  const found = s.found.includes(i);
  const bys = (s.neutral[i] || []).map((side) => `<span class="bys ${side}" style="--c:${SIDE_COLOR[side]};background-image:url(${art('bystander')})"></span>`).join('');
  return { found, html: `${s.revealKey && s.phase === 'over' && !found && tv ? `<div class="du-key"><i class="${s.revealKey.A[i]}"></i><i class="${s.revealKey.B[i]}"></i></div>` : ''}<span class="w">${esc(s.words[i])}</span>${bys}` };
}

let lastPickK = 0;
export function renderBoard(el, { state: s, players, sendAction }) {
  styles();
  if (!s.words?.length || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const fresh = s.lastPick && s.lastPick.k !== lastPickK ? s.lastPick : null; lastPickK = s.lastPick?.k || 0;
  const total = TURNS[s.mode] || 9;
  const tokens = Array.from({ length: total }, (_, i) => `<i class="${i < total - s.tokens ? 'used' : ''}"></i>`).join('');
  const gName = sideNames(s, s.giver, players), oName = sideNames(s, s.giver === 'A' ? 'B' : 'A', players);
  let mid;
  if (s.phase === 'over') mid = `<div class="du-clue">${s.win ? 'Mission complete! 🎉' : 'Mission failed'}</div><div class="who">${esc(s.reason)}</div>`;
  else if (s.phase === 'sudden') mid = '<div class="du-clue">Sudden death!</div><div class="who">No more clues. Tap agents for your partner. One miss loses.</div>';
  else if (s.phase === 'clue') mid = `<div class="who">${gName} ${s.sides[s.giver].length > 1 ? 'are' : 'is'} thinking of a clue…</div><div class="du-clue">🤫</div>`;
  else mid = `<div class="who">${oName} guessing · clue from ${gName}</div><div class="du-clue">${esc(s.clue.word)}<span class="n">${s.clue.number}</span></div>`;

  const cards = s.words.map((w, i) => {
    const { found, html } = cardInner(s, i, { tv: true });
    const dead = (s.neutral[i] || []).length === 2;
    const isX = s.phase === 'over' && !s.win && fresh?.i === i && fresh.what === 'X';
    return `<div class="du-card ${found ? 'found' : ''} ${dead ? 'dead' : ''} ${isX ? 'x' : ''} ${found && fresh?.i === i ? 'pop' : ''}" style="${found ? `background-image:url(${agentPic(i)})` : isX ? `background-image:url(${art('assassin')})` : ''}">${html}</div>`;
  }).join('');

  el.innerHTML = `<div class="du du-tv ${s.phase === 'over' ? 'du-over' : ''}">
    <div class="du-head"><div><div class="du-tokens">${tokens}</div><div class="du-sides"><span style="background:${SIDE_COLOR.A}">${sideNames(s, 'A', players)}</span><span style="background:${SIDE_COLOR.B}">${sideNames(s, 'B', players)}</span></div></div>
      <div class="du-mid">${mid}</div><div class="du-found">${s.found.length} / 15<small>agents found · ${s.tokens} turn${s.tokens === 1 ? '' : 's'} left</small></div></div>
    <div class="du-grid">${cards}</div>
    <ul class="du-log">${s.log.slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    ${s.phase === 'over' ? '<div class="du-acts"><button class="btn btn-primary btn-big" id="du-again">Play again</button></div>' : ''}
    ${s.phase === 'clue' && s.turnN === 0 ? `<div class="du-acts"><button class="btn btn-ghost small" id="du-mode">${s.mode === 'easy' ? 'Easier: 11 turns (tap for 9)' : 'Normal: 9 turns (tap for 11)'}</button></div>` : ''}</div>`;
  el.querySelector('#du-again')?.addEventListener('click', () => sendAction('game:again'));
  el.querySelector('#du-mode')?.addEventListener('click', () => sendAction('game:mode', { mode: s.mode === 'easy' ? 'normal' : 'easy' }));
}

let ui = { key: '', sel: -1, word: '', num: 1 };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  styles();
  if (!s.words?.length || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  const side = priv.side, key = priv.key || '';
  const isVip = players[0]?.id === me;
  if (!side) { el.innerHTML = '<div class="du du-phone"><h2>Watching</h2><p class="hint">Follow along on the TV.</p></div>'; return; }
  const k = `${s.phase}|${s.turnN}|${s.found.length}`;
  if (ui.key !== k) ui = { ...ui, key: k, sel: -1 };
  const other = side === 'A' ? 'B' : 'A';
  const iGive = s.phase === 'clue' && s.giver === side;
  const iGuess = (s.phase === 'guess' && s.giver === other) || s.phase === 'sudden';
  const partner = sideNames(s, other, players, me);

  let top = '', form = '', acts = '';
  if (s.phase === 'over') {
    top = `<h2>${s.win ? 'Mission complete! 🎉' : 'Mission failed'}</h2><p class="hint">${esc(s.reason)}</p>`;
    if (isVip) acts = '<button class="btn btn-primary btn-big" id="du-again">Play again</button>';
  } else if (iGive) {
    top = `<h2>Your clue</h2><p class="hint">Green outlines are your agents. Avoid the ☠ assassins. ${partner} will guess.</p>`;
    form = `<form class="du-form" id="du-form"><input id="du-word" placeholder="One word" autocomplete="off" autocapitalize="characters" value="${esc(ui.word)}" maxlength="24">
      <select id="du-num">${Array.from({ length: 10 }, (_, n) => `<option ${n === ui.num ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <button class="btn btn-primary btn-big">Give clue</button></form>`;
  } else if (s.phase === 'sudden') {
    top = '<h2>Sudden death!</h2><p class="hint">Tap a word you think is an agent for your partner. Tap it again to pick it. One miss loses.</p>';
  } else if (iGuess) {
    top = `<h2>${esc(s.clue.word)} · ${s.clue.number}</h2><p class="hint">Clue from ${partner}. Tap a word, then tap it again to guess. ${s.guessed ? `${s.guessed} right so far.` : ''}</p>`;
    if (s.guessed > 0) acts = '<button class="btn btn-ghost" id="du-stop">Stop guessing</button>';
  } else if (s.phase === 'clue') {
    top = `<h2>${partner} ${s.sides[other].length > 1 ? 'are' : 'is'} thinking…</h2><p class="hint">Your agents have green outlines. Get ready to guess.</p>`;
  } else {
    top = `<h2>${partner} ${s.sides[other].length > 1 ? 'are' : 'is'} guessing</h2><p class="hint">Your clue: <strong>${esc(s.clue.word)} ${s.clue.number}</strong></p>`;
  }

  const cards = s.words.map((w, i) => {
    const { found, html } = cardInner(s, i, { tv: false });
    const dead = (s.neutral[i] || []).length === 2;
    const blocked = found || (s.phase === 'guess' && (s.neutral[i] || []).includes(s.giver)) || (s.phase === 'sudden' && (s.neutral[i] || []).includes(other));
    const can = iGuess && !blocked;
    return `<${can ? 'button' : 'div'} class="du-card ${found ? 'found' : ''} ${dead ? 'dead' : ''} mykey-${key[i] || ''} ${ui.sel === i ? 'sel' : ''}" ${can ? `data-i="${i}"` : ''}>${html}</${can ? 'button' : 'div'}>`;
  }).join('');
  const err = s.error?.to === me ? s.error.text : '';
  el.innerHTML = `<div class="du du-phone">${top}${form}<div class="du-err">${esc(err)}</div><div class="du-grid">${cards}</div>
    <div class="du-acts">${acts}</div><p class="hint" style="margin-top:.8rem">${s.found.length}/15 found · ${s.tokens} turn${s.tokens === 1 ? '' : 's'} left</p></div>`;

  el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
    const i = Number(b.dataset.i);
    if (ui.sel === i) { ui.sel = -1; sendAction('game:pick', { i }); return; }
    ui.sel = i; rerender();
  }));
  const f = el.querySelector('#du-form');
  if (f) {
    const w = f.querySelector('#du-word'), n = f.querySelector('#du-num');
    w.oninput = () => { ui.word = w.value; }; n.onchange = () => { ui.num = Number(n.value); };
    f.onsubmit = (e) => { e.preventDefault(); sendAction('game:clue', { word: w.value, number: Number(n.value) }); ui.word = ''; };
  }
  el.querySelector('#du-stop')?.addEventListener('click', () => sendAction('game:stop'));
  el.querySelector('#du-again')?.addEventListener('click', () => sendAction('game:again'));
}
