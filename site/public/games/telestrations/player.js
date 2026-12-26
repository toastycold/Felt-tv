// Phone view for Telestrations: pick a word, then draw or guess each page.
import { esc, countdown, setHtmlKeepingInputs, nameOf as nameOfP } from '../../js/ui.js';
import { COLORS, drawStyles, mountPad, paintAll, timesMenu, timesLabel } from './draw.js';
import { slideHtml, slideButtons, wireSlideButtons } from './slides.js';

const pad = { key: '', strokes: [], color: COLORS[0], width: 10 };
let lastKey = '', latest = {};
let lastGuess = { key: '', text: '' };

// Work in progress goes to the TV as you draw or type (after each stroke, and every second or so),
// and the TV uses the latest copy when the clock runs out. Pressing Done is optional: it just
// tells the TV you're finished early. A copy also stays on this phone in case the page reloads.
let saveTimer = 0, lastDraft = '', saveNow = null, hurriedStep = '';
function stopSaving(flush = true) { if (flush) saveNow?.(); clearInterval(saveTimer); saveTimer = 0; lastDraft = ''; saveNow = null; }
function keepSaving(step, workKey, current, sendAction) {
  clearInterval(saveTimer); lastDraft = '';
  saveNow = () => {
    const work = current();
    const d = JSON.stringify(work);
    if (d === lastDraft) return;
    lastDraft = d;
    try { sessionStorage.setItem('ts-work', JSON.stringify({ key: workKey, ...work })); } catch { /* full */ }
    sendAction('game:draft', { step, ...work });
  };
  saveTimer = setInterval(() => saveNow?.(), 1200);
}
function savedWork(workKey) {
  try { const w = JSON.parse(sessionStorage.getItem('ts-work') || 'null'); return w?.key === workKey ? w : null; } catch { return null; }
}
// Phone going to sleep or switching apps: save right away.
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow?.(); });
addEventListener('pagehide', () => saveNow?.());

const chips = (s, players) => `<div class="ts-chips">${s.seats.map((id) => `<span class="${s.done[id] ? 'in' : ''}">${esc(nameOfP(id, players))}</span>`).join('')}</div>`;

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction, media } = ctx;
  drawStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; lastKey = ''; return; }
  latest = s;
  const isVip = players[0]?.id === me;
  const noTv = !!ctx.noTv;   // hosted from a phone: this screen has to show what the TV normally would
  const seated = s.seats.includes(me);
  const done = !!s.done[me];

  // The TV said "stop waiting": send whatever is on this phone right now.
  if (s.phase === 'play' && s.hurry && !done && saveNow && hurriedStep !== `${priv.game}-${s.step}`) { hurriedStep = `${priv.game}-${s.step}`; lastDraft = ''; saveNow(); }

  // Only rebuild the screen when something that matters to this phone changed,
  // so other players finishing doesn't interrupt your drawing.
  const key = [s.phase, s.step, s.task, done, priv.game, priv.step, priv.media || priv.text || '', priv.chosen || '', s.revealBook, s.revealPage, isVip, noTv, done && !!s.hurry].join('|');
  if (key === lastKey) {
    const t = el.querySelector('.timer');
    if (t) t.dataset.deadline = s.deadline;
    const tl = el.querySelector('[data-times]');
    if (tl) tl.textContent = `⏱ ${timesLabel(s.times)}`;
    const ch = el.querySelector('.ts-chips');
    if (ch) ch.outerHTML = chips(s, players);
    return;
  }
  lastKey = key;
  if (s.phase !== 'play') stopSaving();

  if (!seated && !(noTv && ['reveal', 'over'].includes(s.phase))) {
    el.innerHTML = `<div class="center"><div class="display-l">Watching this game</div><p class="muted">${noTv ? "You joined after it started. You'll see the slideshow at the end." : 'You joined after it started. Watch the TV!'}</p></div>`;
    return;
  }

  // With no TV, the waiting screens show who's done, and the VIP can move things along.
  const waiting = !noTv ? '' : `${chips(s, players)}${!isVip ? '' : s.hurry ? '<p class="muted">Making sure we don\'t lose anybody…</p>' : '<button class="btn btn-ghost" id="ts-skip">Stop waiting</button>'}`;
  const wireWaiting = () => el.querySelector('#ts-skip')?.addEventListener('click', () => sendAction('game:skip-wait'));

  if (s.phase === 'choose') {
    el.innerHTML = priv.chosen
      ? `<div class="center"><div class="display-l">Your word</div><div class="ts-prompt">${esc(priv.chosen)}</div><p class="muted">Waiting for everyone to choose.</p>${waiting}</div>`
      : `<div class="display-l">Pick a word to draw</div>${(priv.options || []).map((w) => `<button class="choice-btn" data-word="${esc(w)}">${esc(w)}</button>`).join('')}`;
    el.querySelectorAll('[data-word]').forEach((b) => (b.onclick = () => sendAction('game:choose', { word: b.dataset.word })));
    wireWaiting();
    return;
  }

  if (s.phase === 'play') {
    const head = `<div class="game-head"><span>Page ${s.step + 1} of ${s.steps}</span>${isVip ? `<button class="ts-size" data-times>⏱ ${timesLabel(s.times)}</button>` : ''}${countdown(s.deadline)}</div>`;
    const wireTimes = () => el.querySelector('[data-times]')?.addEventListener('click', () => timesMenu(document.body, () => latest.times, (t) => sendAction('game:times', t)));
    if (done || priv.step !== s.step) {
      stopSaving(false);
      const canBack = done && priv.step === s.step && !s.hurry && s.deadline - Date.now() > 3000;
      el.innerHTML = `${head}<div class="center"><div class="display-l">Sent!</div><p class="muted">Waiting for the others…</p>
        ${canBack ? `<button class="btn btn-ghost" id="ts-back">Back: change my ${s.task === 'draw' ? 'drawing' : 'guess'}</button>` : ''}${waiting}</div>`;
      wireWaiting();
      el.querySelector('#ts-back')?.addEventListener('click', () => { lastKey = ''; sendAction('game:unsend'); });
      wireTimes();
      return;
    }
    if (s.task === 'draw') {
      const padKey = `${ctx.code || ''}-${priv.game}-${s.step}`;
      if (pad.key !== padKey) Object.assign(pad, { key: padKey, strokes: savedWork(padKey)?.strokes || [] });
      el.innerHTML = `${head}
        <p class="center" style="margin:0 0 .5rem">Draw: <span class="ts-prompt">${esc(priv.text)}</span></p>
        <div class="ts-pad"><canvas></canvas></div>
        <div class="ts-tools">
          ${COLORS.map((c) => `<button class="ts-swatch ${pad.color === c ? 'on' : ''}" data-color="${c}" style="background:${c}" aria-label="Color"></button>`).join('')}
        </div>
        <div class="ts-tools">
          ${[[5, 'Thin'], [10, 'Medium'], [24, 'Thick']].map(([w, l]) => `<button class="ts-size ${pad.width === w ? 'on' : ''}" data-width="${w}">${l}</button>`).join('')}
          <button class="ts-size" id="ts-undo">Undo</button><button class="ts-size" id="ts-clear">Clear</button>
        </div>
        <button class="btn btn-primary btn-big" id="ts-send" style="width:100%">I'm done early</button>
        <p class="muted center ts-note">No need to press it. Your drawing is sent as you go.</p>`;
      const p = mountPad(el.querySelector('.ts-pad'), pad);
      el.querySelectorAll('[data-color]').forEach((b) => (b.onclick = () => { pad.color = b.dataset.color; el.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x === b)); }));
      el.querySelectorAll('[data-width]').forEach((b) => (b.onclick = () => { pad.width = Number(b.dataset.width); el.querySelectorAll('[data-width]').forEach((x) => x.classList.toggle('on', x === b)); }));
      el.querySelector('#ts-undo').onclick = () => { pad.strokes.pop(); p.repaint(); };
      el.querySelector('#ts-clear').onclick = () => { pad.strokes = []; p.repaint(); };
      keepSaving(s.step, padKey, () => ({ strokes: pad.strokes }), sendAction);
      el.querySelector('#ts-undo').onclick = () => { pad.strokes.pop(); p.repaint(); saveNow?.(); };
      el.querySelector('#ts-clear').onclick = () => { pad.strokes = []; p.repaint(); saveNow?.(); };
      el.querySelector('#ts-send').onclick = () => { stopSaving(); sendAction('game:draw', { strokes: pad.strokes }); };
      pad.onStroke = () => saveNow?.();
      wireTimes();
      return;
    }
    // guess
    setHtmlKeepingInputs(el, `${head}
      <p class="center" style="margin:0 0 .5rem">What is this?</p>
      <canvas class="ts-art" width="800" height="600" data-media="${priv.media}"></canvas>
      <form id="ts-guess" class="stack" style="margin-top:1rem">
        <input id="ts-guess-text" class="big-text-input" maxlength="50" autocomplete="off" placeholder="Your guess" required>
        <button class="btn btn-primary btn-big">I'm done early</button>
        <p class="muted center ts-note">No need to press it. Your guess is sent as you type.</p>
      </form>`);
    paintAll(el, (id) => {
      const strokes = media(id);
      if (!strokes) lastKey = ''; // re-render once the drawing arrives
      return strokes;
    });
    const gi = el.querySelector('#ts-guess-text');
    const workKey = `${ctx.code || ''}-${priv.game}-${s.step}`;
    if (!gi.value) gi.value = lastGuess.key === workKey ? lastGuess.text : savedWork(workKey)?.text || '';
    let guessText = gi.value;
    el.querySelector('#ts-guess').onsubmit = (e) => { e.preventDefault(); guessText = gi.value; stopSaving(); lastGuess = { key: workKey, text: gi.value }; sendAction('game:guess', { text: gi.value }); };
    keepSaving(s.step, workKey, () => ({ text: guessText }), sendAction);
    let typing = 0;
    gi.addEventListener('input', () => { guessText = gi.value; lastGuess = { key: workKey, text: gi.value }; clearTimeout(typing); typing = setTimeout(() => saveNow?.(), 400); });
    wireTimes();
    return;
  }

  if (s.phase === 'reveal' && noTv) {
    el.innerHTML = slideHtml(s, players, isVip);
    paintAll(el, (id) => { const st = media(id); if (!st) lastKey = ''; return st; });
    // Fetch the rest of this book and the next one ahead of time, so slides never pop up blank.
    for (const b of s.books.slice(s.revealBook, s.revealBook + 2)) for (const pg of b.pages) if (pg.media) media(pg.media);
    wireSlideButtons(el, s, sendAction);
    return;
  }

  if (s.phase === 'reveal') {
    el.innerHTML = `<div class="center"><div class="display-l">Look at the TV!</div>
      <p class="muted">Sketchbook ${s.revealBook + 1} of ${s.books.length}</p>
      ${isVip ? slideButtons(s) : ''}</div>`;
    wireSlideButtons(el, s, sendAction);
    return;
  }

  // The end: every sketchbook, start to finish, to scroll through on your phone.
  const books = s.books || [];
  el.innerHTML = `<div class="center"><div class="display-l">That's a wrap!</div>
    ${isVip ? '<div class="ts-slide-nav"><button class="btn btn-ghost" id="ts-present">Slideshow</button><button class="btn btn-primary btn-big" id="ts-again">Play again</button></div>' : ''}<p class="muted" style="margin-top:.8rem">Every sketchbook, start to finish:</p></div>
    ${books.map((b, k) => `<div class="ts-book"><h3>${k + 1}. ${esc(nameOfP(b.owner, players))}'s sketchbook</h3>
      <div class="ts-book-pages"><div class="ts-mini word">${esc(b.word)}</div>${b.pages.map((pg) => pg.type === 'draw'
        ? `<div class="ts-mini"><canvas class="ts-art" width="400" height="300" data-media="${pg.media}"></canvas><small>${esc(nameOfP(pg.by, players))}</small></div>`
        : `<div class="ts-mini word">${pg.text ? esc(pg.text) : '<em>(no guess)</em>'}<small>${esc(nameOfP(pg.by, players))}</small></div>`).join('')}</div></div>`).join('')}`;
  paintAll(el, (id) => { const st = media(id); if (!st) lastKey = ''; return st; });
  el.querySelector('#ts-present')?.addEventListener('click', () => sendAction('game:present'));
  el.querySelector('#ts-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
