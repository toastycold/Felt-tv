// TV view for Cover Your Assets.
import { esc, nameOf } from '../../js/ui.js';
import { cyStyles, cardHtml, stackHtml, lastLine } from './shared.js';
import { TYPES, money, moneyLong, GOAL } from './rules.js';

let seenFight = 0;
export function renderBoard(el, { state: s, players, sendAction }) {
  cyStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="cy-setup" style="text-align:center;display:flex;flex-direction:column;gap:1rem;align-items:center">
      <h2 style="font:800 2.4rem var(--display);margin:0">Cover Your Assets</h2>
      <p class="cy-note">How long do you want to play?</p>
      <div style="display:flex;gap:.6rem"><button class="btn ${s.goal === 'million' ? 'btn-primary' : 'btn-ghost'}" data-goal="million">First to $1,000,000</button><button class="btn ${s.goal === 'round' ? 'btn-primary' : 'btn-ghost'}" data-goal="round">One round</button></div>
      <button class="btn btn-primary btn-big" data-begin>Deal the cards</button></div>`;
    el.querySelectorAll('[data-goal]').forEach((b) => (b.onclick = () => sendAction('game:goal', { goal: b.dataset.goal })));
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const ch = s.challenge;
  const cols = s.seats.length <= 2 ? 2 : s.seats.length <= 4 ? 2 : 3;
  const players_ = s.seats.map((id) => `<div class="cy-p ${id === s.current ? 'now' : ''} ${ch && (ch.attacker === id || ch.defender === id) ? 'fight' : ''}">
    <h3>${name(id)}${s.phase === 'roundover' || s.phase === 'over' ? ` <span>${money(s.values?.[id] || 0)}</span>` : ''}</h3>${stackHtml(s.stacks[id])}<small>${s.handCounts?.[id] ?? 0} cards in hand${s.goal === 'million' ? ` · ${money(s.totals[id] || 0)} banked` : ''}</small></div>`).join('');
  let side;
  if (s.phase === 'roundover' || s.phase === 'over') {
    const ids = [...s.seats].sort((a, b) => s.totals[b] - s.totals[a]);
    side = `<div class="cy-turn">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}!` : `Round ${s.round} done`}</div>
      <div class="cy-tot">${ids.map((id) => `<div class="${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)} <small>+${money(s.roundScores[id] || 0)}</small></span><b>${moneyLong(s.totals[id])}</b></div>
        ${s.goal === 'million' ? `<span class="cy-bar"><i style="width:${Math.min(100, (s.totals[id] / GOAL) * 100)}%"></i></span>` : ''}`).join('')}</div>
      <button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>`;
  } else {
    let fight = '';
    if (ch) {
      const fresh = ch.n > seenFight;
      fight = `<div class="cy-fight"><b>${name(ch.attacker)} vs ${name(ch.defender)}</b><span>Fighting over ${esc(TYPES[ch.type].name)}</span>
        <div class="cy-row">${ch.cards.map((x, i) => cardHtml(x.card, { cls: i < ch.cards.length - 1 || !fresh ? 'old' : '' })).join('')}</div>
        <span>${name(ch.to)}: match it or give it up!</span></div>`;
      seenFight = ch.n;
    } else seenFight = 0;
    const top = s.discard[s.discard.length - 1];
    side = `<div class="cy-turn">${ch ? 'Steal!' : `${name(s.current)}'s turn`}</div>
      <div class="cy-note">${esc(lastLine(s, (id) => nameOf(id, players))) || 'Make pairs, stack them, and steal the top pair off other stacks.'}</div>
      ${fight}
      <div class="cy-piles"><div>${top ? cardHtml(top) : '<div class="cy-card back" style="opacity:.3"></div>'}<div class="cy-note">Discard</div></div>
      <div>${s.deckLeft ? cardHtml('') : '<div class="cy-card back" style="opacity:.2"></div>'}<div class="cy-note">${s.deckLeft} left</div></div></div>
      <div class="cy-note">Round ${s.round}${s.goal === 'million' ? ' · first to $1,000,000' : ''}</div>`;
  }
  el.innerHTML = `<div class="cy"><div class="cy-players" style="--cols:${cols}">${players_}</div><div class="cy-side">${side}</div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
