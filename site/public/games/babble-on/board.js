// TV view for Babble On. The answer only shows once a card is over.
import { esc, nameOf, countdown } from '../../js/ui.js';
import { babbleStyles } from './styles.js';
import { TEAM_NAME } from './engine.js';

export const cardHtml = (s) => `<div class="bo-card"><span class="hint">${esc(s.hint)}</span>
  <p class="bo-words">${String(s.card).split(/\s+/).map((w) => `<span>${esc(w)}</span>`).join('')}</p></div>`;

export function scoresHtml(s) {
  if (s.coop) return `<div class="bo-scores"><span>Solved <b>${s.scores.all}</b></span></div>`;
  return `<div class="bo-scores"><span class="bo-red ${s.turn === 'red' ? 'on' : ''}">Red ${s.scores.red}</span><span class="bo-blue ${s.turn === 'blue' ? 'on' : ''}">Blue ${s.scores.blue}</span></div>`;
}

export function flashHtml(s, players) {
  const f = s.flash;
  if (!f) return '<div class="bo-flash"></div>';
  if (f.kind === 'got') return `<div class="bo-flash got" data-key="flash-${f.n}">✓ ${esc(f.answer)}${f.by ? ` · ${esc(nameOf(f.by, players))}` : ''}</div>`;
  if (f.kind === 'pass') return `<div class="bo-flash pass" data-key="flash-${f.n}">Passed: ${esc(f.answer)}</div>`;
  return `<div class="bo-flash miss" data-key="flash-${f.n}">${esc(nameOf(f.by, players))}: “${esc(f.guess)}” ✗</div>`;
}

export function renderBoard(el, { state: s, players, sendAction }) {
  babbleStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const team = TEAM_NAME[s.turn] || '';
  const tag = `<span class="bo-pill ${s.turn}">${s.coop ? 'Everyone' : `${team} team`}</span>`;
  const meta = `<div class="bo-meta"><span>Turn ${Math.max(1, s.turnNo)} of ${s.turnsTotal}</span>${scoresHtml(s)}</div>`;
  let body = '';

  if (s.phase === 'teams') {
    const col = (t) => `<div class="bo-team ${t}"><h3>${TEAM_NAME[t]} team</h3><ul>${s.teams[t].map((id) => `<li>${esc(nameOf(id, players))}</li>`).join('') || '<li>Nobody yet</li>'}</ul></div>`;
    body = `<div class="bo-h">Pick your teams</div>
      <p class="bo-sub">Switch teams on your phone. Each team gets ${s.turnsTotal / 2} turns of 60 seconds.</p>
      <div class="bo-teams">${col('red')}${col('blue')}</div>
      <div class="bo-row"><button class="btn btn-primary btn-big" id="bo-begin" ${s.teams.red.length && s.teams.blue.length ? '' : 'disabled'}>Start</button></div>`;
  } else if (s.phase === 'ready') {
    body = `${tag}<div class="bo-h">${s.coop ? 'Get ready!' : `${team} team, you're up!`}</div>
      <p class="bo-sub">Cards will show up here. Read the words out loud, over and over, faster and faster, until someone hears the real phrase.
      ${s.coop ? 'Type it on your phone to score.' : 'Shout it out! The other team has the answers on their phones and taps when you get it.'}</p>
      <div class="bo-row"><button class="btn btn-primary btn-big" id="bo-go">Start the clock</button></div>`;
  } else if (s.phase === 'play') {
    body = `<div class="bo-row" style="align-items:center;gap:1.2rem">${tag}<span class="bo-clock">${countdown(s.deadline)}</span><span class="bo-pill all">${s.got.length} this turn</span></div>
      ${cardHtml(s)}
      ${flashHtml(s, players)}
      <div class="bo-row"><button class="btn btn-ghost" id="bo-pass">Pass</button></div>`;
  } else if (s.phase === 'turnover' || s.phase === 'over') {
    const list = [...s.got.map((g) => ({ ...g, ok: true })), ...s.passed];
    const end = s.phase === 'over';
    const head = end
      ? (s.coop ? `You solved ${s.scores.all}!` : s.winner === 'tie' ? "It's a tie!" : `${TEAM_NAME[s.winner]} team wins!`)
      : `Time's up! ${s.coop ? '' : `${team} got ${s.got.length}`}`;
    body = `<div class="bo-h">${head}</div>
      ${s.missed ? `<p class="bo-sub">The last card was <strong>${esc(s.missed.card)}</strong>: ${esc(s.missed.answer)}</p>` : ''}
      ${list.length ? `<ul class="bo-list">${list.map((x) => `<li class="${x.ok ? 'got' : ''}">${esc(x.answer)}<small>${esc(x.card)}</small></li>`).join('')}</ul>` : ''}
      <div class="bo-row">${end ? '<button class="btn btn-primary btn-big" id="bo-again">Play again</button>' : `<button class="btn btn-primary btn-big" id="bo-next">${s.coop ? 'Next turn' : `${TEAM_NAME[s.turn === 'red' ? 'blue' : 'red']} team's turn`}</button>`}</div>`;
  }

  el.innerHTML = `<div class="bo">${meta}${body}</div>`;
  el.querySelector('#bo-begin')?.addEventListener('click', () => sendAction('game:begin'));
  el.querySelector('#bo-go')?.addEventListener('click', () => sendAction('game:go'));
  el.querySelector('#bo-pass')?.addEventListener('click', () => sendAction('game:pass'));
  el.querySelector('#bo-next')?.addEventListener('click', () => sendAction('game:next-turn'));
  el.querySelector('#bo-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
