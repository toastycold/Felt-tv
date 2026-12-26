// Bits the TV and phones share: the start screen and styles.
import { injectStyles } from '../../js/ui.js';
import { TEAMS } from './fight-sim.js';

export const MODES = {
  snowday: { name: 'Snow day', blurb: 'No fighting. Everyone builds together in one big field.' },
  knock: { name: 'Fort Fight: Knockdowns', blurb: 'Two teams. Knock down the other team\'s head snowmen. Most knockdowns in 3 minutes wins.' },
  fort: { name: 'Fort Fight: Last fort standing', blurb: 'Two teams. Knocked-down snowmen stay down. Last team with a snowman standing wins.' },
};
export const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const teamName = (t) => `${TEAMS[t].name} team`;

export function setupHtml(s, small = false) {
  const opt = (k, v, label, on) => `<button class="sf-opt ${on ? 'on' : ''}" data-set="${k}" data-v="${v}">${label}</button>`;
  return `<div class="sf-setup ${small ? 'small' : ''}"><h2>❄️ Snowball Fight</h2>
    <div class="sf-modes">${Object.entries(MODES).map(([k, m]) => `${opt('mode', k, m.name, s.mode === k)}`).join('')}</div>
    <p class="sf-blurb">${MODES[s.mode].blurb}</p>
    ${s.mode !== 'snowday' ? `<div class="sf-row">${opt('robots', '1', '🤖 Robots fill the teams', s.robots)}${opt('robots', '0', 'Humans only', !s.robots)}</div>` : ''}
    <button class="btn btn-primary btn-big" data-begin>Start</button></div>`;
}
export function wireSetup(root, send) {
  root.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => send('game:set', { [b.dataset.set]: b.dataset.set === 'robots' ? b.dataset.v === '1' : b.dataset.v })));
  root.querySelector('[data-begin]')?.addEventListener('click', () => send('game:begin'));
}

export function sfStyles() {
  injectStyles('snowball-fight', `
    body.in-game .page:has(.sf-tv) { max-width: none; }
    .sf-tv { display: flex; flex-direction: column; gap: .4rem; }
    .sf-hud { display: flex; justify-content: center; align-items: center; gap: 1rem; font: 800 1.4rem var(--display); min-height: 2.4rem; }
    .sf-hud .t { padding: .15rem .8rem; border-radius: 99px; color: #fff; }
    .sf-hud .clock { background: rgba(0,0,0,.35); padding: .15rem .8rem; border-radius: 99px; font-variant-numeric: tabular-nums; }
    .sf-stage { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
    .sf-stage canvas { border-radius: 14px; box-shadow: 0 8px 30px rgba(0,0,0,.4); }
    .sf-banner { position: absolute; left: 50%; top: 10%; transform: translateX(-50%); background: rgba(10,16,32,.82); color: #fff; padding: .6rem 1.4rem; border-radius: 16px; font: 800 1.6rem var(--display); text-align: center; pointer-events: none; }
    .sf-banner small { display: block; font: 600 1rem var(--body, system-ui); opacity: .85; }
    .sf-over { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; background: rgba(5,10,20,.55); }
    .sf-card { background: rgba(10,16,32,.92); color: #fff; border-radius: 20px; padding: 1.2rem 1.8rem; text-align: center; display: flex; flex-direction: column; gap: .6rem; align-items: center; max-width: 90%; }
    .sf-card h2 { margin: 0; font: 800 2.2rem var(--display); }
    .sf-setup { display: flex; flex-direction: column; gap: .7rem; align-items: center; text-align: center; color: #fff; }
    .sf-setup h2 { margin: 0; font: 800 2.2rem var(--display); }
    .sf-modes, .sf-row { display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; }
    .sf-opt { border: 2px solid rgba(160,200,255,.4); background: rgba(0,0,0,.3); color: inherit; border-radius: 99px; padding: .5rem 1rem; font: 700 1rem var(--body, system-ui); cursor: pointer; }
    .sf-opt.on { background: #e8f1ff; color: #12203a; border-color: #fff; }
    .sf-blurb { margin: 0; opacity: .85; max-width: 34rem; }
    .sf-setup.small h2 { font-size: 1.2rem; } .sf-setup.small .sf-opt { padding: .3rem .6rem; font-size: .8rem; } .sf-setup.small { gap: .4rem; } .sf-setup.small .sf-blurb { font-size: .8rem; }
    /* Phone */
    body.phone .page:has(.sf-phone) { max-width: none; }
    .sf-phone { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 40; background: #0b1020; color: #fff; touch-action: none; user-select: none; -webkit-user-select: none; overflow: hidden; }
    .sf-phone canvas { position: absolute; top: 0; right: 0; bottom: 0; left: 0; width: 100%; height: 100%; touch-action: none; }
    .sf-top { position: absolute; top: .4rem; left: .5rem; right: .5rem; display: flex; justify-content: space-between; align-items: center; gap: .5rem; pointer-events: none; font-weight: 800; font-size: .9rem; }
    .sf-top > * { pointer-events: auto; }
    .sf-top .t { padding: .1rem .6rem; border-radius: 99px; }
    .sf-say { position: absolute; left: 50%; bottom: .5rem; transform: translateX(-50%); background: rgba(0,0,0,.55); padding: .25rem .8rem; border-radius: 99px; font-size: .85rem; font-weight: 700; white-space: nowrap; pointer-events: none; }
    .sf-say.fight { background: #c0392b; }
    .sf-x { border: 0; background: rgba(0,0,0,.45); color: #fff; border-radius: 99px; padding: .2rem .6rem; font-weight: 800; }
    .sf-msg { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; background: rgba(5,10,20,.8); overflow: auto; padding: .6rem; }
    .sf-turn { display: none; }
    @media (orientation: portrait) {
      .sf-phone > :not(.sf-turn) { visibility: hidden; }
      .sf-turn { display: grid; place-content: center; text-align: center; gap: .6rem; position: absolute; top: 0; right: 0; bottom: 0; left: 0; background: #0b1020; font-size: 1.3rem; padding: 2rem; }
      .sf-turn div { font-size: 4rem; }
    }
  `);
}
