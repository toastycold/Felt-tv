// Phone view for Babble On.
import { esc, setHtmlKeepingInputs, countdown } from '../../js/ui.js';
import { babbleStyles } from './styles.js';
import { TEAM_NAME } from './engine.js';
import { cardHtml, scoresHtml, flashHtml } from './board.js';

export function renderPlayer(el, { state: s, priv = {}, me, players, sendAction, peek }) {
  const where = peek ? 'your phone' : 'the TV';
  babbleStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const isVip = players[0]?.id === me;
  const mine = s.coop ? 'all' : (['red', 'blue'].find((t) => s.teams[t].includes(me)) || '');
  const onClock = mine === s.turn;
  const team = TEAM_NAME[s.turn] || '';
  let html = '';

  if (s.phase === 'teams') {
    html = `<div class="bo-h" style="font-size:1.8rem">Pick a team</div>
      <div class="bo-teams">${['red', 'blue'].map((t) => `<button class="bo-team ${t} btn" data-team="${t}" style="border:${mine === t ? '3px solid var(--gold)' : '3px solid transparent'}">
        <h3>${TEAM_NAME[t]}</h3><ul>${s.teams[t].map((id) => `<li>${esc(players.find((p) => p.id === id)?.name || '?')}</li>`).join('')}</ul></button>`).join('')}</div>
      <p class="bo-sub">${mine ? `You're on ${TEAM_NAME[mine]}.` : 'Tap a team to join it.'}</p>
      ${isVip ? `<button class="btn btn-primary btn-big bo-big-btn" id="bo-begin" ${s.teams.red.length && s.teams.blue.length ? '' : 'disabled'}>Start</button>` : ''}`;
  } else if (s.phase === 'ready') {
    html = `<span class="bo-pill ${s.turn}">${s.coop ? 'Everyone' : `${team} team`}</span>
      <div class="bo-h" style="font-size:1.9rem">${onClock ? "You're up!" : `${team} is up`}</div>
      <p class="bo-sub">${onClock ? `The words will show up on ${where}. Read them out loud, faster and faster, until you hear the real phrase.`
        : "You're the judge. You'll see the answers here. Tap when they say it."}</p>
      ${isVip ? '<button class="btn btn-primary btn-big bo-big-btn" id="bo-go">Start the clock</button>' : ''}`;
  } else if (s.phase === 'play') {
    if (onClock) {
      html = `<div class="bo-row" style="align-items:center"><span class="bo-clock" style="font-size:2.2rem">${countdown(s.deadline)}</span></div>
        ${cardHtml(s)}
        <form class="bo-form" id="bo-guess"><input id="bo-text" placeholder="Type the phrase" maxlength="60" autocomplete="off" autocapitalize="off">
          <button class="btn btn-primary btn-big">Check</button></form>
        ${flashHtml(s, players)}
        <button class="btn btn-ghost" id="bo-pass">Pass this card</button>`;
    } else if (priv.answer) {
      html = `<div class="bo-row" style="align-items:center"><span class="bo-pill ${s.turn}">${team} is guessing</span><span class="bo-clock" style="font-size:2rem">${countdown(s.deadline)}</span></div>
        <div class="bo-answer"><small>The card says “${esc(s.card)}”. The answer:</small>${esc(priv.answer)}</div>
        <button class="btn btn-primary btn-big bo-big-btn" id="bo-got">They said it!</button>
        ${flashHtml(s, players)}
        <button class="btn btn-ghost" id="bo-pass">They passed</button>`;
    } else {
      html = `<p class="bo-sub">${team} is playing.</p>${cardHtml(s)}`;
    }
  } else if (s.phase === 'turnover' || s.phase === 'over') {
    const end = s.phase === 'over';
    const head = end ? (s.coop ? `You solved ${s.scores.all}!` : s.winner === 'tie' ? "It's a tie!" : s.winner === mine ? 'Your team wins!' : `${TEAM_NAME[s.winner]} wins`) : "Time's up!";
    html = `<div class="bo-h" style="font-size:2rem">${head}</div>
      ${s.missed ? `<p class="bo-sub">Last card: <strong>${esc(s.missed.card)}</strong> = ${esc(s.missed.answer)}</p>` : ''}
      <p class="bo-sub">${s.coop ? '' : `${team} got ${s.got.length} this turn.`}</p>
      ${isVip ? (end ? '<button class="btn btn-primary btn-big bo-big-btn" id="bo-again">Play again</button>'
        : `<button class="btn btn-primary btn-big bo-big-btn" id="bo-next">${s.coop ? 'Next turn' : `${TEAM_NAME[s.turn === 'red' ? 'blue' : 'red']} team's turn`}</button>`) : ''}`;
  }

  setHtmlKeepingInputs(el, `<div class="bo bo-phone"><div class="bo-meta"><span>${mine && !s.coop ? `<span class="bo-pill ${mine}">${TEAM_NAME[mine]}</span>` : `Turn ${Math.max(1, s.turnNo)}/${s.turnsTotal}`}</span>${scoresHtml(s)}</div>${html}</div>`);
  el.querySelectorAll('[data-team]').forEach((b) => (b.onclick = () => sendAction('game:join-team', { team: b.dataset.team })));
  const form = el.querySelector('#bo-guess');
  if (form) form.onsubmit = (e) => {
    e.preventDefault();
    const input = el.querySelector('#bo-text');
    if (!input.value.trim()) return;
    sendAction('game:guess', { text: input.value });
    input.value = '';
  };
  el.querySelector('#bo-begin')?.addEventListener('click', () => sendAction('game:begin'));
  el.querySelector('#bo-go')?.addEventListener('click', () => sendAction('game:go'));
  el.querySelector('#bo-got')?.addEventListener('click', () => sendAction('game:got'));
  el.querySelector('#bo-pass')?.addEventListener('click', () => sendAction('game:pass'));
  el.querySelector('#bo-next')?.addEventListener('click', () => sendAction('game:next-turn'));
  el.querySelector('#bo-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
