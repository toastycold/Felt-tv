// Felt Karts: the TV race, the phone controller, solo on one phone, and play nearby (no TV).
import { W, H, Race, KARTS, TRACKS, ARENAS, buildTrack, buildArena, boxSpots, COLORS, COLOR_NAMES, TEAM_COLORS, TEAM_NAMES, FIELD, LAPS, POINTS, BALLOONS, BATTLE_SECS, TURN } from './sim.js';
import { Arena, Chase, artUrl, kartArtUrl, KART_ART as KART_ART_V } from './draw.js';
import { CUPS, RACES as RACES_GP, VS_RACES as VS_RACES_N } from './engine.js';
import { saveKey, record, recordCup, isUnlocked, UNLOCKS } from './save.js';
const recOf = (p) => (p ? record(saveKey(p.person, p.name)) : null);
const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };
import { sfx, unlock, isMuted, setMuted } from '../tanks/sound.js';
import { escapeHtml as esc } from '../../js/catalog.js';
import { pickRobots, spriteHtml } from '../../js/people.js';

const SOLO_PAGE = /solo\.html$/.test(location.pathname);
const colorOf = (s, id) => { const c = s.cpus?.find((x) => x.id === id); return COLORS[(c ? c.c : s.colors?.[id] ?? 0) % COLORS.length]; };
/** Players plus this cup's robot karts, for names on the standings. */
const withCpus = (s, players) => [...players, ...(s.cpus || []).filter((c) => !players.some((p) => p.id === c.id)).map((c) => ({ id: c.id, name: c.name, person: c.person, bot: true, cpu: true }))];
const colorName = (s, id) => COLOR_NAMES[(s.colors?.[id] ?? 0) % COLOR_NAMES.length];
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Someone';
const dot = (c) => `<span class="kt-dot" style="--c:${c}"></span>`;
const ord = (n) => (n ? `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th'}` : '–');
const ITEM_ART = { boost: 'rocket', oil: 'oil', die: 'item-die', shield: 'item-shield', chips: 'item-chips', zap: 'item-zap', seek: 'item-seek', dice3: 'item-dice3', gold: 'item-gold', joker: 'item-joker', torpedo: 'torpedo', ace: 'card-ace' };
const ITEM_ICON = Object.fromEntries(Object.entries(ITEM_ART).map(([k, v]) => [k, `<img src="${artUrl(v)}" alt="${k}">`]));
const ROULETTE = ['boost', 'oil', 'die', 'shield', 'gold', 'chips', 'seek', 'joker', 'dice3', 'ace'];
const MODE_INFO = {
  gp: { icon: '🏆', name: 'Grand Prix', text: 'Race a cup of tracks, points for every place' },
  vs: { icon: '🏁', name: 'VS Race', text: '4 races on the tracks you pick' },
  battle: { icon: '🎈', name: 'Balloon Battle', text: '3 balloons each, items pop them, last kart standing' },
  time: { icon: '⏱️', name: 'Time Trial', text: '3 rockets, no one in your way, beat the family\'s best lap' },
};
const MODE_ICON = { gp: 'mode-gp', vs: 'mode-vs', battle: 'mode-battle', time: 'mode-time' };
const micon = (id) => `<img class="kt-micon" src="${artUrl(MODE_ICON[id])}" alt="">`;
const sicon = (n) => `<img class="kt-sicon" src="${artUrl('set-' + n)}" alt="">`;
const CARD_ART = 15;   // tracks with a ChatGPT course card so far; the rest show their map
const cardImg = (n, cls = 'kt-thumb') => {
  const t = /^card-t(\d+)$/.exec(n);
  if (t && Number(t[1]) >= CARD_ART) return `<div class="${cls || 'kt-mini'} kt-svgthumb">${thumbSvg('track', Number(t[1]))}</div>`;
  return `<img class="${cls}" src="${artUrl(n)}" alt="" loading="lazy">`;
};
const SIM_MODE = { gp: 'race', vs: 'race', battle: 'battle', time: 'time' };
const raceKey = (s) => `${s.round}:${s.rid || 0}`;
const fmtTime = (t) => (t > 0 ? `${Math.floor(t / 60) ? `${Math.floor(t / 60)}:` : ''}${(t % 60).toFixed(2).padStart(Math.floor(t / 60) ? 5 : 4, '0')}` : '–');
const teamOf = (s, id) => (s.teams ? s.team?.[id] : undefined);
const trackName = (s) => (s.track < 0 ? ARENAS[(-s.track - 1) % ARENAS.length].name : TRACKS[(s.track ?? 0) % TRACKS.length].name);
const r2 = (v) => Math.round(v * 100) / 100;
// Follow cam: turn with your kart (default) or keep the track north-up. Remembered per phone.
const CAM_KEY = 'kt-cam-north';
const camRotate = () => { try { return localStorage.getItem(CAM_KEY) !== '1'; } catch { return true; } };
const toggleCam = () => { try { localStorage.setItem(CAM_KEY, camRotate() ? '1' : '0'); } catch { /* fine */ } };
// Follow cam zoom: − shows more of the track, + gets closer. Remembered per phone.
const ZOOMS = [0.45, 0.6, 0.8, 1, 1.25, 1.6];
const zoomStep = () => { try { const v = Number(localStorage.getItem('kt-zoom')); return Number.isInteger(v) && ZOOMS[v] ? v : 3; } catch { return 3; } };
const zoomVal = () => ZOOMS[zoomStep()];
const setZoom = (d) => { const v = Math.max(0, Math.min(ZOOMS.length - 1, zoomStep() + d)); try { localStorage.setItem('kt-zoom', String(v)); } catch { /* fine */ } return v; };

function styles() {
  if (document.getElementById('kt-css')) return;
  const st = document.createElement('style');
  st.id = 'kt-css';
  st.textContent = `
  body.in-game .page:has(.kt-tv) { max-width: none; }
  .kt-tv { display: flex; flex-direction: column; gap: .4rem; }
  .kt-hud { display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; align-items: center; }
  .kt-chip { display: inline-flex; align-items: center; gap: .35rem; background: rgba(0,0,0,.35); padding: .2rem .65rem; border-radius: 99px; font-weight: 700; border: 0; color: inherit; }
  .kt-chip b { color: var(--gold); }
  .kt-dot { display: inline-block; width: .85rem; height: .85rem; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 2px rgba(255,255,255,.7); flex: none; }
  .kt-arena { position: relative; flex: 1; min-height: 0; display: flex; }
  .kt-stage { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; }
  .kt-stage canvas { display: block; border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,.5); }
  .kt-side { position: absolute; left: .4rem; top: .4rem; display: grid; gap: .2rem; background: rgba(0,0,0,.5); border-radius: 12px; padding: .45rem .6rem; font-weight: 700; font-size: clamp(.8rem, 1.6vw, 1.15rem); pointer-events: none; }
  .kt-side:empty { display: none; }
  .kt-pick { display: flex; gap: .7rem; justify-content: center; flex-wrap: wrap; margin-top: .7rem; }
  .kt-setup { max-width: min(760px, 96%); }
  .kt-menu { background: linear-gradient(160deg, rgba(10,40,22,.72), rgba(6,20,12,.88)), url(${artUrl('menu-bg')}) center / cover; border: 3px solid var(--gold, #f5c542); border-radius: 22px; padding: .8rem 1.1rem 1rem;
    width: min(980px, 96%); max-height: 96%; overflow: hidden; color: #fff; text-align: center; box-shadow: 0 16px 50px rgba(0,0,0,.55); display: grid; gap: .6rem; }
  .kt-logo { font: italic 900 clamp(1.8rem, 5vw, 3.2rem)/1 var(--display, system-ui); letter-spacing: .02em; color: #fff; text-shadow: 0 4px 0 #0b2414, 0 0 18px rgba(245,197,66,.35); }
  .kt-logo b { color: var(--gold, #f5c542); }
  .kt-logo-img { height: clamp(64px, 13vh, 130px); justify-self: center; filter: drop-shadow(0 6px 10px rgba(0,0,0,.5)); margin: -.2rem 0 -.3rem; }
  .kt-micon { height: clamp(40px, 8vh, 72px); filter: drop-shadow(0 3px 4px rgba(0,0,0,.45)); }
  .kt-pickhead .kt-micon { height: 1.4em; vertical-align: middle; }
  .kt-sicon { height: 1.5em; vertical-align: middle; margin-right: .3em; }
  .kt-mode { background: rgba(0,0,0,.38); backdrop-filter: blur(2px); }
  .kt-card { background: rgba(0,0,0,.4) !important; }
  .kt-card .kt-thumb { object-fit: cover; border: 2px solid rgba(255,255,255,.35); }
  .kt-cupimgs { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 3px; width: 100%; }
  .kt-cupimgs img { width: 100%; aspect-ratio: 8 / 5; object-fit: cover; border-radius: 5px; }
  .kt-wait { opacity: .8; font-weight: 700; }
  .kt-modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: .55rem; }
  .kt-mode { display: grid; justify-items: center; gap: .15rem; padding: .7rem .5rem; border-radius: 16px; border: 3px solid rgba(255,255,255,.18); color: #fff;
    background: linear-gradient(180deg, rgba(255,255,255,.12), rgba(255,255,255,.04)); font: inherit; transition: transform .12s; }
  .kt-mode i { font-style: normal; font-size: clamp(1.8rem, 5vw, 2.8rem); line-height: 1.1; }
  .kt-mode b { font: 800 clamp(1rem, 2.4vw, 1.3rem) var(--display, system-ui); }
  .kt-mode small { opacity: .8; font-size: .8rem; line-height: 1.2; }
  .kt-mode.on, .kt-card.on { border-color: var(--gold, #f5c542); background: linear-gradient(180deg, rgba(245,197,66,.35), rgba(245,197,66,.1)); transform: scale(1.03); box-shadow: 0 0 0 3px rgba(245,197,66,.25); }
  .kt-set { display: grid; gap: .35rem; justify-items: center; }
  .kt-set > div { display: flex; flex-wrap: wrap; gap: .35rem; align-items: center; justify-content: center; }
  .kt-set span { font-weight: 800; opacity: .75; min-width: 4.2em; text-align: right; margin-right: .2rem; }
  .kt-next { justify-self: center; min-width: 12rem; }
  .kt-pickhead { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: .5rem; }
  .kt-pickhead h2 { margin: 0; font: 800 clamp(1.3rem, 3.4vw, 2rem) var(--display, system-ui); }
  .kt-back { justify-self: start; background: rgba(255,255,255,.1); border: 2px solid rgba(255,255,255,.25); color: #fff; border-radius: 99px; padding: .35rem .8rem; font: 700 .95rem inherit; }
  .kt-cc { justify-self: end; font-weight: 800; color: var(--gold, #f5c542); }
  .kt-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: .55rem; }
  .kt-card { display: grid; justify-items: center; align-content: start; gap: .3rem; padding: .5rem; border-radius: 14px; border: 3px solid rgba(255,255,255,.18); background: rgba(255,255,255,.07); color: #fff; font: inherit; transition: transform .12s; }
  .kt-card b { font-weight: 800; }
  .kt-card small { opacity: .75; font-size: .75rem; line-height: 1.2; }
  .kt-cupicon { font-size: clamp(2.2rem, 6vw, 3.4rem); line-height: 1.3; }
  .kt-thumb { width: 100%; aspect-ratio: 8 / 5; display: block; border-radius: 8px; }
  .kt-mode[disabled], .kt-card[disabled], .kt-tog[disabled] { cursor: default; }
  .kt-pause .col { flex-direction: column; align-items: stretch; }
  @media (max-width: 520px) { .kt-modes, .kt-cards { grid-template-columns: 1fr 1fr; } .kt-mode small { display: none; } .kt-thumb { aspect-ratio: 8 / 5; } .kt-set span { min-width: 0; } }
  .kt-opts { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: .5rem; margin: .4rem 0 .6rem; }
  .kt-opt { display: grid; gap: .15rem; text-align: left; padding: .6rem .8rem; border-radius: 12px; border: 2px solid rgba(255,255,255,.25); background: rgba(255,255,255,.08); color: #fff; font: inherit; }
  .kt-opt small { opacity: .8; font-size: .82em; line-height: 1.25; }
  .kt-opt.on, .kt-tog.on { border-color: var(--gold, #f5c542); background: rgba(245,197,66,.22); }
  .kt-row { display: flex; flex-wrap: wrap; gap: .4rem .5rem; align-items: center; justify-content: center; margin-bottom: .7rem; font-weight: 700; }
  .kt-row span { opacity: .8; margin-left: .4rem; }
  .kt-tog { padding: .4rem .8rem; border-radius: 99px; border: 2px solid rgba(255,255,255,.25); background: rgba(255,255,255,.08); color: #fff; font: 700 .95rem inherit; }
  .kt-teams { display: flex; gap: 1.2rem; justify-content: center; margin-top: .5rem; font-weight: 800; }
  .kt-teams b, .kt-fam b { color: var(--gold, #f5c542); }
  .kt-fam { margin-top: .6rem; padding-top: .5rem; border-top: 1px solid rgba(255,255,255,.2); display: grid; gap: .1rem; font-weight: 700; }
  .kt-final h2 { margin-top: .2rem; }
  .kt-podium { position: relative; width: min(340px, 70vw); margin: 4.5rem auto 0; }
  .kt-podium img { width: 100%; display: block; }
  .kt-pod { position: absolute; transform: translate(-50%, -100%); display: grid; justify-items: center; font-weight: 800; font-size: .85rem; }
  .kt-pod.p1 { left: 50%; top: 14%; } .kt-pod.p2 { left: 19%; top: 38%; } .kt-pod.p3 { left: 82%; top: 47%; }
  .kt-ctl button .ic { position: relative; display: block; }
  .kt-ctl button .ic .em { font-size: 1.6em; line-height: 1; }
  .kt-ctl [data-k=i].rolling { animation: ktroll .18s linear infinite; border-color: #fff; }
  @keyframes ktroll { 50% { transform: scale(1.06); } }
  .kt-ctl button .ic .x { position: absolute; right: -.2em; bottom: -.2em; font-style: normal; font-size: .55em; background: #111; border-radius: 99px; padding: 0 .3em; }
  .kt-stage.chase { display: block; }
  .kt-stage.chase canvas { border-radius: 0; box-shadow: none; }
  .kt-side .lap { color: var(--gold); font-weight: 800; }
  .kt-side .row { display: flex; align-items: center; gap: .4rem; }
  .kt-side .row i { font-style: normal; width: 2.2em; opacity: .85; }
  .kt-over { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; pointer-events: none; }
  .kt-over > * { pointer-events: auto; }
  .kt-banner { background: rgba(10, 32, 20, .92); color: #fff; border: 3px solid var(--gold, #f5c542); border-radius: 18px; padding: .9rem 1.4rem; text-align: center; max-width: 92%; max-height: 92%; overflow: hidden; box-shadow: 0 12px 40px rgba(0,0,0,.5); }
  .kt-banner h2 { margin: .1rem 0 .4rem; font: 800 clamp(1.3rem, 3.6vw, 2.5rem) var(--display, system-ui); }
  .kt-banner .sub { opacity: .8; font-weight: 700; }
  .kt-count { font: 800 clamp(2.6rem, 9vw, 5.5rem)/1 var(--display, system-ui); color: var(--gold, #f5c542); min-height: 1em; }
  .kt-grid { display: flex; flex-wrap: wrap; gap: .2rem .8rem; justify-content: center; margin-top: .4rem; }
  .kt-grid figure { margin: 0; display: grid; justify-items: center; font-weight: 700; font-size: .9rem; }
  .kt-table { display: grid; grid-template-columns: auto auto 1fr auto auto; gap: .15rem .7rem; text-align: left; font-weight: 700; align-items: center; margin: .3rem auto 0; }
  .kt-table .pts { color: var(--gold, #f5c542); text-align: right; }
  .kt-table .gain { opacity: .75; text-align: right; }
  .kt-table .me { color: #ffeb3b; }
  /* Phone controller */
  .kt-phone { display: flex; flex-direction: column; gap: .5rem; touch-action: none; user-select: none; -webkit-user-select: none; }
  .kt-table.many { grid-template-columns: repeat(2, auto auto 1fr auto auto); column-gap: .6rem; font-size: .9em; }
  .kt-me { display: flex; align-items: center; gap: .6rem; font-weight: 800; justify-content: space-between; }
  .kt-me .who { display: flex; align-items: center; gap: .45rem; min-width: 0; }
  .kt-me .who span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .kt-place { font: 800 clamp(1.8rem, 9vw, 3rem)/1 var(--display, system-ui); color: var(--gold, #f5c542); }
  .kt-place small { font-size: .45em; color: #fff; opacity: .8; margin-left: .3em; }
  .kt-msg { text-align: center; font-weight: 700; min-height: 1.3em; }
  .kt-ctl { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-end; touch-action: none; }
  .kt-ctl .grp { display: flex; gap: .7rem; }
  .kt-ctl button { width: var(--b, min(24vw, 110px)); aspect-ratio: 1; border-radius: 50%; border: 3px solid rgba(255,255,255,.35); background: rgba(255,255,255,.12); color: #fff;
    font: 800 clamp(1rem, 5vw, 1.9rem) var(--display, system-ui); touch-action: none; display: grid; place-items: center; padding: 0; line-height: 1.05; }
  .kt-ctl button .ic img { width: 62%; height: auto; display: block; margin: 0 auto; pointer-events: none; }
  .kt-ctl button small { display: block; font-size: .5em; opacity: .85; }
  .kt-ctl [data-k=d] { font-size: clamp(.8rem, calc(var(--b, 100px) * .22), 1.5rem); }
  .kt-ctl button.on { background: var(--me, #f5c542); color: #111; border-color: #fff; }
  .kt-ctl [data-k=i] { border-color: var(--gold, #f5c542); }
  .kt-ctl [data-k=i].has { background: rgba(245,197,66,.3); }
  .kt-ctl.tilting .kt-joy { visibility: hidden; }
  .kt-ctl .acts { margin-left: auto; }
  /* Floating joystick: touch anywhere in this zone and the stick appears under your thumb. */
  .kt-joy { position: relative; flex: 1; max-width: 55%; align-self: stretch; min-height: calc(var(--b, 100px) * 1.4); touch-action: none; pointer-events: auto; --r: calc(var(--b, 100px) * .75); }
  .kt-joy-base { position: absolute; left: calc(var(--r) * 1.2); top: calc(100% - var(--r) * 1.15); width: calc(var(--r) * 2); height: calc(var(--r) * 2); transform: translate(-50%, -50%);
    border-radius: 50%; border: 3px solid rgba(255,255,255,.35); background: rgba(0,0,0,.22); opacity: .55; pointer-events: none; transition: opacity .15s; }
  .kt-joy-base i { position: absolute; top: 50%; width: 0; height: 0; border: calc(var(--r) * .14) solid transparent; transform: translateY(-50%); opacity: .7; }
  .kt-joy-base i:first-child { left: 6%; border-right-color: #fff; border-left-width: 0; }
  .kt-joy-base i:nth-child(2) { right: 6%; border-left-color: #fff; border-right-width: 0; }
  .kt-joy-knob { position: absolute; left: 50%; top: 50%; width: calc(var(--r) * .95); height: calc(var(--r) * .95); margin: calc(var(--r) * -.475); border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #fff, #d9d9d9 55%, #9e9e9e); box-shadow: 0 4px 10px rgba(0,0,0,.45); }
  .kt-joy.on .kt-joy-base { opacity: 1; transition: none; }
  .kt-tilt { align-self: center; background: rgba(0,0,0,.3); border: 0; color: #fff; padding: .45rem .9rem; border-radius: 99px; font-weight: 700; }
  .kt-tilt.on { background: var(--gold, #f5c542); color: #111; }
  /* Solo and nearby: the race on top, buttons under it (sideways: buttons over the corners). */
  .kt-solo { position: relative; display: flex; flex-direction: column; gap: .35rem; touch-action: none; user-select: none; -webkit-user-select: none; }
  .kt-solo .kt-bar { display: flex; align-items: center; gap: .6rem; font-weight: 800; }
  .kt-solo .kt-bar .grow { flex: 1; }
  .kt-solo .kt-bar button { background: rgba(0,0,0,.35); border: 0; color: #fff; border-radius: 8px; padding: .25rem .55rem; font-size: 1rem; min-width: 2.2rem; }
  .kt-solo .kt-bar [data-zoom] { font-size: 1.3rem; font-weight: 800; line-height: 1; padding: .2rem .5rem; }
  .kt-solo .kt-ctl { --b: min(21vw, 92px, 12dvh); }
  .kt-ctl [data-k=i].has { background: url(${artUrl('item-frame')}) center / 108% auto no-repeat, rgba(0,0,0,.35); border-radius: 22%; }
  .kt-rot { display: none; }
  @media (orientation: portrait) {
    .kt-solo:not(.upright-ok) .kt-rot { display: grid; position: absolute; top: 0; right: 0; bottom: 0; left: 0; z-index: 5; place-content: center; justify-items: center; gap: .5rem; text-align: center;
      background: rgba(8,28,16,.94); border-radius: 16px; padding: 1rem; }
    .kt-rot div { font-size: 3.5rem; animation: ktrot 1.6s ease-in-out infinite; }
    .kt-rot b { font-size: 1.3rem; } .kt-rot span { opacity: .8; }
  }
  @keyframes ktrot { 0%, 30% { transform: rotate(0); } 60%, 100% { transform: rotate(-90deg); } }
  /* Sideways phones: a compact menu that fits a short, wide screen. */
  @media (orientation: landscape) and (max-height: 540px) {
    .kt-menu { padding: .45rem .8rem .6rem; gap: .35rem; max-height: 98%; }
    .kt-logo { font-size: 1.5rem; }
    .kt-logo-img { height: 52px; margin: 0; } .kt-micon { height: 34px; } .kt-sicon { height: 1.2em; }
    .kt-modes { grid-template-columns: repeat(4, 1fr); gap: .4rem; }
    .kt-mode { padding: .35rem .3rem; } .kt-mode i { font-size: 1.5rem; } .kt-mode b { font-size: .95rem; } .kt-mode small { display: none; }
    .kt-set { grid-template-columns: 1fr 1fr; gap: .25rem .8rem; } .kt-set span { min-width: 0; }
    .kt-tog { padding: .25rem .6rem; font-size: .85rem; }
    .kt-cards { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .4rem; } .kt-card { padding: .3rem; } .kt-card small { display: none; } .kt-card b { font-size: .8rem; }
    .kt-cupicon { font-size: 1.8rem; line-height: 1.1; }
    .kt-pickhead h2 { font-size: 1.2rem; }
    .kt-next, .kt-menu .btn-big { padding: .4rem 1.2rem; font-size: 1rem; min-width: 0; }
    .kt-phone .kt-ctl { --b: min(22vw, 34vh, 120px); }
  }
  @media (orientation: landscape) and (max-height: 600px) {
    /* Sideways phone: the race fills the whole screen, bar on top, buttons in the corners. */
    .kt-solo { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 30; background: #0b1a12; gap: 0;
      padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
    .kt-solo .kt-bar { position: absolute; top: .3rem; left: calc(.5rem + env(safe-area-inset-left)); right: calc(.5rem + env(safe-area-inset-right)); z-index: 3; pointer-events: none; text-shadow: 0 1px 3px #000; }
    .kt-solo .kt-bar button { pointer-events: auto; }
    .kt-solo .kt-arena { flex: 1; min-height: 0; }
    .kt-solo .kt-arena canvas { border-radius: 0; }
  }
  .kt-solo.menu .kt-ctl, .kt-solo.menu .kt-tilt { display: none; }
  .kt-solo.menu .kt-bar { display: none; }
  body:has(.kt-solo) .solo-bar { display: none !important; }
  /* ---- Main menu: big buttons down the left, the race picture behind (blurred on the left) ---- */
  .kt-m { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; grid-template-columns: minmax(250px, 42%) 1fr; color: #fff; text-align: left;
    background: url(${artUrl('menu-bg')}) center / cover; border-radius: inherit; overflow: hidden; }
  .kt-m-left { display: flex; flex-direction: column; gap: clamp(.25rem, 1.2vh, .7rem); padding: clamp(.5rem, 2.5vh, 1.6rem) clamp(.7rem, 2.4vw, 2rem);
    background: linear-gradient(90deg, rgba(4,18,10,.82), rgba(4,18,10,.55) 75%, rgba(4,18,10,0)); min-height: 0; }
  .kt-m-logo { height: clamp(44px, 15vh, 150px); align-self: flex-start; filter: drop-shadow(0 6px 10px rgba(0,0,0,.55)); }
  .kt-m-title { font: 900 clamp(1rem, 3.6vh, 2rem)/1.1 var(--display, system-ui); text-shadow: 0 2px 6px #000; display: flex; align-items: center; gap: .4rem; }
  .kt-m-title .kt-micon { height: 1.5em; }
  .kt-m-wait { font-weight: 700; opacity: .85; }
  .kt-m-list { display: grid; gap: clamp(.3rem, 1.4vh, .8rem); min-height: 0; }
  .kt-b { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: .7rem; width: 100%; text-align: left; cursor: pointer;
    background: linear-gradient(180deg, #ffffff, #dbe4ee); color: #13233b; border: 3px solid #fff; border-radius: 16px;
    padding: clamp(.2rem, 1vh, .55rem) .9rem; box-shadow: 0 4px 0 #7f90a6, 0 8px 18px rgba(0,0,0,.35); font: inherit; transition: transform .12s, box-shadow .12s; }
  .kt-b img { height: clamp(28px, 7vh, 64px); width: clamp(28px, 7vh, 64px); object-fit: contain; }
  .kt-b b { display: block; font: 900 clamp(.95rem, 3.1vh, 1.7rem)/1.1 var(--display, system-ui); }
  .kt-b small { display: block; font-size: clamp(.65rem, 1.9vh, 1rem); opacity: .7; line-height: 1.2; }
  .kt-b.on { background: linear-gradient(180deg, #fff7cf, #ffd54a); border-color: #ffe27a; box-shadow: 0 0 0 3px #f5b800, 0 4px 0 #a67c00, 0 8px 18px rgba(0,0,0,.35); }
  .kt-b:not([disabled]):hover { transform: translateX(8px); outline: none; }
  /* The TV remote's place: the button you're on lights up gold (the remembered pick just keeps a gold edge). */
  .kt-b:not([disabled]):focus { transform: translateX(10px) scale(1.02); outline: none; background: linear-gradient(180deg, #fff7cf, #ffd54a); border-color: #ffe27a; box-shadow: 0 0 0 4px #f5b800, 0 0 22px rgba(255,213,74,.7), 0 4px 0 #a67c00; }
  .kt-m-list:focus-within .kt-b.on:not(:focus) { background: linear-gradient(180deg, #ffffff, #dbe4ee); box-shadow: 0 0 0 3px #f5b800, 0 4px 0 #7f90a6; }
  .kt-tv button:focus, .kt-m button:focus, .kt-solo button:focus { outline: 4px solid #ffd54a; outline-offset: 3px; }
  .kt-tv .kt-b:focus, .kt-m .kt-b:focus { outline: none; }
  .kt-b:not([disabled]):active { transform: translate(8px, 3px); box-shadow: 0 1px 0 #7f90a6; }
  .kt-b[disabled] { cursor: default; }
  .kt-m-foot { margin-top: auto; display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
  .kt-back { background: rgba(0,0,0,.55); color: #fff; border: 2px solid rgba(255,255,255,.5); border-radius: 99px; padding: .3rem .9rem; font: 800 clamp(.8rem, 2.2vh, 1.1rem) system-ui; cursor: pointer; }
  .kt-m-tog { display: flex; align-items: center; gap: .45rem; background: rgba(0,0,0,.55); border-radius: 99px; padding: .25rem .8rem .25rem .5rem; font-weight: 800; }
  .kt-m-tog small { opacity: .75; font-weight: 600; }
  .kt-sw { width: 3rem; height: 1.6rem; border-radius: 99px; border: 2px solid #fff; background: #555; position: relative; cursor: pointer; padding: 0; }
  .kt-sw i { position: absolute; top: 2px; left: 2px; width: 1.2rem; height: 1.2rem; border-radius: 50%; background: #fff; transition: left .15s; }
  .kt-sw.on { background: #43a047; } .kt-sw.on i { left: calc(100% - 1.2rem - 2px); }
  .kt-m-right { display: grid; place-items: center; padding: 1rem; }
  .kt-wifi { background: rgba(6,20,40,.88); border: 3px solid #ffd54a; border-radius: 20px; padding: clamp(.6rem, 3vh, 1.6rem); max-width: 30rem; text-align: center; box-shadow: 0 12px 40px rgba(0,0,0,.5); }
  .kt-wifi .ic { font-size: clamp(2rem, 9vh, 4rem); line-height: 1; }
  .kt-wifi h3 { margin: .3rem 0; font-size: clamp(1rem, 3.4vh, 1.6rem); } .kt-wifi p { margin: 0 0 .7rem; opacity: .9; font-size: clamp(.8rem, 2.3vh, 1.1rem); }
  .kt-wifi-btns { display: flex; gap: .6rem; justify-content: center; flex-wrap: wrap; } .kt-wifi .btn-big { padding: .4rem 1.2rem; font-size: clamp(.9rem, 2.6vh, 1.2rem); }
  /* ---- Course screen: its own background, a wall of pictures ---- */
  .kt-c { container-type: size; position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: flex; flex-direction: column; gap: clamp(.3rem, 1.5vh, .8rem); padding: clamp(.4rem, 2vh, 1.4rem) clamp(.6rem, 2vw, 2rem); color: #fff; overflow: hidden;
    background: repeating-conic-gradient(rgba(255,255,255,.045) 0 25%, transparent 0 50%) 0 0 / 64px 64px, radial-gradient(ellipse at 50% 20%, #2949a8, #0b1538 75%); border-radius: inherit; }
  .kt-c-head { display: flex; align-items: center; gap: .8rem; }
  .kt-c-head h2 { flex: 1; margin: 0; font: 900 clamp(1rem, 4vh, 2.1rem)/1.1 var(--display, system-ui); display: flex; align-items: center; gap: .4rem; text-shadow: 0 2px 6px #000; }
  .kt-c-head h2 .kt-micon { height: 1.4em; }
  .kt-cc-chip { background: #ffd54a; color: #3a2a00; font-weight: 900; border-radius: 99px; padding: .15rem .7rem; }
  .kt-c-sub { opacity: .8; font-weight: 600; font-size: clamp(.75rem, 2.2vh, 1rem); }
  .kt-tabs { display: flex; gap: .4rem; flex-wrap: wrap; }
  .kt-tab { background: rgba(255,255,255,.12); color: #fff; border: 2px solid rgba(255,255,255,.35); border-radius: 99px; padding: .25rem .9rem; font: 800 clamp(.8rem, 2.4vh, 1.15rem) system-ui; cursor: pointer; }
  .kt-tab.on { background: #ffd54a; color: #3a2a00; border-color: #fff3b0; }
  .kt-c-cards { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(clamp(96px, 17cqw, 300px), 1fr)); gap: clamp(.4rem, 1.4vh, .9rem); align-content: start; }
  .kt-c.many .kt-c-cards { grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: clamp(.25rem, 1vh, .6rem); }
  .kt-c.many .kt-cc b { font-size: clamp(.6rem, 1.9vh, 1rem); }
  .kt-c.many .kt-cc { padding: .2rem; border-width: 2px; }
  .kt-kc.locked { opacity: .55; cursor: default; }
  .kt-kimg { position: relative; } .kt-lock { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; font-size: clamp(1.4rem, 6vh, 3rem); }
  .kt-kc.locked .kt-kimg img { filter: grayscale(1) brightness(.5); }
  .kt-locktext { font-size: clamp(.55rem, 1.8vh, .85rem); text-align: center; opacity: .9; }
  .kt-cc { position: relative; } .kt-medal { position: absolute; top: .2rem; right: .3rem; font-size: clamp(1.1rem, 4vh, 2rem); filter: drop-shadow(0 2px 2px #000); }
  .kt-rec { background: rgba(6,20,40,.82); border: 3px solid #ffd54a; border-radius: 18px; padding: clamp(.5rem, 2vh, 1.2rem); min-width: 14rem; box-shadow: 0 10px 30px rgba(0,0,0,.45); }
  .kt-rec h3 { margin: 0 0 .4rem; font-size: clamp(.9rem, 3vh, 1.4rem); }
  .kt-recgrid { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: .1rem .5rem; align-items: baseline; font-size: clamp(.7rem, 2.2vh, 1rem); }
  .kt-recgrid b { font-size: 1.4em; color: #ffd54a; text-align: right; }
  .kt-trophies { margin-top: .4rem; font-size: clamp(.9rem, 3vh, 1.4rem); font-weight: 800; }
  .kt-recnote { opacity: .8; font-size: clamp(.65rem, 2vh, .95rem); margin-top: .2rem; }
  .kt-unlock { margin-top: .5rem; padding: .4rem .8rem; border-radius: 12px; background: rgba(255,213,74,.2); border: 2px solid #ffd54a; font-weight: 800; }
  .kt-stage.replay::after { content: '⏪ REPLAY'; position: absolute; top: .6rem; left: 50%; transform: translateX(-50%); background: rgba(229,57,53,.9); color: #fff; font: 900 clamp(.9rem, 3vh, 1.5rem) system-ui; padding: .2rem .9rem; border-radius: 99px; letter-spacing: .1em; pointer-events: none; animation: ktblink 1s steps(2) infinite; }
  @keyframes ktblink { 50% { opacity: .55; } }
  .kt-tcols { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  .kt-tcol { display: flex; flex-direction: column; gap: .4rem; border: 3px solid var(--tc); border-radius: 16px; background: color-mix(in srgb, var(--tc) 18%, rgba(0,0,0,.4)); padding: .5rem .8rem; min-height: 0; }
  .kt-tcol h3 { margin: 0; font-size: clamp(1rem, 3.4vh, 1.6rem); }
  .kt-tlist { flex: 1; min-height: 0; overflow: hidden; display: grid; align-content: start; gap: .25rem; font-weight: 800; font-size: clamp(.8rem, 2.6vh, 1.2rem); }
  .kt-tlist > div { display: flex; align-items: center; gap: .4rem; } .kt-tlist > div.me span { color: #ffd54a; }
  .kt-tlist i { opacity: .6; }
  .kt-tjoin { align-self: stretch; padding: .45rem; border-radius: 12px; border: 2px solid #fff; background: var(--tc); color: #fff; font: 900 clamp(.9rem, 2.8vh, 1.3rem) system-ui; cursor: pointer; }
  .kt-tjoin.on { box-shadow: 0 0 0 3px #ffd54a; }
  .kt-kgrid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: clamp(.3rem, 1.2vh, .8rem); }
  .kt-kc { min-width: 0; min-height: 0; display: grid; grid-template-rows: auto auto auto auto; align-content: start; gap: .15rem; padding: .3rem .5rem; border-radius: 14px; border: 3px solid rgba(255,255,255,.25); background: rgba(0,0,0,.35); color: #fff; font: inherit; cursor: pointer; text-align: left; }
  .kt-kc.on { border-color: #ffd54a; background: rgba(255,213,74,.18); box-shadow: 0 0 0 3px rgba(255,213,74,.35); }
  .kt-kc b { font-size: clamp(.7rem, 2.3vh, 1.1rem); text-align: center; }
  /* A fixed height for the kart picture: older TV browsers squash a stretchy grid row to nothing. */
  .kt-kimg { position: relative; height: clamp(44px, 14vh, 150px); margin: 6px 8px; border-radius: 50%; }
  .kt-kimg img { display: block; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 3px 4px rgba(0,0,0,.5)); }
  /* Who picked this kart: a ring of their color around it (one ring each). */
  .kt-kimg.picked { box-shadow: var(--rings); background: rgba(255,255,255,.08); }
  .kt-who { font-size: clamp(.55rem, 1.6vh, .8rem); font-weight: 800; text-align: center; min-height: 1.1em; }
  .kt-stats { display: grid; grid-template-columns: auto 1fr; gap: 1px .4rem; align-items: center; font-size: clamp(.5rem, 1.6vh, .8rem); opacity: .9; }
  .kt-bar5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2px; }
  .kt-bar5 u { height: clamp(4px, 1vh, 9px); border-radius: 2px; background: rgba(255,255,255,.18); }
  .kt-bar5 u.on { background: #ffd54a; }
  .kt-who { display: flex; gap: 2px; justify-content: center; min-height: .7em; }
  .kt-next2 { background: linear-gradient(#ffe27a, #f5b800); color: #3a2a00; border: 2px solid #fff3b0; border-radius: 99px; padding: .3rem 1.2rem; font: 900 clamp(.9rem, 2.8vh, 1.4rem) system-ui; cursor: pointer; }
  .kt-cc { min-width: 0; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr); gap: .25rem; justify-items: center; padding: .35rem; border-radius: 14px; border: 3px solid rgba(255,255,255,.28); background: rgba(0,0,0,.35); color: #fff; font: inherit; cursor: pointer; transition: transform .12s, border-color .12s; }
  .kt-cc b { font-weight: 900; font-size: clamp(.75rem, 2.3vh, 1.15rem); line-height: 1.1; text-align: center; }
  .kt-cc small { opacity: .75; font-size: clamp(.6rem, 1.8vh, .9rem); }
  .kt-cc .kt-thumb, .kt-cc .kt-cupimgs, .kt-dice { width: 100%; aspect-ratio: 8 / 5; border-radius: 9px; object-fit: cover; display: grid; border: 0; }
  .kt-cc:not([disabled]):hover, .kt-cc:not([disabled]):focus-visible { border-color: #ffd54a; transform: scale(1.04); outline: none; box-shadow: 0 0 0 3px rgba(255,213,74,.4); }
  .kt-cc[disabled] { cursor: default; }
  .kt-cupimgs { grid-template-columns: repeat(3, 1fr); grid-auto-rows: 1fr; gap: 2px; overflow: hidden; }
  .kt-cupimgs img { width: 100%; height: 100%; object-fit: cover; border-radius: 0; aspect-ratio: auto; }
  .kt-svgthumb { display: block; overflow: hidden; } .kt-svgthumb svg { width: 100%; height: 100%; display: block; }
  .kt-cupimgs .kt-svgthumb { width: 100%; height: 100%; }
  .kt-dice { place-items: center; font-size: clamp(2rem, 9vh, 4.5rem); background: linear-gradient(135deg, #7b1fa2, #e91e63 50%, #ff9800); }
  @media (orientation: portrait) { .kt-m { grid-template-columns: 1fr; } .kt-m-left { background: linear-gradient(180deg, rgba(4,18,10,.8), rgba(4,18,10,.55)); } .kt-m-right:empty { display: none; } }
  @media (orientation: landscape) {
    .kt-solo .kt-ctl { position: absolute; left: .3rem; right: .3rem; bottom: .3rem; pointer-events: none; --b: min(15vw, 17dvh, 100px); }
    .kt-solo .kt-ctl button { pointer-events: auto; background: rgba(0,0,0,.28); }
    .kt-solo .kt-joy { position: absolute; left: -.3rem; bottom: -.3rem; width: 50vw; height: 72dvh; max-width: none; }
    .kt-solo .kt-tilt { position: absolute; bottom: .3rem; left: 50%; transform: translateX(-50%); }
    .kt-solo .kt-place { font-size: 1.5rem; }
  }
  `;
  document.head.appendChild(st);
}
styles();

// ===================================================================================
// A race seen from another phone ("play nearby"): rebuilt from snapshots the hosting phone sends.
// ===================================================================================
class Mirror {
  /** me + input(): your own kart moves the moment you steer, then gets nudged to where the TV says it is. */
  constructor({ me = null, input = null } = {}) { this.v = null; this.map = {}; this.me = me; this.input = input; this.lastAt = 0; }
  apply(snap, lag = 0.12) {
    if (!snap) return;
    // Snapshots come two ways (direct line and Firebase): skip ones older than what we have.
    if (snap.r === this.round && snap.rid === this.rid && snap.at && snap.at <= this.lastAt) return;
    this.lastAt = snap.at || 0; this.lag = lag; this.rxAt = performance.now();
    if (!this.v || snap.tr !== this.trIdx || snap.r !== this.round || snap.rid !== this.rid || snap.m !== this.mode) {
      this.trIdx = snap.tr; this.round = snap.r; this.rid = snap.rid; this.mode = snap.m;
      const tr = snap.m === 'battle' ? buildArena(-snap.tr - 1) : buildTrack(TRACKS[snap.tr % TRACKS.length]);
      this.v = { tr, battle: snap.m === 'battle', karts: [], boxes: snap.m === 'time' ? [] : boxSpots(tr).map(([x, y]) => ({ x, y, t: 0 })), slicks: [], dice: [], t: 0 };
      this.map = {};
    }
    const v = this.v;
    v.t = snap.t || 0; this.tAt = performance.now();
    v.karts = (snap.k || []).map(([id, name, person, color, x, y, a, boost, dc, laps, pos, item, done, spin, sv, fl, balloons, ring, best, uses, idx, kart, z]) => {
      let k = this.map[id];
      if (!k) k = this.map[id] = { id, x, y, a, v: sv || 0 };
      fl = fl || 0;
      Object.assign(k, { name, person, color, tx: x, ty: y, ta: a, sv: sv || 0, boost, dc, laps, pos, item, done: !!done, spin: !!spin,
        shield: fl & 1 ? 1 : 0, small: fl & 2 ? 1 : 0, air: fl & 4 ? 1 : 0, out: !!(fl & 8), ouch: fl & 16 ? 1 : 0, win: !!(fl & 32),
        drift: fl & 64 ? -1 : fl & 128 ? 1 : 0, fall: fl & 256 ? 0.5 : 0, torp: fl & 512 ? 1 : 0, roll: fl & 1024 ? 1 : 0, holding: !!(fl & 2048),
        balloons: balloons ?? BALLOONS, ring: ring || '', best: best || 0, uses: uses || 0, idx: idx ?? -99, kart: kart || 0, z: z || 0 });
      return k;
    });
    v.slicks = (snap.sl || []).map(([x, y, kind]) => ({ x, y, kind: kind === 1 ? 'chips' : 'oil' }));
    v.dice = (snap.dc || []).map(([x, y, rot, kd]) => ({ x, y, rot, kind: kd === 2 ? 'ace' : kd === 1 ? 'seek' : 'die', ace: kd === 2 }));
    [...(snap.bx || '')].forEach((c, i) => { if (v.boxes[i]) v.boxes[i].t = c === '1' ? 0 : 1; });
  }
  view(dt) {
    if (!this.v) return null;
    this.v.t += dt;
    const f = Math.min(1, dt * 14);
    for (const k of this.v.karts) {
      if (k.id === this.me && !k.spin && this.input) { this.predict(k, dt); continue; }
      k.x += (k.tx - k.x) * f; k.y += (k.ty - k.y) * f;
      let d = k.ta - k.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      k.a += d * f;
    }
    return this.v;
  }
  predict(k, dt) {
    const inp = this.input() || {};
    const steer = Math.max(-1, Math.min(1, Number(inp.s) || 0));
    k.v += (k.sv - k.v) * Math.min(1, dt * 5);
    if (!k.done) k.a += steer * TURN * (inp.d ? 1.45 : 1) * Math.min(1, k.v / 110) * dt;
    k.x += Math.cos(k.a) * k.v * dt; k.y += Math.sin(k.a) * k.v * dt;
    // Where the TV's kart is by now (its snapshot is a little old), and drift toward that.
    const lag = (this.lag || 0.1) + (performance.now() - (this.rxAt || 0)) / 1000;
    const ex = k.tx + Math.cos(k.ta) * k.sv * lag, ey = k.ty + Math.sin(k.ta) * k.sv * lag;
    if (Math.hypot(ex - k.x, ey - k.y) > 70) { k.x = ex; k.y = ey; k.a = k.ta; return; }
    const p = Math.min(1, dt * 3);
    k.x += (ex - k.x) * p; k.y += (ey - k.y) * p;
    let d = k.ta - k.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    k.a += d * Math.min(1, dt * 2.5);
  }
}

function snapshot(r, s) {
  const flags = (k) => (k.shield > 0 ? 1 : 0) | (k.small > 0 ? 2 : 0) | (k.air > 0 ? 4 : 0) | (k.out ? 8 : 0) | (k.ouch > 0 ? 16 : 0) | (k.win ? 32 : 0)
    | (k.drift < 0 ? 64 : 0) | (k.drift > 0 ? 128 : 0) | (k.fall > 0 ? 256 : 0) | (k.torp > 0 ? 512 : 0) | (k.roll > 0 ? 1024 : 0) | (k.holding ? 2048 : 0);
  return {
    r: s.round, rid: s.rid || 0, tr: s.track, m: r.mode, t: r2(r.t), at: Date.now(),
    dc: r.dice.map((d) => [r2(d.x), r2(d.y), r2(d.rot), d.ace ? 2 : d.kind === 'seek' ? 1 : 0]),
    k: r.karts.map((k) => [k.id, k.name, k.person || '', k.color, r2(k.x), r2(k.y), r2(k.a), k.boost > 0 ? 1 : 0, r2(k.dc), k.laps, k.pos || 0, k.item || '', k.done ? 1 : 0, k.spin > 0 ? 1 : 0, Math.round(k.v), flags(k), k.balloons, k.ring || '', r2(k.best), k.uses, k.idx, k.kart || 0, r2(k.z || 0)]),
    sl: r.slicks.map((x) => [r2(x.x), r2(x.y), x.kind === 'chips' ? 1 : 0]),
    bx: r.boxes.map((b) => (b.t > 0 ? 0 : 1)).join(''),
  };
}

// ===================================================================================
// The race on a screen: the TV, the hosting phone, or your phone in solo.
// ===================================================================================
class Runner {
  constructor(root, { send, inputs, me = null, sound = true, buttons = false, rotate = false, source = null, broadcast = null, hud = null, compact = false, onMe = null, chase = false, solo = false }) {
    Object.assign(this, { root, send, inputs, me, sound, buttons, rotate, source, broadcast, hud, compact, onMe, chase, solo });
    root.innerHTML = `<div class="kt-stage${chase ? ' chase' : ''}"><canvas></canvas><div class="kt-side"></div><div class="kt-over"></div></div>`;
    this.stage = root.querySelector('.kt-stage');
    this.side = root.querySelector('.kt-side');
    this.over = root.querySelector('.kt-over');
    this.arena = chase ? new Chase(root.querySelector('canvas')) : new Arena(root.querySelector('canvas'));
    this.chaseMode = chase;
    this.race = null; this.round = -1; this.sent = -1; this.last = performance.now(); this.lastSnap = 0; this.lastHud = 0;
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.stage);
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }

  /** Follow cam screens: flip to the whole track and back (🗺️). */
  setWhole(on) {
    if (!this.chaseMode) return;
    const c = this.root.querySelector('canvas');
    this.arena = on ? new Arena(c) : new Chase(c);
    this.stage.classList.toggle('chase', !on);
    this.compact = true;
    this.fit();
  }

  fit() {
    const r = this.stage.getBoundingClientRect();
    this.arena.fit(r.width, r.height, this.rotate);
  }

  update(s, players, live = {}) {
    this.s = s; this.players = players;
    if (!this.recWired) { this.recWired = true; addEventListener('kt-record', () => { this.overKey = ''; if (this.s) this.overlay(this.s, this.players || []); }); }
    // End of a cup: the screen running the race adds it to everyone's record (once).
    if (!this.source && s.phase === 'over' && this.recRid !== s.rid && s.tally) {
      this.recRid = s.rid; this.unlockHtml = '';
      const order = Object.keys(s.points || {}).sort((a, b) => (s.points[b] || 0) - (s.points[a] || 0));
      const cupKey = s.mode === 'gp' && s.how !== 'random' ? `${s.cup}-${s.cc}` : '';
      const entries = Object.entries(s.tally).map(([id, t]) => {
        const p = players.find((x) => x.id === id);
        if (!p || p.bot) return null;
        return { key: saveKey(p.person, p.name), name: p.name, ...t, cup: cupKey, place: order.indexOf(id) + 1, battleWin: s.mode === 'battle' && order[0] === id };
      }).filter(Boolean);
      recordCup(entries).then((news) => {
        const lines = [];
        for (const e of entries) for (const i of news[e.key] || []) lines.push(`🔓 ${esc(e.name)} unlocked the <b>${esc(KARTS[i].name)}</b>!`);
        if (lines.length) { this.unlockHtml = `<div class="kt-unlock">${lines.join('<br>')}</div>`; this.overKey = ''; this.overlay(this.s, this.players || []); }
      });
    }
    if (!this.source && ['intro', 'play', 'result'].includes(s.phase) && raceKey(s) !== this.rk) this.newRace(s, players, live);
    if (s.phase === 'play' && !this.playing) { this.playing = true; if (this.sound) sfx('go'); }
    if (s.phase !== 'play') this.playing = false;
    // Menus hide the driving buttons so nothing sits on top of them.
    this.root.closest('.kt-solo')?.classList.toggle('menu', ['choose', 'over'].includes(s.phase) || !!s.paused);
    this.overlay(s, players);
  }

  newRace(s, players, live) {
    this.round = s.round; this.rid = s.rid || 0; this.rk = raceKey(s);
    const mode = SIM_MODE[s.mode] || 'race';
    const ids = (s.racers || []).filter((id) => players.some((p) => p.id === id));
    const racers = ids.map((id) => {
      const p = players.find((x) => x.id === id), team = teamOf(s, id);
      // Test robots on the TV pick their own kart at random.
      let kart = s.kartOf?.[id] ?? (live[id]?.bot ? (id.charCodeAt(id.length - 1) % KARTS.length) : 0);
      const rec = p && !live[id]?.bot ? recOf(p) : null;
      if (rec && !isUnlocked(rec, kart)) kart = 0;   // not unlocked yet
      return { id, name: p?.name || 'Racer', person: p?.person || '', color: colorOf(s, id), bot: live[id]?.bot || null, team, ring: team !== undefined ? TEAM_COLORS[team] : '', kart };
    });
    // Robot karts fill the grid to 10: the same robots all cup, chosen by the game (not in time trials).
    if (mode !== 'time') {
      let cpus = s.cpus || [];
      if (!cpus.length && racers.length < FIELD) cpus = pickRobots(FIELD - racers.length, racers.map((r) => r.name)).map((rb, i) => ({ id: `cpu${i}`, name: rb.name, person: rb.person, c: i + racers.length }));
      for (const c of cpus.slice(0, Math.max(0, FIELD - racers.length))) { const team = teamOf(s, c.id); racers.push({ id: c.id, name: c.name, person: c.person, color: COLORS[c.c % COLORS.length], cpu: true, bot: s.cpu || 'medium', kart: c.kart || 0, team, ring: team !== undefined ? TEAM_COLORS[team] : '' }); }
    }
    // Starting grid: first race, the people start at the back; after that, in the order you last finished.
    const last = s.last?.places;
    if (last && s.round > 1) racers.sort((a, b) => (last[a.id] || 99) - (last[b.id] || 99));
    else racers.sort((a, b) => (a.cpu ? 0 : 1) - (b.cpu ? 0 : 1));
    this.race = new Race({ track: s.track, racers, mode, cc: s.cc || 100, on: (t, d) => this.event(t, d) });
    this.race.standings().forEach((k, i) => { k.pos = i + 1; });
    this.arena.forget();
    this.sideKey = ''; this.started = false; this.dDown = {}; this.board = null; this.boardKey = '';
    this.frames = []; this.finishMark = undefined; this.replayClip = null; this.replayed = false; this.replaying = null;
  }

  /** Replays: keep the last 7 seconds of every race (20 frames a second). */
  recordFrame(r, now) {
    if (r.mode === 'battle' || r.mode === 'time') return;
    if (now - (this.recAt || 0) < 50) return;
    this.recAt = now;
    (this.frames ||= []).push(r.karts.map((k) => [k.x, k.y, k.a, k.boost > 0 ? 1 : 0, k.drift, k.dc, k.air > 0 ? 1 : 0, k.spin > 0 ? 1 : 0, k.z || 0, k.done ? 1 : 0]));
    if (this.frames.length > 140) this.frames.shift();
    // Keep going 1.5 seconds after the winner crosses the line, then freeze the clip.
    if (this.finishMark !== undefined && !this.replayClip) {
      this.finishMark--;
      if (this.finishMark <= 0) this.replayClip = { frames: this.frames.slice(-130), karts: r.karts.map((k) => ({ id: k.id, name: k.name, person: k.person, color: k.color, ring: k.ring, kart: k.kart })), winner: this.winnerId };
    }
  }

  startReplay() {
    this.replaying = { t0: performance.now(), i: 0 };
    this.liveArena = this.arena;
    // The replay always follows the winner up close.
    if (!(this.arena instanceof Chase)) { this.arena = new Chase(this.root.querySelector('canvas')); this.fit(); }
    this.stage.classList.add('replay');
  }

  drawReplay(now, live) {
    const R = this.replaying, clip = this.replayClip, fr = clip.frames;
    // Normal speed, then the last couple of seconds in slow motion.
    const el = Math.max(0, (now - R.t0) / 1000), slowFrom = Math.max(0, fr.length - 45);
    const f = el * 20 < slowFrom ? el * 20 : slowFrom + (el * 20 - slowFrom) * 0.45;
    const i = Math.max(0, Math.min(fr.length - 1, Math.floor(f))), j = Math.min(fr.length - 1, i + 1), u = Math.max(0, Math.min(1, f - Math.floor(f)));
    const A = fr[i], B = fr[j];
    if (!A) { this.replaying = null; this.arena = this.liveArena || this.arena; this.fit(); this.stage.classList.remove('replay'); return; }
    const karts = clip.karts.map((k, n) => {
      const a = A[n], b = B[n] || a;
      let da = b[2] - a[2]; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      return { ...k, x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, a: a[2] + da * u, boost: a[3], drift: a[4], dc: a[5], air: a[6], spin: a[7], z: a[8], done: a[9], v: 200, balloons: 0 };
    });
    const view = { ...(live || this.race), karts, dice: [], slicks: [], traps: [] };
    this.arena.draw(view, { me: clip.winner, now, rotate: true, zoom: 1.1 });
    if (f >= fr.length - 1 && now - R.t0 > 1000) {
      this.replaying = null;
      this.arena = this.liveArena; this.fit();
      this.stage.classList.remove('replay');
    }
  }

  event(type, d) {
    if (type === 'finish' && d.place === 1 && this.finishMark === undefined && !this.source) { this.finishMark = 30; this.winnerId = d.id; }
    const mine = d.id === this.me;
    if (mine) {
      navigator.vibrate?.({ item: 20, hit: 220, boost: 30, finish: [60, 40, 120], pop: [80, 40, 80] }[type] || 0);
      if (type === 'hit') this.arena.shake(7, 0.4);
    }
    if (type === 'zap') { this.arena.flash(); this.arena.shake(4, 0.3); }
    if (type === 'boom') { this.arena.shake(9, 0.5); if (d.id === this.me) this.arena.flash(); }
    if (!this.sound) return;
    // Phones only hear what happens near their own kart, and each sound at most every 90ms.
    if (this.me && !mine && this.race) {
      const me = this.race.kart(this.me), o = d.id ? this.race.kart(d.id) : d;
      if (me && o && o.x !== undefined && Math.hypot(o.x - me.x, o.y - me.y) > 650) return;
    }
    const t = performance.now();
    this.sndAt ||= {};
    if (t - (this.sndAt[type] || 0) < 90) return;
    this.sndAt[type] = t;
    if (type === 'item' && (mine || !this.me)) sfx('pop');
    else if (type === 'boost' || type === 'pad') sfx('rocket');
    else if (type === 'hit') sfx('hit');
    else if (type === 'pop') sfx('pop');
    else if (type === 'out') sfx('dead');
    else if (type === 'drop') sfx('mine');
    else if (type === 'throw') sfx('shot');
    else if (type === 'zap' || type === 'boom') sfx('boom');
    else if (type === 'ace') sfx('rocket');
    else if (type === 'block' || type === 'jump') sfx('bounce');
    else if (type === 'lap' && mine) sfx('bounce');
    else if (type === 'finish') sfx(mine || (!this.me && d.place === 1) ? 'win' : 'tick');
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const s = this.s || {};
    const r = this.race;
    if (!this.source && r && raceKey(s) === this.rk) {
      const inp = this.inputs() || {};
      if (s.phase === 'intro') {
        // Start boost: remember when each driver pressed Drift during the countdown.
        for (const k of r.karts) {
          const d = inp[k.id]?.d ? 1 : 0;
          if (d && !this.dDown[k.id]) this.dDown[k.id] = now;
          if (!d) this.dDown[k.id] = 0;
        }
      }
      if (s.phase === 'play' && !s.paused) {
        if (!this.started) {
          this.started = true;
          const held = {};
          for (const k of r.karts) if (!k.cpu && !k.bot && !inp[k.id]?.bot) held[k.id] = this.dDown[k.id] && inp[k.id]?.d ? (now - this.dDown[k.id]) / 1000 : -1;
          r.start(held);
        }
        for (const k of r.karts) {
          if (k.cpu) continue;
          const i = inp[k.id];
          if (!i) continue;
          if (i.bot) { if (!k.bot) k.bot = i.bot; }
          else r.setInput(k.id, i);
        }
        r.step(dt);
        this.recordFrame(r, now);
        // A race with a replay: show the winner crossing the line first, then the results.
        if (r.over && this.sent !== this.rk && this.replayClip && !this.replaying && !this.replayed) { this.replayed = true; this.startReplay(); }
        const clipDue = this.finishMark !== undefined && !this.replayed && r.t - r.over?.at < 3.5;   // the replay is still being caught
        if (r.over && r.t - r.over.at > 1.5 && this.sent !== this.rk && !this.replaying && !clipDue) {
          this.sent = this.rk;
          const places = {}, bests = {}, pops = {};
          for (const k of r.karts) { places[k.id] = k.place; pops[k.id] = k.hits; if (k.best && !k.cpu) bests[k.id] = k.best; }
          const winner = r.karts.find((k) => k.place === 1);
          if (winner) winner.win = true;
          this.send('game:result', { round: this.round, rid: this.rid, places, bests, pops });
          if (r.mode === 'time') this.saveTimes(r, s);
        }
      } else if (s.phase !== 'intro' && s.phase !== 'play') r.stepIdle(dt);
      r.standings().forEach((k, i) => { k.pos = k.done || k.out ? k.place || i + 1 : i + 1; });
      if (this.broadcast && now - this.lastSnap > 48) { this.lastSnap = now; this.broadcast(snapshot(r, s), now); }
      if (this.hud && now - this.lastHud > 250) {
        this.lastHud = now;
        const k = {};
        for (const x of r.karts) if (!x.cpu) k[x.id] = [x.pos, Math.min(LAPS, x.laps + 1), x.item || '', x.done || x.out ? 1 : 0, x.balloons, x.uses, r2(x.best), x.roll > 0 ? 1 : 0];
        this.hud({ r: this.round, m: r.mode, k });
      }
    }
    const view = this.source ? this.source(dt) : (raceKey(s) === this.rk ? r : null);
    // On a phone showing someone else's race (follow cam), notice your own hits and lightning.
    if (this.source && view && this.me) {
      const k = view.karts.find((x) => x.id === this.me);
      if (k) {
        if (k.spin && !this.wasSpin) { this.arena.shake(7, 0.4); navigator.vibrate?.(220); }
        if (k.small && !this.wasSmall) this.arena.flash();
        this.wasSpin = k.spin; this.wasSmall = k.small;
      }
    }
    if (this.replaying) this.drawReplay(now, view);
    else this.arena.draw(view, { me: this.me, labels: s.phase === 'intro', now, rotate: camRotate(), zoom: zoomVal(), pack: !this.compact && !this.chaseMode && !this.solo && ['intro', 'play'].includes(s.phase) });
    this.countdown();
    this.standings(view);
    if (this.onMe && view && this.me && s.phase === 'play') {
      const k = view.karts.find((x) => x.id === this.me);
      if (k) {
        // Places swap many times a second in a pack: the bar only redraws for that a few times a second.
        const key = `${s.round}|${k.item}|${k.uses}|${k.roll > 0}|${k.done}|${k.balloons}|${k.out}|${view.karts.length}`;
        const posKey = `${k.pos}|${k.laps}`;
        if (key !== this.meKey || (posKey !== this.mePos && now - (this.meAt || 0) > 300)) {
          this.meKey = key; this.mePos = posKey; this.meAt = now;
          this.onMe({ pos: k.pos, lap: Math.min(LAPS, k.laps + 1), item: k.item || '', uses: k.uses || 0, rolling: k.roll > 0, done: !!k.done, n: view.karts.length, battle: !!view.battle, balloons: k.balloons, out: !!k.out, time: (view.mode || this.s?.mode) === 'time' || s.mode === 'time' });
        }
      }
    }
  }

  /** Time trial: everyone's best lap goes on the family board for that track. */
  saveTimes(r, s) {
    const track = s.track;
    const entries = r.karts.filter((k) => !k.cpu && !k.bot && k.best > 0);
    const players = this.players || [];
    import('../../js/firebase.js').then(async (m) => {
      const user = await m.ensureUser();
      for (const k of entries) {
        const p = players.find((x) => x.id === k.id);
        const ms = Math.round(k.best * 1000);
        await m.set(m.push(m.ref(m.db, `leaderboards/karts-tt-${track}`)), {
          uid: user.uid, name: (p?.name || k.name || 'Racer').slice(0, 16), person: (p?.person || '').slice(0, 16),
          score: 1000000 - ms, lines: ms, level: track, at: m.serverTimestamp(),
        }).catch(() => {});
      }
      const snap = await m.get(m.query(m.ref(m.db, `leaderboards/karts-tt-${track}`), m.orderByChild('score'), m.limitToLast(30)));
      const rows = [];
      snap.forEach((c) => { rows.push(c.val()); });
      rows.sort((a, b) => a.lines - b.lines);
      const seen = new Set();
      this.board = rows.filter((x) => { const n = x.name.toLowerCase(); if (seen.has(n)) return false; seen.add(n); return true; }).slice(0, 5);
      this.overKey = '';
      if (this.s) this.overlay(this.s, this.players || []);
    }).catch(() => {});
  }

  standings(view) {
    if (this.compact || !view || !['play', 'result', 'intro'].includes(this.s?.phase)) { if (this.side.innerHTML) this.side.innerHTML = ''; this.sideKey = ''; return; }
    const ks = [...view.karts].sort((a, b) => (a.pos || 99) - (b.pos || 99));
    const s = this.s, time = s.mode === 'time';
    const lead = Math.min(LAPS, Math.max(...ks.map((k) => k.laps)) + 1);
    const extra = (k) => (view.battle ? (k.out ? ' 💥' : ` ${'🎈'.repeat(Math.max(0, k.balloons))}`) : time ? ` · ${fmtTime(k.best)}` : k.done ? ' 🏁' : '');
    const key = `${lead}|${ks.map((k) => k.id + extra(k)).join(',')}`;
    if (key === this.sideKey) return;
    this.sideKey = key;
    const head = view.battle ? `Battle · ${Math.max(0, Math.ceil(BATTLE_SECS - (view.t || 0)))}s` : time ? `Time trial · lap ${lead}/${LAPS}` : `Lap ${lead}/${LAPS}`;
    this.side.innerHTML = `<div class="lap">${head}</div>${ks.map((k, i) => `<div class="row"><i>${ord(k.pos || i + 1)}</i>${dot(k.ring || k.color)}<span>${esc(k.name)}${extra(k)}</span></div>`).join('')}`;
  }

  countdown() {
    const el = this.over.querySelector('.kt-count');
    if (!el || this.s?.phase !== 'intro') return;
    const n = Math.ceil((this.s.startAt - Date.now()) / 1000);
    const txt = n > 3 ? '' : n > 0 ? String(n) : 'GO!';
    if (el.textContent !== txt) { el.textContent = txt; if (this.sound && n > 0 && n <= 3) sfx('tick'); }
  }

  overlay(s, players) {
    const who = !!(this.askWho && s.phase === 'choose' && !s.picking);
    const key = `${who}|${this.wifi}|${s.how}|${s.picking}|${s.phase}|${s.round}|${s.rid}|${s.paused}|${s.step}|${s.mode}|${s.cup}|${s.pick}|${s.arena}|${s.cc}|${s.cpu}|${s.view}|${s.teams}|${JSON.stringify(s.kartOf || {})}|${JSON.stringify(s.team || {})}|${JSON.stringify(s.points)}|${s.champ}|${players.map((p) => p.id + p.name + p.isVip).join()}|${this.buttons}`;
    if (key === this.overKey) return;
    this.overKey = key;
    this.over.innerHTML = overlayHtml(s, players, { me: this.me, compact: this.compact, buttons: this.buttons, solo: this.solo, board: this.board, who, wifi: this.wifi, unlocks: this.unlockHtml });
    wireOverlay(this.over, (t, p) => { unlock(); this.send(t, p); });
    // Buttons that only change this phone's menu (solo or nearby, the Wi‑Fi note), or leave.
    const redo = () => { this.overKey = ''; this.overlay(this.s, this.players || []); };
    const on = (sel, fn) => this.over.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => { unlock(); fn(b); }));
    on('[data-who]', (b) => { if (b.dataset.who === 'solo') { this.askWho = false; this.wifi = false; } else this.wifi = true; redo(); });
    on('[data-nearby-back]', () => { this.wifi = false; redo(); });
    on('[data-nearby-go]', () => { location.href = 'host.html?game=karts&phone=1'; });
    on('[data-askwho]', () => { this.askWho = true; redo(); });
    on('[data-exit]', () => { location.replace('index.html'); });
    on('[data-howto]', () => { document.querySelector('.solo-bar [data-howto]')?.click(); });
  }
}

// ===================================================================================
// The screens between races: setup, intro, results, the podium. Shared by the TV and phones.
// ===================================================================================
// Little pictures of each track and arena for the menu.
const thumbCache = {};
function thumbSvg(kind, i) {
  const key = `${kind}${i}`;
  if (thumbCache[key]) return thumbCache[key];
  let body = '';
  if (kind === 'track') {
    const tr = buildTrack(TRACKS[i]);
    const d = tr.path.filter((_, j) => j % 6 === 0).map((p, j) => `${j ? 'L' : 'M'}${p[0] | 0} ${p[1] | 0}`).join('') + 'Z';
    const rainbow = tr.theme === 'rainbow';
    const bgc = { rainbow: '#0d1440', chess: '#cdb48a', pool: '#1f7a4a', candy: '#f8bbd0', toy: '#c99a63' }[tr.theme] || '#2f7d4f';
    body = `<rect width="${W}" height="${H}" rx="90" fill="${bgc}"/>
      ${rainbow ? '<defs><linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#e53935"/><stop offset=".25" stop-color="#fdd835"/><stop offset=".5" stop-color="#43a047"/><stop offset=".75" stop-color="#1e88e5"/><stop offset="1" stop-color="#8e24aa"/></linearGradient></defs>' : ''}
      <path d="${d}" fill="none" stroke="${rainbow ? 'url(#rb)' : '#f5f5f5'}" stroke-width="130" stroke-linejoin="round"/>
      ${rainbow ? '' : `<path d="${d}" fill="none" stroke="#4a4a52" stroke-width="100" stroke-linejoin="round"/>`}
      <circle cx="${tr.path[0][0] | 0}" cy="${tr.path[0][1] | 0}" r="70" fill="#fff" stroke="#111" stroke-width="20"/>`;
  } else {
    const a = buildArena(i);
    body = `<rect width="${W}" height="${H}" rx="90" fill="#2f7d4f"/>
      ${a.circle ? `<circle cx="${a.circle.x}" cy="${a.circle.y}" r="${a.circle.r}" fill="#b07a45" stroke="#e53935" stroke-width="40"/>` : ''}
      ${a.walls.map((w) => `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" fill="#f5f0e6"/>`).join('')}`;
  }
  return (thumbCache[key] = `<svg viewBox="0 0 ${W} ${H}" class="kt-thumb" aria-hidden="true">${body}</svg>`);
}

/**
 * The Karts main menu, Mario Kart style: buttons down the left over the race picture.
 *   who     (solo phone only) Solo, or multiplayer nearby
 *   mode    Grand Prix, VS Race, Balloon Battle, Time Trial, with a Teams toggle at the bottom
 *   cc      50, 100 or 150cc (the robots get better too)
 *   course  a different screen: cups, tracks or arenas, with pictures (and Random)
 * Kart selection will go between cc and course once it's built.
 */
const CC_INFO = { 50: ['Relaxed', 'Slower karts, easy robots'], 100: ['Racing', 'Normal speed, robots that race'], 150: ['Flat out', 'Fast karts, tough robots'] };
function setupHtml(s, players, { buttons, solo, who, wifi, me }) {
  const dis = buttons ? '' : ' disabled';
  const set = (o) => ` data-set='${JSON.stringify(o)}'${dis}`;
  const btn = (attrs, img, label, sub, on = false) => `<button class="kt-b${on ? ' on' : ''}"${on ? ' data-tv-primary' : ''}${attrs}>${img ? `<img src="${artUrl(img)}" alt="">` : ''}<span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  const vip = esc(players.find((p) => p.isVip)?.name || 'The host');
  const wait = buttons ? '' : `<div class="kt-m-wait">${vip} is choosing…</div>`;
  const humans = players.filter((p) => !p.bot).length;
  const left = (title, list, foot = '', right = '') => `<div class="kt-m"><div class="kt-m-left">
      <img class="kt-m-logo" src="${artUrl('logo')}" alt="Felt Karts">
      <div class="kt-m-title">${title}</div>${wait}
      <div class="kt-m-list">${list}</div>
      <div class="kt-m-foot">${foot}</div></div><div class="kt-m-right">${right}</div></div>`;
  const back = (attrs, label = 'Back') => `<button class="kt-back"${attrs}>◀ ${label}</button>`;
  const howto = buttons && solo ? '<button class="kt-back" data-howto>❔ How to play</button>' : '';

  // Solo or nearby (only when it's just you on this phone).
  if (who) {
    const right = wifi ? `<div class="kt-wifi"><div class="ic">📶</div><h3>Everyone on the same Wi‑Fi</h3>
        <p>Connect every phone to the same Wi‑Fi network as this one. Next, your phone shows a code for the others to scan. Up to 8 players, and robots fill the rest of the 10 karts.</p>
        <div class="kt-wifi-btns"><button class="btn btn-primary btn-big" data-nearby-go>Continue ▶</button><button class="btn btn-big" data-nearby-back>Back</button></div></div>` : '';
    return left('Players', btn(' data-who="solo"', 'set-cpu', 'Solo', 'You and 9 robots', !wifi)
      + btn(' data-who="nearby"', 'set-view', 'Multiplayer nearby', 'Phones on the same Wi‑Fi', wifi),
      `${back(' data-exit', 'Exit to Felt')}${howto}`, right);
  }

  if (s.step === 'mode') {
    const list = Object.entries(MODE_INFO).map(([id, m]) => btn(set({ mode: id, step: s.teams && id !== 'time' ? 'teams' : 'cc' }), MODE_ICON[id], m.name, m.text, id === s.mode)).join('');
    const teamsOk = humans >= 2 && s.mode !== 'time';
    const teams = teamsOk ? `<div class="kt-m-tog">${sicon('teams')}<span>Teams</span>
      <button class="kt-sw${s.teams ? ' on' : ''}"${set({ teams: !s.teams })}><i></i></button><small>${s.teams ? 'On · picked on the next screen' : 'Off'}</small></div>` : '';
    const viewer = players.find((p) => p.id === me) || players.find((p) => p.isVip);
    const r = viewer && !viewer.bot ? recOf(viewer) : null;
    const golds = r ? Object.values(r.cups || {}).filter((v) => v === 1).length : 0, silvers = r ? Object.values(r.cups || {}).filter((v) => v === 2).length : 0, bronzes = r ? Object.values(r.cups || {}).filter((v) => v === 3).length : 0;
    const panel = r ? `<div class="kt-rec"><h3>${viewer.name === 'You' ? 'Your record' : esc(viewer.name) + "'s record"}</h3>
      <div class="kt-recgrid"><b>${r.races || 0}</b><span>races</span><b>${r.wins || 0}</b><span>wins</span><b>${r.podiums || 0}</b><span>podiums</span><b>${r.battleWins || 0}</b><span>battle wins</span></div>
      <div class="kt-trophies">🥇 ${golds} &nbsp; 🥈 ${silvers} &nbsp; 🥉 ${bronzes}</div>
      <div class="kt-recnote">Karts unlocked: ${KARTS.filter((_, i) => isUnlocked(r, i)).length} of ${KARTS.length}</div></div>` : '';
    return left('Choose a mode', list, `${solo ? back(set({}).replace('data-set', 'data-askwho')) : ''}${teams}${howto}`, panel);
  }

  if (s.step === 'cc') {
    const list = [50, 100, 150].map((cc) => btn(set({ cc, step: 'kart' }), 'set-speed', `${cc}cc`, s.mode === 'time' ? CC_INFO[cc][1].split(',')[0] : CC_INFO[cc][1], cc === s.cc)).join('');
    return left(`${micon(s.mode)} ${MODE_INFO[s.mode].name}`, list, back(set({ step: s.teams && s.mode !== 'time' ? 'teams' : 'mode' })));
  }

  // Teams: everyone taps the side they want on their own phone; the host can shuffle, then goes on.
  if (s.step === 'teams') {
    const humans = players.filter((p) => !p.bot && !p.cpu);
    const col = (t) => {
      const who = humans.filter((p) => (s.team?.[p.id] ?? -1) === t);
      const mineHere = me && s.team?.[me] === t;
      return `<div class="kt-tcol" style="--tc:${TEAM_COLORS[t]}"><h3>${dot(TEAM_COLORS[t])} ${TEAM_NAMES[t]}</h3>
        <div class="kt-tlist">${who.map((p) => `<div class="${p.id === me ? 'me' : ''}">${spriteHtml(p.person, 'idle', 34) || dot(colorOf(s, p.id))}<span>${esc(p.name)}</span></div>`).join('') || '<i>Nobody yet</i>'}</div>
        ${me ? `<button class="kt-tjoin${mineHere ? ' on' : ''}" data-team="${t}">${mineHere ? '✓ You' : `Join ${TEAM_NAMES[t].split(' ')[0]}`}</button>` : ''}</div>`;
    };
    const extra = buttons ? `<button class="kt-back" data-shuffle>🔀 Shuffle</button><button class="kt-next2" data-set='${JSON.stringify({ step: 'cc' })}'>Next ▶</button>` : `<span class="kt-cc-chip">${vip} moves on when the teams are set</span>`;
    return `<div class="kt-c kt-teamscr"><div class="kt-c-head">${buttons ? back(set({ step: 'mode' })) : '<span></span>'}<h2>${sicon('teams')} Pick your team</h2>${extra}</div>
      <div class="kt-tcols">${col(0)}${col(1)}</div><div class="kt-c-sub">Robots fill in so both teams have 5 karts.</div></div>`;
  }

  // Kart select: everyone picks on their own phone; the host moves on when ready.
  if (s.step === 'kart' && !s.picking) {
    const mine = me ? s.kartOf?.[me] ?? 0 : -1;
    const myRec = me ? recOf(players.find((p) => p.id === me)) : null;
    const humans = players.filter((p) => !p.bot && !p.cpu);
    const bar = (n) => `<i class="kt-bar5">${[1, 2, 3, 4, 5].map((j) => `<u class="${j <= n ? 'on' : ''}"></u>`).join('')}</i>`;
    const cards = KARTS.map((K, i) => {
      const pickers = humans.filter((p) => (s.kartOf?.[p.id] ?? 0) === i);
      const who = pickers.map((p) => `<span style="color:${colorOf(s, p.id)}">${esc(p.name)}</span>`).join(' ');
      const rings = pickers.map((p, n) => `0 0 0 ${4 + n * 5}px ${colorOf(s, p.id)}`).join(', ');
      const locked = me && !isUnlocked(myRec, i);
      if (locked) return `<button class="kt-kc locked" disabled><div class="kt-kimg"><img src="${kartArtUrl(i, me ? colorOf(s, me) : COLORS[0])}" alt=""><span class="kt-lock">🔒</span></div>
        <b>${esc(K.name)}</b><div class="kt-locktext">${myRec ? esc(UNLOCKS[i].text) : 'Checking your record…'}</div></button>`;
      return `<button class="kt-kc${i === mine ? ' on' : ''}" data-kart="${i}"${me ? '' : ' disabled'}>
        <div class="kt-kimg${rings ? ' picked' : ''}"${rings ? ` style="--rings:${rings}"` : ''}><img src="${kartArtUrl(i, me ? colorOf(s, me) : COLORS[0])}" alt="" onerror="this.onerror=null;this.src='${artUrl(KART_ART_V[me ? colorOf(s, me) : COLORS[0]] || 'kart-red')}'"></div>
        <b>${esc(K.name)}</b>
        <div class="kt-stats"><span>Speed</span>${bar(K.speed)}<span>Accel</span>${bar(K.accel)}<span>Handling</span>${bar(K.handling)}<span>Weight</span>${bar(K.weight)}</div>
        <div class="kt-who">${who}</div></button>`;
    }).join('');
    const next = buttons ? `<button class="kt-next2" data-set='${JSON.stringify({ step: 'course' })}'>Next ▶</button>` : `<span class="kt-cc-chip">${vip} picks when everyone's ready</span>`;
    return `<div class="kt-c kt-karts"><div class="kt-c-head">${buttons ? back(set({ step: 'cc' })) : '<span></span>'}<h2>🏎️ Choose your kart</h2>${next}</div>
      <div class="kt-kgrid">${cards}</div></div>`;
  }

  // The course screen: pictures of every cup, track or arena.
  const go = (o) => ` data-go='${JSON.stringify(o)}'${dis}`;
  const tcard = (i) => `<button class="kt-cc"${go({ track: i })}>${cardImg(`card-t${i}`)}<b>${esc(TRACKS[i].name)}</b></button>`;
  const viewer = players.find((p) => p.id === me) || players.find((p) => p.isVip);
  const vRec = viewer && !viewer.bot ? recOf(viewer) : null;
  const medal = (i) => { const m = vRec?.cups?.[`${i}-${s.cc}`]; return m ? `<span class="kt-medal">${MEDAL[m]}</span>` : ''; };
  const ccard = (c, i) => `<button class="kt-cc"${go({ cup: i })}>${medal(i)}<div class="kt-cupimgs n${Math.min(c.tracks.length, 5)}">${c.tracks.map((t) => cardImg(`card-t${t}`, '')).join('')}</div><b>${c.icon} ${esc(c.name)}</b><small>${c.tracks.length} races</small></button>`;
  const rnd = (sub) => `<button class="kt-cc kt-rand"${go({ random: true })}><div class="kt-dice">🎲</div><b>Random</b><small>${sub}</small></button>`;
  let title, tabs = '', cards;
  if (s.picking) {
    title = `Race ${s.round + 1} of ${s.races}: pick the next track`;
    cards = TRACKS.map((_, i) => tcard(i)).join('') + rnd('Any track');
  } else if (s.mode === 'gp') {
    title = 'Choose a cup';
    cards = CUPS.map(ccard).join('') + rnd(`${RACES_GP} random tracks`);
  } else if (s.mode === 'vs') {
    title = 'Choose the course';
    const tab = (h, label) => `<button class="kt-tab${s.how === h ? ' on' : ''}"${set({ how: h })}>${label}</button>`;
    tabs = `<div class="kt-tabs">${tab('each', '🎯 Choose each track')}${tab('cup', '🏆 Race a cup')}${tab('random', '🎲 Random')}</div>`;
    cards = s.how === 'cup' ? CUPS.map(ccard).join('') : s.how === 'random' ? rnd(`${VS_RACES_N} random races`) : TRACKS.map((_, i) => tcard(i)).join('');
  } else if (s.mode === 'battle') {
    title = 'Choose an arena';
    cards = ARENAS.map((a, i) => `<button class="kt-cc"${go({ arena: i })}>${cardImg(`card-a${i}`)}<b>${esc(a.name)}</b></button>`).join('') + rnd('A different arena each round');
  } else {
    title = 'Choose a track';
    cards = TRACKS.map((_, i) => tcard(i)).join('') + rnd('Any track');
  }
  const sub = s.mode === 'vs' && s.how === 'each' && !s.picking ? `<div class="kt-c-sub">${VS_RACES_N} races. You pick the next track before each one.</div>` : '';
  // Lots of cards: two rows of smaller ones, so the whole screen still fits.
  const nCards = (cards.match(/class="kt-cc/g) || []).length;
  const cols = nCards > 10 ? Math.ceil(nCards / 2) : 0;
  return `<div class="kt-c${cols ? ' many' : ''}"${cols ? ` style="--cols:${cols}"` : ''}><div class="kt-c-head">${s.picking ? '<span></span>' : back(set({ step: 'kart' }))}<h2>${micon(s.mode)} ${title}</h2><span class="kt-cc-chip">${s.cc}cc</span></div>
    ${wait}${tabs}${sub}<div class="kt-c-cards">${cards}</div></div>`;
}

function pauseHtml(s, { buttons, compact, solo }) {
  return `<div class="kt-banner kt-pause"><h2>⏸ Paused</h2>${s.pausedBy ? `<div class="sub">by ${esc(s.pausedBy)}</div>` : ''}
    <div class="kt-pick${compact ? ' col' : ''}"><button class="btn btn-primary btn-big" data-resume>▶ Resume</button>
    ${buttons ? '<button class="btn btn-big" data-restart>↻ Restart race</button><button class="btn btn-big" data-menu>🏠 Karts menu</button>' : ''}${solo ? '<button class="btn btn-big" data-exit>✕ Quit to Felt</button>' : ''}</div></div>`;
}

function podiumHtml(s, players, ids) {
  const top = ids.slice(0, 3).map((id) => players.find((p) => p.id === id));
  const spot = (p, cls) => (p ? `<div class="kt-pod ${cls}">${spriteHtml(p.person, cls === 'p1' ? 'cheering' : 'idle', cls === 'p1' ? 86 : 70) || dot(colorOf(s, p.id))}<span>${esc(p.name)}</span></div>` : '');
  return `<div class="kt-podium"><img src="${artUrl('podium')}" alt="">${spot(top[1], 'p2')}${spot(top[0], 'p1')}${spot(top[2], 'p3')}</div>`;
}

function overlayHtml(s, players, { me, compact, buttons, solo, board, who, wifi, unlocks = '' }) {
  players = withCpus(s, players);
  const pts = (id) => s.points?.[id] || 0;
  const name = (id) => esc(id === me && compact ? 'You' : nameOf(players, id));
  const mark = (id) => dot(teamOf(s, id) !== undefined ? TEAM_COLORS[teamOf(s, id)] : colorOf(s, id));
  const time = s.mode === 'time', battle = s.mode === 'battle';
  const table = (ids, gain) => `<div class="kt-table${ids.length > 6 ? ' many' : ''}">${ids.map((id, i) => `
      <span>${gain && !battle ? ord(s.last?.places?.[id]) : ord(i + 1)}</span>${mark(id)}<span class="${id === me ? 'me' : ''}">${name(id)}</span>
      <span class="gain">${gain ? (time ? fmtTime(s.last?.bests?.[id]) : battle ? `🎈 ${s.last?.pops?.[id] || 0}` : `+${POINTS[(s.last?.places?.[id] || 99) - 1] || 0}`) : ''}</span><span class="pts">${pts(id)}</span>`).join('')}</div>`;
  const teamLine = () => {
    if (!s.teams) return '';
    const tot = [0, 0];
    for (const id of Object.keys(s.points || {})) if (teamOf(s, id) !== undefined) tot[teamOf(s, id)] += pts(id);
    return `<div class="kt-teams">${TEAM_NAMES.map((n, i) => `<span>${dot(TEAM_COLORS[i])} ${n} <b>${tot[i]}</b></span>`).join('')}</div>`;
  };
  const what = battle ? 'Battle' : time ? 'Track' : 'Race';
  if (s.phase === 'choose') return setupHtml(s, players, { buttons, solo, who, wifi, me });
  if (s.phase === 'play' && s.paused) return pauseHtml(s, { buttons, compact, solo });
  if (s.phase === 'intro') {
    const ids = (s.racers || []).filter((id) => players.some((p) => p.id === id));
    const grid = compact ? '' : `<div class="kt-grid">${ids.map((id) => { const p = players.find((x) => x.id === id);
      return `<figure>${spriteHtml(p?.person, 'waving', 64) || mark(id)}<figcaption>${mark(id)} ${esc(p?.name || '')}</figcaption></figure>`; }).join('')}</div>`;
    const sub = battle ? `${MODE_INFO.battle.name} ${s.round} of ${s.races} · ${BALLOONS} balloons each` : `${MODE_INFO[s.mode]?.name || ''} · ${what.toLowerCase()} ${s.round} of ${s.races} · ${LAPS} laps`;
    const youTeam = me && teamOf(s, me) !== undefined ? ` on the ${dot(TEAM_COLORS[teamOf(s, me)])} <b>${TEAM_NAMES[teamOf(s, me)]}</b>` : '';
    const tip = time ? '<div class="sub">You have 3 rockets. Hold Drift as GO! hits for a rocket start.</div>' : '<div class="sub">Tip: press Drift right as GO! hits for a rocket start.</div>';
    return `<div class="kt-banner"><div class="sub">${sub}</div><h2>${esc(trackName(s))}</h2>
      ${me ? `<div>You're the ${dot(colorOf(s, me))} <b>${esc(colorName(s, me))}</b> kart${youTeam}</div>` : ''}<div class="kt-count"></div>${tip}${grid}</div>`;
  }
  if (s.phase === 'result') {
    const ids = Object.keys(s.last?.places || {}).sort((a, b) => battle ? (s.last.pops?.[b] || 0) - (s.last.pops?.[a] || 0) : s.last.places[a] - s.last.places[b]);
    const fam = time && board?.length ? `<div class="kt-fam"><b>🏆 Family best laps: ${esc(trackName(s))}</b>${board.map((x, i) => `<div>${i + 1}. ${esc(x.name)} <b>${fmtTime(x.lines / 1000)}</b></div>`).join('')}</div>` : '';
    return `<div class="kt-banner"><h2>${what} ${s.round} results</h2>${table(ids, true)}${teamLine()}${fam}<div class="sub" style="margin-top:.4rem">Next: ${what.toLowerCase()} ${s.round + 1} of ${s.races}</div></div>`;
  }
  if (s.phase === 'over') {
    const ids = Object.keys(s.points || {}).filter((id) => players.some((p) => p.id === id)).sort((a, b) => pts(b) - pts(a));
    const champ = players.find((p) => p.id === s.champ);
    const title = s.teams && s.champTeam >= 0
      ? `🏆 ${TEAM_NAMES[s.champTeam]} wins!`
      : `🏆 ${s.champ === me ? 'You win' : `${esc(champ?.name || 'Someone')} wins`} ${battle ? 'the Battle' : time ? 'the Time Trial' : s.mode === 'gp' ? (s.how === 'random' ? 'the Random Cup' : `the ${esc((CUPS[s.cup] || CUPS[0]).name)}`) : 'VS Race'}!`;
    const fam = time && board?.length ? `<div class="kt-fam"><b>🏆 Family best laps: ${esc(trackName(s))}</b>${board.map((x, i) => `<div>${i + 1}. ${esc(x.name)} <b>${fmtTime(x.lines / 1000)}</b></div>`).join('')}</div>` : '';
    return `<div class="kt-banner kt-final">${compact ? '' : podiumHtml(s, players, ids)}<h2>${title}</h2>${table(ids, false)}${teamLine()}${fam}${unlocks}
      ${buttons ? '<div class="kt-pick"><button class="btn btn-primary btn-big" data-again>Play again</button><button class="btn btn-big" data-menu>Main menu</button></div>' : ''}</div>`;
  }
  return '';
}

function wireOverlay(box, send) {
  box.querySelector('[data-again]')?.addEventListener('click', () => send('game:again'));
  box.querySelector('[data-menu]')?.addEventListener('click', () => send('game:menu'));
  box.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { let p = {}; try { p = JSON.parse(b.dataset.go || '{}'); } catch { /* none */ } send('game:go', p); }));
  box.querySelector('[data-resume]')?.addEventListener('click', () => send('game:resume'));
  box.querySelector('[data-restart]')?.addEventListener('click', () => send('game:restart'));
  box.querySelectorAll('[data-team]').forEach((b) => b.addEventListener('click', () => send('game:team', { team: Number(b.dataset.team) })));
  box.querySelector('[data-shuffle]')?.addEventListener('click', () => send('game:shuffle'));
  box.querySelectorAll('[data-kart]').forEach((b) => b.addEventListener('click', () => send('game:kart', { kart: Number(b.dataset.kart) })));
  box.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
    let p = {}; try { p = JSON.parse(b.dataset.set || '{}'); } catch { /* none */ }
    send('game:set', p);
  }));
}

// ===================================================================================
// The TV (or the hosting phone, which also sends the race to the other phones)
// ===================================================================================
let tv = null;
export function renderBoard(el, { state: s, players, sendAction, onLive, sendLive }) {
  if (!tv || !el.contains(tv.root)) {
    tv?.runner.destroy();
    el.innerHTML = '<div class="kt-tv"><div class="kt-hud"></div><div class="kt-arena"></div></div>';
    const root = el.querySelector('.kt-tv');
    const live = { all: {} };
    onLive?.((all) => { live.all = all || {}; });
    const qs = new URLSearchParams(location.search);
    const room = qs.get('room');
    // Phones learn their place, lap and item from a little scoreboard the TV keeps up to date.
    // Hosting from a phone (no TV): send the whole race instead, so the other phones can draw it.
    let write = null, lastHud = '', lastFb = 0;
    if (room) import('../../js/firebase.js').then((f) => { write = (path, v) => f.set(f.ref(f.db, `rooms/${room}/media/${path}`), v).catch(() => {}); });
    const nearby = qs.has('phone');
    tv = {
      root, live,
      runner: new Runner(root.querySelector('.kt-arena'), {
        send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => live.all, buttons: true,
        // The whole race for phones to draw: play nearby, or the follow cam (straight down each phone's
        // direct line when there is one, and through Firebase a bit less often for everyone else).
        broadcast: (snap, now) => {
          if (nearby) { if (now - lastFb > 64) { lastFb = now; write?.('karena', snap); } return; }
          if (tv.runner.s?.view !== 'phones') return;
          sendLive?.({ kt: snap });
          if (now - lastFb > 100) { lastFb = now; write?.('karena', snap); }
        },
        hud: nearby ? null : (h) => { const j = JSON.stringify(h); if (j !== lastHud) { lastHud = j; write?.('khud', h); } },
      }),
    };
    window.__kartsBoard = tv.runner;
    const size = () => {
      const top = root.getBoundingClientRect().top + scrollY;
      const page = root.closest('.page');
      const pad = page ? parseFloat(getComputedStyle(page).paddingBottom) || 0 : 0;
      root.style.height = `${Math.max(240, innerHeight - top - pad - 4)}px`;
    };
    size(); addEventListener('resize', size); setTimeout(size, 100);
    root.addEventListener('click', (e) => { if (e.target.closest('.kt-hud [data-pause]')) { unlock(); sendAction('game:pause'); return; } if (e.target.closest('[data-mute]')) { setMuted(!isMuted()); unlock(); tv.hudKey = ''; renderBoard(el, { state: s, players, sendAction, onLive, sendLive }); } });
  }
  tv.runner.update(s, players, tv.live.all);
  const hudKey = JSON.stringify([s.phase, s.round, s.paused, s.mode, s.teams, s.team, s.points, players.map((p) => p.id + p.name), isMuted()]);
  if (hudKey !== tv.hudKey) {
    tv.hudKey = hudKey;
    const ids = (s.racers || []).filter((id) => players.some((p) => p.id === id));
    const mi = MODE_INFO[s.mode] || MODE_INFO.gp;
    tv.root.querySelector('.kt-hud').innerHTML = `<span class="kt-chip">${mi.icon} ${mi.name}${s.round && s.phase !== 'choose' ? ` · ${Math.max(1, s.round)} of ${s.races}` : ''}</span>
      ${ids.map((id) => `<span class="kt-chip">${dot(teamOf(s, id) !== undefined ? TEAM_COLORS[teamOf(s, id)] : colorOf(s, id))}${esc(nameOf(players, id))} <b>${s.points?.[id] || 0}</b></span>`).join('')}
      <button class="kt-chip" data-mute>${isMuted() ? '🔇' : '🔊'}</button>${s.phase === 'play' && !s.paused ? '<button class="kt-chip" data-pause>⏸ Pause</button>' : ''}`;
  }
}

// ===================================================================================
// The phone controller: steer, drift, item. Buttons, or tilt the phone like a wheel.
// ===================================================================================
function controls(box, push) {
  box.innerHTML = `<div class="kt-ctl">
      <div class="kt-joy" aria-label="Steering: touch and slide left or right"><div class="kt-joy-base"><i></i><i></i><div class="kt-joy-knob"></div></div></div>
      <div class="grp acts"><button data-k="d">Drift<small>hold</small></button><button data-k="i"><span class="ic">–</span><small>item</small></button></div>
    </div>
    <button class="kt-tilt" type="button">📱 Tilt to steer: off</button>`;
  const ctl = box.querySelector('.kt-ctl');
  const tiltBtn = box.querySelector('.kt-tilt');
  const inp = { s: 0, d: 0, i: 0, k: 0, h: 0 };
  const held = { l: 0, r: 0 };
  // Dice and traps go on release: hold the button to keep chips/oil behind you as a shield,
  // or flick down as you let go to throw it backward. Everything else goes the moment you press.
  const AIM = new Set(['die', 'dice3', 'seek', 'oil', 'chips']);
  const ctlState = { item: '', rolling: false, y0: 0, aiming: false };
  let tilt = false, tiltS = 0;
  let joyS = 0, joyOn = false;
  // Gentle near the middle, full lock at the edge: small thumb or tilt moves make small turns (playtest: too touchy).
  const ease = (v) => Math.sign(v) * Math.pow(Math.abs(v), 1.7);
  const steer = () => { inp.s = tilt ? ease(tiltS) : joyOn ? ease(joyS) : held.r - held.l; };
  const send = (force) => { steer(); push({ ...inp }, force); };
  ctl.querySelectorAll('[data-k]').forEach((b) => {
    const k = b.dataset.k;
    const down = (e) => {
      e.preventDefault(); unlock();
      try { b.setPointerCapture(e.pointerId); } catch { /* fine */ }
      b.classList.add('on');
      if (k === 'l' || k === 'r') held[k] = 1;
      else if (k === 'd') inp.d = 1;
      else if (AIM.has(ctlState.item) && !ctlState.rolling) { ctlState.aiming = true; ctlState.y0 = e.clientY; inp.h = 1; navigator.vibrate?.(12); }
      else { inp.i += 1; navigator.vibrate?.(25); }
      send(true);
    };
    const up = (e) => {
      e.preventDefault();
      b.classList.remove('on');
      if (k === 'l' || k === 'r') held[k] = 0;
      else if (k === 'd') inp.d = 0;
      else if (ctlState.aiming) {
        ctlState.aiming = false; inp.h = 0;
        if (e.type !== 'pointercancel') { if (e.clientY - ctlState.y0 > 26) inp.k += 1; else inp.i += 1; navigator.vibrate?.(25); }
      } else return;
      send(true);
    };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // Floating joystick: the base appears where the thumb lands; sliding left/right steers (analog).
  const joy = ctl.querySelector('.kt-joy'), base = joy.querySelector('.kt-joy-base'), knob = joy.querySelector('.kt-joy-knob');
  let joyId = null, jx = 0;
  const joyMove = (e) => {
    const R = base.offsetWidth / 2 || 60;
    const dx = Math.max(-R, Math.min(R, e.clientX - jx));
    knob.style.transform = `translateX(${dx}px)`;
    const f = dx / R, dead = 0.08;
    const v = Math.abs(f) < dead ? 0 : Math.max(-1, Math.min(1, (f - Math.sign(f) * dead) / (1 - dead)));
    if (Math.abs(v - joyS) > 0.04 || (v === 0 && joyS !== 0) || Math.abs(v) === 1 && joyS !== v) { joyS = v; send(false); }
  };
  const joyEnd = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null; joyOn = false; joyS = 0;
    joy.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = '';
    send(true);
  };
  joy.addEventListener('pointerdown', (e) => {
    if (joyId !== null || tilt) return;
    e.preventDefault(); unlock();
    try { joy.setPointerCapture(e.pointerId); } catch { /* fine */ }
    joyId = e.pointerId; joyOn = true; joyS = 0;
    const r = joy.getBoundingClientRect();
    jx = e.clientX;
    base.style.left = `${e.clientX - r.left}px`; base.style.top = `${e.clientY - r.top}px`;
    joy.classList.add('on'); navigator.vibrate?.(8);
    send(true);
  });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
  joy.addEventListener('pointerup', joyEnd);
  joy.addEventListener('pointercancel', joyEnd);
  joy.addEventListener('contextmenu', (e) => e.preventDefault());
  // Tilt: hold the phone sideways like a steering wheel.
  const orient = (e) => {
    const ang = screen.orientation?.angle ?? window.orientation ?? 0;
    let v = ang === 90 ? e.beta : (ang === 270 || ang === -90) ? -e.beta : e.gamma;
    v = Number(v) || 0;
    const dead = 4, full = 28;
    const s = Math.abs(v) < dead ? 0 : Math.max(-1, Math.min(1, (v - Math.sign(v) * dead) / (full - dead)));
    if (Math.abs(s - tiltS) > 0.04 || (s === 0 && tiltS !== 0)) { tiltS = s; send(false); }
  };
  tiltBtn.addEventListener('click', async () => {
    unlock();
    if (!tilt) {
      try { if (typeof DeviceOrientationEvent?.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch { return; }
      addEventListener('deviceorientation', orient);
    } else removeEventListener('deviceorientation', orient);
    tilt = !tilt; tiltS = 0;
    tiltBtn.classList.toggle('on', tilt);
    tiltBtn.textContent = `📱 Tilt to steer: ${tilt ? 'on' : 'off'}`;
    ctl.classList.toggle('tilting', tilt);
    send(true);
  });
  // Keyboard (handy on a laptop): arrows or A/D steer, space or shift drifts, E or Enter uses the item
  // (hold it to keep a trap behind you), Q throws it backward.
  const keys = new Set();
  const kd = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'a', 'd', ' ', 'shift', 'e', 'enter', 'q'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === 'q') inp.k += 1;
    else if (k === 'e' || k === 'enter') { if (AIM.has(ctlState.item) && !ctlState.rolling) { ctlState.keyAim = true; inp.h = 1; } else inp.i += 1; }
    keyState(); send(true);
  };
  const ku = (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k);
    if ((k === 'e' || k === 'enter') && ctlState.keyAim) { ctlState.keyAim = false; inp.h = 0; inp.i += 1; }
    keyState(); send(true);
  };
  const keyState = () => {
    const on = (k) => !!ctl.querySelector(`[data-k=${k}].on`);
    held.l = keys.has('arrowleft') || keys.has('a') || on('l') ? 1 : 0;
    held.r = keys.has('arrowright') || keys.has('d') || on('r') ? 1 : 0;
    inp.d = keys.has(' ') || keys.has('shift') || on('d') ? 1 : 0;
  };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const itemBtn = ctl.querySelector('[data-k=i]');
  return {
    inp,
    setItem(item, uses = 0, rolling = false) {
      ctlState.item = item || ''; ctlState.rolling = rolling;
      const ic = itemBtn.querySelector('.ic');
      // The roulette: icons flick past like a slot machine until the item lands.
      clearInterval(this.spin); this.spin = 0;
      if (rolling) {
        let n = 0;
        const tick = () => { ic.innerHTML = ITEM_ICON[ROULETTE[n++ % ROULETTE.length]]; ic.dataset.h = ''; navigator.vibrate?.(6); };
        tick(); this.spin = setInterval(tick, 110);
        itemBtn.classList.add('has', 'rolling');
        return;
      }
      itemBtn.classList.remove('rolling');
      const h = (ITEM_ICON[item] || '–') + (item && uses > 1 ? `<i class="x">×${uses}</i>` : '');
      if (ic.dataset.h !== h) { ic.dataset.h = h; ic.innerHTML = h; }
      itemBtn.classList.toggle('has', !!item);
    },
    reset() { held.l = held.r = 0; inp.d = 0; ctl.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); send(true); },
    stop() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('deviceorientation', orient); },
  };
}

/** Sends at most every 40ms, except presses that matter right away. */
function throttled(setLive) {
  let last = 0, timer = 0, pending = null;
  return (inp, now) => {
    pending = inp;
    clearTimeout(timer);
    const go = () => { last = performance.now(); setLive?.({ ...pending, t: Date.now() }); };
    if (now || performance.now() - last > 40) go(); else timer = setTimeout(go, 40);
  };
}

function roomCode() {
  let code = new URLSearchParams(location.search).get('code');
  try { code ||= JSON.parse(localStorage.getItem('tt-room') || '{}').code; } catch { /* none */ }
  return (code || '').toUpperCase();
}

let phone = null;
let recHook = null;
export function renderPlayer(el, ctx) {
  if (!recHook) { recHook = () => { if (phone?.ctx && phone.lastEl) { const m = phone.root.querySelector('.kt-msg'); if (m) m.dataset.k = ''; renderPlayer(phone.lastEl, phone.ctx); } }; addEventListener('kt-record', recHook); }
  if (SOLO_PAGE) return renderSolo(el, ctx);
  if (ctx.peek) return renderNearby(el, ctx);   // no TV: the race is on every phone
  if (ctx.state.view === 'phones' && !['lobby', 'choose'].includes(ctx.state.phase)) return renderChasePhone(el, ctx);
  const { state: s, me, players, sendAction, setLive } = ctx;
  if (!phone || !el.contains(phone.root)) {
    phone?.pad.stop(); phone?.off?.();
    cp?.runner.destroy(); cp?.pad.stop(); cp?.off?.(); cp = null;
    el.innerHTML = '<div class="kt-phone"><div class="kt-me"></div><div class="kt-msg"></div><div class="kt-pad"></div></div>';
    const root = el.querySelector('.kt-phone');
    phone = { root, pad: controls(root.querySelector('.kt-pad'), throttled(setLive)), round: -1, hud: null };
    const code = roomCode();
    if (code) import('../../js/firebase.js').then((f) => {
      phone.off = f.onValue(f.ref(f.db, `rooms/${code}/media/khud`), (snap) => { phone.hud = snap.val(); renderPlayer(el, phone.ctx); });
    });
  }
  phone.ctx = ctx; phone.lastEl = el;
  phone.root.querySelector('.kt-pad').hidden = s.phase === 'choose' || s.phase === 'lobby' || !!s.paused;
  const c = colorOf(s, me);
  phone.root.style.setProperty('--me', c);
  if (s.round !== phone.round && s.phase === 'intro') { phone.round = s.round; phone.pad.reset(); }
  const h = phone.hud?.r === s.round ? phone.hud.k?.[me] : null;
  const [pos, lap, item, done, balloons, uses, best, rolling] = h || [0, 1, '', 0, BALLOONS, 0, 0, 0];
  phone.pad.setItem(s.phase === 'play' ? item : '', uses, !!rolling && s.phase === 'play');
  const meP = players.find((p) => p.id === me);
  const racing = s.phase === 'play' && h;
  const top = `<span class="who">${dot(c)}<span>${esc(meP?.name || '')} · ${s.points?.[me] || 0} pts</span></span>
    ${s.phase === 'play' && !s.paused ? '<button class="kt-chip" data-pause aria-label="Pause">⏸</button>' : ''}
    ${racing ? `<span class="kt-place">${ord(pos)}<small>${s.mode === 'battle' ? (done ? 'out!' : '🎈'.repeat(Math.max(0, balloons))) : done ? 'finished!' : `lap ${lap}/${LAPS}${s.mode === 'time' && best ? ` · best ${fmtTime(best)}` : ''}`}</small></span>` : ''}`;
  if (phone.top !== top) {
    phone.top = top; phone.root.querySelector('.kt-me').innerHTML = top;
    phone.root.querySelector('.kt-me [data-pause]')?.addEventListener('click', () => { unlock(); sendAction('game:pause'); });
  }
  const vip = players.find((p) => p.isVip);
  const pick = s.phase === 'choose' && (meP?.isVip || s.step === 'kart' || s.step === 'teams') ? setupHtml(s, players, { buttons: !!meP?.isVip, solo: false, me })
    : s.phase === 'play' && s.paused ? pauseHtml(s, { buttons: !!meP?.isVip, compact: true }) : '';
  const msg = s.phase === 'choose' ? (meP?.isVip || s.step === 'kart' || s.step === 'teams' ? '' : `Waiting for ${esc(vip?.name || 'the host')} to pick a mode…`)
    : s.phase === 'intro' ? `Race ${s.round} of ${s.races}: ${esc(trackName(s))}. Watch the TV!`
    : s.phase === 'play' ? (s.paused ? '' : done ? 'You finished! 🏁' : '')
    : s.phase === 'result' ? `You came ${ord(s.last?.places?.[me])} (+${POINTS[(s.last?.places?.[me] || 99) - 1] || 0} pts)${s.last?.bests?.[me] ? ` · best lap ${fmtTime(s.last.bests[me])}` : ''}`
    : s.phase === 'over' ? (s.teams && s.champTeam >= 0 ? `🏆 ${TEAM_NAMES[s.champTeam]} wins!` : s.champ === me ? '🏆 You win!' : `🏆 ${esc(nameOf(withCpus(s, players), s.champ))} wins!`) : '';
  const again = s.phase === 'over' && meP?.isVip ? '<div class="kt-pick"><button class="btn btn-primary" data-again>Play again</button><button class="btn" data-menu>Main menu</button></div>' : '';
  const m = phone.root.querySelector('.kt-msg');
  if (m.dataset.k !== msg + again + pick) {
    m.dataset.k = msg + again + pick; m.innerHTML = msg + again + pick;
    wireOverlay(m, (t, p) => { unlock(); sendAction(t, p); });
  }
}

// ===================================================================================
// Solo on one phone, and play nearby: the race on top, buttons underneath.
// ===================================================================================
function phoneScreen(el, { runnerOpts, pad }) {
  const cam = runnerOpts.chase ? '<button data-whole aria-label="Whole track">🗺️</button><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="1" aria-label="Zoom in">+</button><button data-cam aria-label="Camera">🧭</button>' : '';
  el.innerHTML = `<div class="kt-solo"><div class="kt-bar"><span class="kt-stat grow"></span>${cam}<button data-mute></button><button data-pause aria-label="Pause">⏸</button></div>
    <div class="kt-arena"></div><div class="kt-pad"></div>
    <div class="kt-rot"><div>📱↻</div><b>Turn your phone sideways</b><span>Felt Karts plays best that way.</span><button class="btn" data-rotok>Play upright anyway</button></div></div>`;
  const root = el.querySelector('.kt-solo');
  const stat = root.querySelector('.kt-stat');
  let padApi = null;
  const runner = new Runner(root.querySelector('.kt-arena'), {
    ...runnerOpts, rotate: true, compact: true,
    onMe: (k) => {
      const what = k.battle ? (k.out ? 'out!' : '🎈'.repeat(Math.max(0, k.balloons))) : k.done ? 'finished!' : `lap ${k.lap}/${LAPS}`;
      stat.innerHTML = `<span class="kt-place">${ord(k.pos)}<small>of ${k.n} · ${what}</small></span>`;
      padApi?.setItem(k.item, k.uses, k.rolling);
    },
  });
  padApi = controls(root.querySelector('.kt-pad'), pad);
  const mute = root.querySelector('[data-mute]');
  const showMute = () => { mute.textContent = isMuted() ? '🔇' : '🔊'; };
  mute.onclick = () => { setMuted(!isMuted()); unlock(); showMute(); };
  showMute();
  root.querySelector('[data-pause]').onclick = () => { unlock(); runnerOpts.send('game:pause'); };
  // 🗺️ flips between the follow cam and the whole track (remembered per phone).
  const wholeBtn = root.querySelector('[data-whole]');
  const whole = () => { try { return localStorage.getItem('kt-whole') === '1'; } catch { return false; } };
  if (wholeBtn) {
    const show = () => { wholeBtn.style.opacity = whole() ? '1' : '.55'; root.querySelectorAll('[data-zoom],[data-cam]').forEach((b) => { b.hidden = whole(); }); };
    wholeBtn.onclick = () => { try { localStorage.setItem('kt-whole', whole() ? '0' : '1'); } catch { /* fine */ } runner.setWhole(whole()); show(); };
    if (whole()) runner.setWhole(true);
    show();
  }
  // Sideways: ask once, and on Android go full screen and lock to landscape on the first tap.
  root.querySelector('[data-rotok]').onclick = () => { root.classList.add('upright-ok'); };
  root.addEventListener('pointerdown', landscape, { once: true });
  root.querySelectorAll('[data-zoom]').forEach((b) => { b.onclick = () => { setZoom(Number(b.dataset.zoom)); showZoom(); }; });
  const showZoom = () => root.querySelectorAll('[data-zoom]').forEach((b) => { const v = zoomStep(); b.disabled = b.dataset.zoom === '1' ? v >= ZOOMS.length - 1 : v <= 0; b.style.opacity = b.disabled ? '.4' : '1'; });
  showZoom();
  const camBtn = root.querySelector('[data-cam]');
  if (camBtn) {
    const showCam = () => { camBtn.title = camRotate() ? 'Camera turns with your kart' : 'Track stays north-up'; camBtn.style.opacity = camRotate() ? '1' : '.55'; };
    camBtn.onclick = () => { toggleCam(); showCam(); };
    showCam();
  }
  const size = () => {
    const top = root.getBoundingClientRect().top + scrollY;
    root.style.height = `${Math.max(260, innerHeight - top - 6)}px`;
  };
  size(); addEventListener('resize', size); setTimeout(size, 100);
  return { root, runner, pad: padApi, stat, round: -1 };
}

function landscape() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen && matchMedia('(pointer: coarse)').matches) {
      el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    } else screen.orientation?.lock?.('landscape')?.catch?.(() => {});
  } catch { /* not supported */ }
}

let solo = null;
let soloAsked = false;
function renderSolo(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  const chase = s.view === 'phones';
  if (!solo || !el.contains(solo.root) || solo.chase !== chase) {
    solo?.runner.destroy(); solo?.pad.stop();
    const inputs = {};
    solo = phoneScreen(el, {
      runnerOpts: { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => ({ ...(ctx.peek?.() || {}), ...inputs }), me, buttons: true, chase, solo: true },
      pad: (inp) => { inputs[me] = inp; },
    });
    solo.inputs = inputs; solo.chase = chase;
    if (!soloAsked) { solo.runner.askWho = true; soloAsked = true; }
    window.__kt = solo;   // handy for testing
  }
  solo.root.style.setProperty('--me', colorOf(s, me));
  const live = ctx.peek?.() || {};   // robots say how well to drive through the "live" channel
  solo.runner.inputs = () => ({ ...live, ...solo.inputs });
  if (s.round !== solo.round && s.phase === 'intro') { solo.round = s.round; solo.pad.reset(); }
  if (s.phase !== 'play') solo.stat.innerHTML = `<span>🏁 Race ${Math.max(1, s.round)} of ${s.races} · ${s.points?.[me] || 0} pts</span>`;
  solo.runner.update(s, players, live);
}

// Racing on phones with a TV: the TV runs the race and streams it here; this phone follows its own kart.
let cp = null;
function renderChasePhone(el, { state: s, me, players, sendAction, setLive, onTvLive }) {
  if (!cp || !el.contains(cp.root)) {
    cp?.runner.destroy(); cp?.pad.stop(); cp?.off?.();
    phone?.pad.stop(); phone?.off?.(); phone = null;
    let cur = {};
    const mirror = new Mirror({ me, input: () => cur });
    const offs = [onTvLive?.((m) => { if (m?.kt) mirror.apply(m.kt, 0.03); })];
    const code = roomCode();
    if (code) import('../../js/firebase.js').then((f) => { offs.push(f.onValue(f.ref(f.db, `rooms/${code}/media/karena`), (snap) => mirror.apply(snap.val(), 0.12))); });
    const push = throttled(setLive);
    cp = phoneScreen(el, {
      runnerOpts: { send: (t, p) => sendAction(t, p), inputs: () => ({}), me, source: (dt) => mirror.view(dt), sound: false, chase: true },
      pad: (inp, now) => { cur = inp; push(inp, now); },
    });
    cp.off = () => offs.forEach((f) => f?.());
  }
  cp.runner.buttons = !!players.find((x) => x.id === me)?.isVip;
  cp.root.style.setProperty('--me', colorOf(s, me));
  if (s.round !== cp.round && s.phase === 'intro') { cp.round = s.round; cp.pad.reset(); }
  if (s.phase !== 'play') cp.stat.innerHTML = `<span>🏁 Race ${Math.max(1, s.round)} of ${s.races} · ${s.points?.[me] || 0} pts</span>`;
  cp.runner.update(s, players, {});
}

let near = null;
function renderNearby(el, { state: s, me, players, sendAction, setLive }) {
  const chase = s.view === 'phones';
  if (!near || !el.contains(near.root) || near.chase !== chase) {
    near?.runner.destroy(); near?.pad.stop(); near?.off?.();
    // The hosting phone's own controller sits inside the host page, so it can look at the race directly.
    let host = null;
    try { host = window.parent !== window && window.parent.__kartsBoard ? window.parent : null; } catch { host = null; }
    let cur = {};
    const mirror = new Mirror(chase ? { me, input: () => cur } : {});
    let off = null;
    if (!host) {
      const code = roomCode();
      import('../../js/firebase.js').then((f) => { off = f.onValue(f.ref(f.db, `rooms/${code}/media/karena`), (snap) => mirror.apply(snap.val())); });
    }
    const source = host ? () => { const b = host.__kartsBoard; return b && b.s?.round === b.round ? b.race : null; } : (dt) => mirror.view(dt);
    const push = throttled(setLive);
    near = phoneScreen(el, {
      runnerOpts: { send: (t, p) => sendAction(t, p), inputs: () => ({}), me, source, sound: !!host, chase },
      pad: (inp, now) => { cur = inp; push(inp, now); },
    });
    near.off = () => off?.(); near.chase = chase;
  }
  const p = players.find((x) => x.id === me);
  near.runner.buttons = !!p?.isVip;
  near.root.style.setProperty('--me', colorOf(s, me));
  if (s.round !== near.round && s.phase === 'intro') { near.round = s.round; near.pad.reset(); }
  if (s.phase !== 'play') near.stat.innerHTML = `<span>🏁 Race ${Math.max(1, s.round)} of ${s.races} · ${s.points?.[me] || 0} pts</span>`;
  near.runner.update(s, players, {});
}

// Test robots (TV) and solo robots: just say "drive me" and how well.
export function startBot({ level, setLive }) {
  let lv = level || 'medium';
  const say = () => setLive?.({ bot: lv, t: Date.now() });
  say();
  return { update() {}, stop() {}, setLevel(v) { lv = v; say(); } };
}
