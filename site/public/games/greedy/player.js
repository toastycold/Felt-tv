// Phone view for Greedy: roll, tap the dice you want to keep (they all have to score), then roll the
// rest or bank.
import { nameOf } from '../../js/ui.js';
import { grStyles, die, setupHtml, wireSetup, lastLine, colorOf, esc, SCORING } from './shared.js';
import { scoreSet, picks } from './rules.js';

let ui = { k: '', pick: [] };
let seenRoll = -1;
export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  grStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  if (s.phase === 'setup') { el.innerHTML = `<div class="gr-phone">${setupHtml(s, vip)}</div>`; wireSetup(el, sendAction); return; }
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const seats = s.seats.map((id) => `<div class="gr-seat ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}" style="--c:${colorOf(s, id)}"><span>${name(id)}</span><b>${s.totals[id].toLocaleString()}</b><span class="gr-bar"><i style="width:${Math.min(100, s.totals[id] / s.target * 100)}%"></i></span></div>`).join('');
  if (s.phase === 'over') {
    el.innerHTML = `<div class="gr-phone"><div class="gr-big">${s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`}</div><div class="gr-seats">${seats}</div>${vip ? '<button class="btn btn-primary btn-big" data-again>Play again</button>' : ''}</div>`;
    el.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:play-again'));
    return;
  }
  const mine = s.current === me;
  const k = `${s.moveN}`;
  if (ui.k !== k) ui = { k, pick: [] };
  const rolling = s.rollN !== seenRoll && s.dice.length; if (s.dice.length) seenRoll = s.rollN;
  const c = colorOf(s, s.current);
  const vals = ui.pick.map((i) => s.dice[i]);
  const pickPts = scoreSet(vals);
  const useful = new Set(picks(s.dice).flatMap((p) => p.idx));
  const after = s.turnPts + pickPts, leftAfter = s.left - ui.pick.length;
  let say, btns = '';
  if (!mine) say = `${name(s.current)}'s turn · this turn ${s.turnPts}`;
  else if (s.farkle) say = 'FARKLE! 💥 Nothing scores.';
  else if (!s.rolled) { say = s.turnPts ? `Hot dice! ${s.turnPts} so far` : 'Your turn!'; btns = `<button class="btn btn-primary btn-big" data-roll>🎲 Roll ${s.left} dice</button>`; }
  else {
    say = ui.pick.length ? (pickPts ? `Keeping ${pickPts}: turn total ${after}` : 'Every die you keep has to score') : 'Tap the dice you want to keep';
    const can = pickPts > 0;
    const needEntry = s.entry && s.totals[me] === 0 && after < s.entry;
    btns = `<button class="btn btn-ghost btn-big" data-roll ${can ? '' : 'disabled'}>Roll ${leftAfter || 6} ${leftAfter === 0 ? '(hot dice!)' : 'more'}</button><button class="btn btn-primary btn-big" data-bank ${can && !needEntry ? '' : 'disabled'}>Bank ${can ? after : ''}</button>${needEntry && can ? '<p class="gr-note" style="width:100%">Need 500 to get on the board</p>' : ''}`;
  }
  el.innerHTML = `<div class="gr-phone"><div class="gr-big">${say}</div>
    <div class="gr-tray" style="--c:${c}">${s.dice.map((v, i) => die(v, { cls: `${rolling ? 'roll' : ''} ${ui.pick.includes(i) ? 'pick' : ''} ${mine && s.rolled && !s.farkle && !useful.has(i) ? 'dead' : ''}`, attr: mine && s.rolled && !s.farkle ? `data-i="${i}"` : '', d: i })).join('') || '<span class="gr-note">…</span>'}</div>
    <div class="gr-kept" style="--c:${c}">${s.kept.map((v) => die(v)).join('')}</div>
    <div class="gr-btns">${btns}</div>
    <p class="gr-note">${esc(lastLine(s, (x) => (x === me ? 'You' : nameOf(x, players))))}</p>
    <div class="gr-seats">${seats}</div><p class="gr-score-help">${SCORING}</p></div>`;
  el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const i = Number(b.dataset.i); ui.pick = ui.pick.includes(i) ? ui.pick.filter((x) => x !== i) : [...ui.pick, i]; renderPlayer(el, ctx); }));
  el.querySelector('[data-roll]')?.addEventListener('click', () => { navigator.vibrate?.(20); sendAction('game:roll', { keep: ui.pick }); });
  el.querySelector('[data-bank]')?.addEventListener('click', () => sendAction('game:bank', { keep: ui.pick }));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.phase !== 'play' || s.current !== me || botSent === `${s.moveN}`) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = `${s.moveN}`; setTimeout(() => sendAction(mv[0], mv[1]), 1000); return true;
}
