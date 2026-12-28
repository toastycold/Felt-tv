// Phone view for Shut the Box: roll, tap tiles that add up to the roll, shut them.
import { nameOf } from '../../js/ui.js';
import { sbStyles, rowHtml, diceHtml, setupHtml, wireSetup, lastLine, esc, colorOf } from './shared.js';
import { combos, diceChoices, diceFor, sum } from './rules.js';

let ui = { k: '', pick: [] };
const seen = { flip: -1, roll: -1 };

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  sbStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  if (s.phase === 'setup') { el.innerHTML = `<div class="sb-phone">${setupHtml(s, vip)}</div>`; wireSetup(el, sendAction); return; }
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'roundover' || s.phase === 'over') {
    const ids = [...s.seats].sort((a, b) => s.totals[a] - s.totals[b]);
    el.innerHTML = `<div class="sb-phone"><div class="sb-turn">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : `Round ${s.round} of ${s.rounds} done`}</div>
      <div class="sb-scores">${ids.map((id) => `<div class="sb-score ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)} <small>+${s.roundPts[id] || 0}${s.shut?.[id] ? ' · shut the box!' : ''}</small></span><b>${s.totals[id]}</b></div>`).join('')}</div>
      <p class="sb-note">Lowest total wins.</p>${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const mine = s.current === me, open = s.open[me] || [];
  const k = `${s.moveN}|${s.current}`;
  if (ui.k !== k) ui = { k, pick: [] };
  ui.pick = ui.pick.filter((t) => open.includes(t));
  const total = sum(s.dice), picked = sum(ui.pick);
  const flip = s.flip && s.flip.n !== seen.flip ? s.flip : null, rolling = s.rolled && s.rollN !== seen.roll;
  const redraw = () => renderPlayer(el, ctx);
  let say, btns = '';
  if (!mine) say = s.done?.[me] ? (s.shut?.[me] ? 'You shut the box! 🎉' : `You're out: ${s.roundPts[me]} this round.`) : `${name(s.current)}'s turn`;
  else if (!s.rolled) {
    say = 'Your turn: roll!';
    const full = diceFor(s.top);
    btns = diceChoices(open, s.top).map((n) => (n === full ? `<button class="btn btn-primary btn-big" data-roll="${n}">🎲 Roll${full === 3 ? ' 3 dice' : ''}</button>` : `<button class="btn btn-ghost" data-roll="${n}">Roll ${n} ${n === 1 ? 'die' : 'dice'}</button>`)).join('');
  } else if (s.stuck) say = `No way to make ${total}. You're out for this round.`;
  else {
    say = `Shut tiles that add up to ${total}`;
    btns = `<div class="sb-sum">${ui.pick.length ? `${ui.pick.join(' + ')} = ${picked} <small>(tap a tile again to stand it back up)</small>` : 'Tap your tiles'}</div>`;
  }
  const others = s.seats.filter((x) => x !== me).map((x) => `<div class="sb-seat mini ${x === s.current ? 'now' : ''}"><div class="sb-name"><span>${name(x)}</span><small>${s.shut?.[x] ? 'shut the box!' : s.done?.[x] ? `out: ${s.roundPts[x]} pts` : ''} · total ${s.totals[x] || 0}</small></div>${rowHtml(s, x, { anim: flip && flip.by === x ? flip.tiles : [] })}</div>`).join('');
  el.innerHTML = `<div class="sb-phone"><div class="sb-turn ${mine ? 'mine' : ''}">${say}</div>
    ${diceHtml(s.dice, rolling, colorOf(s, s.current))}
    <div class="sb-mine ${mine ? 'now' : ''}"><div class="sb-name"><span>Your tiles</span><small>open: ${sum(open)} · total ${s.totals[me] || 0}</small></div>${rowHtml(s, me, { cols: s.top > 10 ? Math.ceil(s.top / 2) : 0, pick: ui.pick, tap: mine && s.rolled && !s.stuck, anim: flip && flip.by === me ? flip.tiles : [] })}</div>
    <div class="sb-btns">${btns}</div>
    <p class="sb-note">${esc(lastLine(s, (x) => (x === me ? 'You' : nameOf(x, players))))}</p>
    <div class="sb-others">${others}</div></div>`;
  seen.flip = s.flip?.n ?? -1; if (s.rolled) seen.roll = s.rollN;
  el.querySelectorAll('[data-roll]').forEach((b) => (b.onclick = () => { navigator.vibrate?.(20); sendAction('game:roll', { n: Number(b.dataset.roll) }); }));
  el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => {
    const t = Number(b.dataset.t);
    if (ui.pick.includes(t)) ui.pick = ui.pick.filter((x) => x !== t);
    else {
      if (picked + t > total) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); navigator.vibrate?.(30); return; }
      ui.pick = [...ui.pick, t].sort((a, c) => a - c);
    }
    navigator.vibrate?.(10);
    // The tile drops as soon as you tap it; once they add up to the roll, they're shut.
    if (sum(ui.pick) === total) { sendAction('game:shut', { tiles: ui.pick }); }
    redraw();
  }));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.phase !== 'play' || s.current !== me) return true;
  if (botSent === `${s.moveN}`) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = `${s.moveN}`; sendAction(mv[0], mv[1]); return true;
}
void combos;
