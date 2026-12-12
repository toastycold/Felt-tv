// TV view for You Must Be an Idiot!. Nothing secret shows here until the reveal.
import { esc, nameOf } from '../../js/ui.js';
import { idiotStyles } from './styles.js';
import { LEVELS } from './engine.js';

const L = 'ABCD';

export function scoreLine(s, players) {
  return `<div class="yi-score">${players.map((p) => `<span>${esc(p.name)} <b>${s.scores?.[p.id] ?? 0}</b></span>`).join('')}</div>`;
}

export function renderBoard(el, { state: s, players, sendAction }) {
  idiotStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const genius = esc(nameOf(s.genius, players));
  const meta = `<div class="yi-meta"><span>Round ${s.round} of ${s.rounds}</span><span>Genius: ${genius}</span></div>`;
  let body = '';

  if (s.phase === 'pick') {
    body = `<div class="yi-h">${genius} is the Genius</div>
      <p class="yi-sub">${genius} is picking a question. Everyone else, check your phone: are you a Brainiac… or an IDIOT?</p>
      <div class="yi-levels">${[1, 2, 3, 4].map((l) => `<div class="yi-card"><span class="yi-lvl l${l}">${LEVELS[l]}</span>${l} pt${l > 1 ? 's' : ''}<small>for a right answer</small></div>`).join('')}</div>
      <p class="yi-sub">Idiots must answer wrong. Then you all accuse the wrong answers you think came from Idiots.</p>`;
  } else if (s.phase === 'answer') {
    const left = players.filter((p) => p.id !== s.genius);
    body = `<div class="yi-card"><span class="yi-lvl l${s.level}">${LEVELS[s.level]} · ${s.level} pt${s.level > 1 ? 's' : ''}</span><p class="yi-q">${esc(s.question)}</p></div>
      <div class="yi-opts">${s.options.map((o, i) => `<div class="yi-opt"><b>${L[i]}</b>${esc(o)}</div>`).join('')}</div>
      <div class="yi-chips">${left.map((p) => `<span class="yi-chip ${s.answered.includes(p.id) ? 'in' : ''}">${esc(p.name)}${s.answered.includes(p.id) ? ' ✓' : ''}</span>`).join('')}</div>
      ${s.answered.length ? '<div class="yi-row"><button class="btn btn-ghost" id="yi-stop">Stop waiting</button></div>' : ''}`;
  } else if (s.phase === 'accuse' || s.phase === 'reveal') {
    const by = {};
    for (const [who, list] of Object.entries(s.accusations || {})) for (const id of list) (by[id] ||= []).push(who);
    body = `${s.phase === 'accuse' ? `<div class="yi-card"><span class="yi-lvl l${s.level}">${LEVELS[s.level]}</span><p class="yi-q">${esc(s.question)}</p></div>` : `<div class="yi-sub"><strong>${esc(s.question)}</strong></div>`}
      <div class="yi-opts">${s.options.map((o, i) => {
        const who = Object.keys(s.answers).filter((id) => s.answers[id] === i);
        return `<div class="yi-opt ${i === s.correct ? 'right' : 'dim'}"><b>${L[i]}</b>${esc(o)}<span class="who">${who.map((id) => `<span class="yi-chip">${esc(nameOf(id, players))}</span>`).join('')}</span></div>`;
      }).join('')}</div>`;
    if (s.phase === 'accuse') {
      const done = s.doneAccusing || [];
      body += `<div class="yi-h" style="font-size:clamp(1.3rem,3vw,2.2rem)">Who's the Idiot?</div>
        <p class="yi-sub">Accuse the wrong answers you think came from an Idiot. Argue it out!</p>
        <div class="yi-chips">${players.map((p) => `<span class="yi-chip ${done.includes(p.id) ? 'in' : ''}">${esc(p.name)}${done.includes(p.id) ? ' ✓' : ''}</span>`).join('')}</div>
        <div class="yi-row"><button class="btn btn-ghost" id="yi-stop">Stop waiting</button></div>`;
    } else {
      const rows = players.map((p) => {
        const role = p.id === s.genius ? 'genius' : s.idiots.includes(p.id) ? 'idiot' : 'brainiac';
        const g = s.gains[p.id] || [];
        const pts = g.reduce((a, x) => a + x.pts, 0);
        const ans = s.answers[p.id];
        const acc = by[p.id]?.length ? `Accused by ${by[p.id].map((id) => esc(nameOf(id, players))).join(', ')}` : '';
        const what = role === 'genius' ? 'Asked the question' : ans === undefined ? 'No answer' : `Answered ${L[ans]}${ans === s.correct ? ' ✓' : ' ✗'}`;
        return `<tr data-key="yi-${p.id}"><td>${esc(p.name)}</td><td><span class="yi-badge ${role}">${role === 'idiot' ? 'IDIOT!' : role === 'genius' ? 'Genius' : 'Brainiac'}</span></td>
          <td>${what}<small>${acc}</small></td><td>${g.map((x) => esc(x.why)).join(' · ')}</td><td><span class="pts">${pts ? `+${pts}` : '0'}</span></td></tr>`;
      }).join('');
      body += `<table class="yi-res">${rows}</table>
        <div class="yi-row"><button class="btn btn-primary btn-big" id="yi-next">${s.round >= s.rounds ? 'Final scores' : 'Next round'}</button></div>`;
    }
  } else if (s.phase === 'over') {
    const sorted = [...players].sort((a, b) => (s.scores[b.id] || 0) - (s.scores[a.id] || 0));
    body = `<div class="yi-h">${s.winner.map((id) => esc(nameOf(id, players))).join(' & ')} win${s.winner.length > 1 ? '' : 's'}!</div>
      <p class="yi-sub">Definitely not an idiot. Probably.</p>
      <table class="yi-res">${sorted.map((p, i) => `<tr><td>${i + 1}. ${esc(p.name)}</td><td><span class="pts">${s.scores[p.id] || 0}</span></td></tr>`).join('')}</table>
      <div class="yi-row"><button class="btn btn-primary btn-big" id="yi-again">Play again</button></div>`;
  }

  el.innerHTML = `<div class="yi">${meta}${body}${s.phase !== 'over' ? scoreLine(s, players) : ''}</div>`;
  el.querySelector('#yi-stop')?.addEventListener('click', () => sendAction('game:stop-waiting'));
  el.querySelector('#yi-next')?.addEventListener('click', () => sendAction('game:next'));
  el.querySelector('#yi-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
