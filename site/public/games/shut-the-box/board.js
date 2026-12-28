// TV view for Shut the Box: everyone's row of tiles in the box, the dice, and the scores.
import { nameOf } from '../../js/ui.js';
import { sbStyles, rowHtml, diceHtml, setupHtml, wireSetup, lastLine, esc, colorOf } from './shared.js';

const seen = { flip: -1, roll: -1 };
export function renderBoard(el, { state: s, players, sendAction }) {
  sbStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (s.phase === 'setup') { el.innerHTML = setupHtml(s, true); wireSetup(el, sendAction); return; }
  const name = (id) => esc(nameOf(id, players));
  const flip = s.flip && s.flip.n !== seen.flip ? s.flip : null, rolling = s.rollN != null && s.rollN !== seen.roll && s.rolled;
  seen.flip = s.flip?.n ?? -1; if (s.rolled) seen.roll = s.rollN;
  const between = s.phase === 'roundover' || s.phase === 'over';
  const seats = s.seats.map((id) => {
    const now = id === s.current, pts = s.roundPts?.[id];
    const tag = s.shut?.[id] ? 'Shut the box! 🎉' : s.done?.[id] ? `Out: ${pts} this round` : now ? 'Rolling…' : '';
    return `<div class="sb-seat ${now ? 'now' : ''} ${s.done?.[id] ? 'out' : ''}"><div class="sb-name"><span>${name(id)}</span><small>${tag} · total ${s.totals[id] || 0}</small></div>${rowHtml(s, id, { anim: flip && flip.by === id ? flip.tiles : [] })}</div>`;
  }).join('');
  let side;
  if (between) {
    const ids = [...s.seats].sort((a, b) => s.totals[a] - s.totals[b]);
    side = `<div class="sb-turn">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}!` : `Round ${s.round} of ${s.rounds} done`}</div>
      <div class="sb-scores">${ids.map((id) => `<div class="sb-score ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)} <small>+${s.roundPts[id] || 0}</small></span><b>${s.totals[id]}</b></div>`).join('')}</div>
      <p class="sb-note">Lowest total wins.</p><button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>`;
  } else {
    const total = s.dice.reduce((a, b) => a + b, 0);
    side = `<div class="sb-turn">${name(s.current)}'s turn</div>${diceHtml(s.dice, rolling, colorOf(s, s.current))}
      <div class="sb-big">${s.dice.length ? (s.stuck ? 'No way to make it!' : `Shut tiles that add up to ${total}`) : 'Roll the dice'}</div>
      <p class="sb-note">${esc(lastLine(s, (x) => nameOf(x, players)))}</p>
      <p class="sb-note">Round ${s.round} of ${s.rounds}. One roll each, around the table (doubles roll again). Can't make your roll? You're out, and what's still open is your score. Lowest total wins.</p>`;
  }
  el.innerHTML = `<div class="sb-tv"><div class="sb-box"><div class="sb-rows" style="--rows:${s.seats.length}">${seats}</div></div><div class="sb-side">${side}</div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
