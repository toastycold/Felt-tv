import { injectStyles } from '../../js/ui.js';

export function idiotStyles() {
  injectStyles('you-must-be-an-idiot', `
    .yi { text-align: center; display: flex; flex-direction: column; align-items: center; gap: .7rem; }
    .yi-meta { align-self: stretch; display: flex; justify-content: space-between; font-weight: 700; opacity: .85; }
    .yi-h { font: 800 clamp(1.6rem, 4.2vw, 3rem)/1.08 var(--display); margin: .2rem 0; }
    .yi-sub { opacity: .85; margin: 0; }
    .yi-card { background: var(--card); color: var(--ink); border-radius: 18px; padding: 1rem 1.4rem; box-shadow: 0 6px 0 var(--card-edge);
      max-width: 900px; width: 100%; }
    .yi-q { font: 800 clamp(1.3rem, 3.2vw, 2.4rem)/1.15 var(--display); margin: 0; }
    .yi-lvl { display: inline-block; font: 800 .8rem var(--body); text-transform: uppercase; letter-spacing: .06em; padding: .2rem .6rem; border-radius: 99px; color: #fff; margin-bottom: .4rem; }
    .yi-lvl.l1 { background: #2f9e5b; } .yi-lvl.l2 { background: #2f7bd6; } .yi-lvl.l3 { background: #d98a1c; } .yi-lvl.l4 { background: #c9372c; }
    .yi-opts { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; width: 100%; max-width: 900px; }
    .yi-opt { display: flex; align-items: center; gap: .6rem; background: rgba(0,0,0,.28); border-radius: 14px; padding: .6rem .8rem; font: 700 clamp(1rem, 2.2vw, 1.5rem) var(--body); text-align: left; min-height: 3.2rem; position: relative; }
    .yi-opt b { flex: none; width: 2rem; height: 2rem; border-radius: 50%; background: var(--gold); color: var(--ink); display: grid; place-items: center; font: 800 1rem var(--display); }
    .yi-opt.right { background: #2f9e5b; color: #fff; }
    .yi-opt.dim { opacity: .45; }
    .yi-opt .who { margin-left: auto; display: flex; flex-wrap: wrap; gap: .25rem; justify-content: flex-end; }
    .yi-chip { font: 700 .8rem var(--body); padding: .15rem .5rem; border-radius: 99px; background: var(--card); color: var(--ink); }
    .yi-chips { display: flex; flex-wrap: wrap; gap: .4rem; justify-content: center; }
    .yi-chips .yi-chip { font-size: 1rem; padding: .3rem .8rem; background: rgba(0,0,0,.28); color: inherit; }
    .yi-chips .yi-chip.in { background: var(--gold); color: var(--ink); }
    .yi-row { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
    .yi-levels { display: grid; grid-template-columns: repeat(4, 1fr); gap: .7rem; width: 100%; max-width: 900px; }
    .yi-levels .yi-card { padding: 1rem .6rem; font: 800 clamp(1.1rem, 2.4vw, 1.7rem) var(--display); }
    .yi-levels small { display: block; font: 600 .9rem var(--body); opacity: .75; }
    .yi-res { width: 100%; max-width: 980px; border-collapse: separate; border-spacing: 0 .35rem; }
    .yi-res td { background: rgba(0,0,0,.25); padding: .45rem .7rem; font-weight: 700; text-align: left; }
    .yi-res td:first-child { border-radius: 12px 0 0 12px; } .yi-res td:last-child { border-radius: 0 12px 12px 0; text-align: right; white-space: nowrap; }
    .yi-res .pts { color: var(--gold); font: 800 1.2rem var(--display); }
    .yi-res small { display: block; font-weight: 600; opacity: .75; }
    .yi-badge { display: inline-block; font: 800 .85rem var(--display); padding: .15rem .55rem; border-radius: 6px; white-space: nowrap; }
    .yi-badge.idiot { background: #c9372c; color: #fff; transform: rotate(-3deg); }
    .yi-badge.brainiac { background: #2f7bd6; color: #fff; }
    .yi-badge.genius { background: var(--gold); color: var(--ink); }
    .yi-score { display: flex; flex-wrap: wrap; gap: .4rem .9rem; justify-content: center; font-weight: 700; opacity: .9; }
    .yi-score b { color: var(--gold); }
    /* Phone */
    .yi-role { width: 100%; border-radius: 16px; padding: .7rem 1rem; font: 800 1.3rem/1.15 var(--display); }
    .yi-role small { display: block; font: 600 .9rem var(--body); opacity: .9; }
    .yi-role.idiot { background: #c9372c; color: #fff; box-shadow: 0 5px 0 #8d241c; }
    .yi-role.brainiac { background: #2f7bd6; color: #fff; box-shadow: 0 5px 0 #1f5597; }
    .yi-role.genius { background: var(--gold); color: var(--ink); box-shadow: 0 5px 0 #a8801a; }
    .yi-btns { display: grid; gap: .5rem; width: 100%; }
    .yi-btns button { display: flex; align-items: center; gap: .6rem; width: 100%; padding: .75rem .9rem; border-radius: 14px; border: 3px solid transparent;
      background: var(--card); color: var(--ink); font: 700 1.1rem var(--body); text-align: left; cursor: pointer; box-shadow: 0 4px 0 var(--card-edge); }
    .yi-btns button b { flex: none; width: 1.8rem; height: 1.8rem; border-radius: 50%; background: rgba(0,0,0,.12); display: grid; place-items: center; font: 800 .95rem var(--display); }
    .yi-btns button.on { border-color: var(--gold); background: #fff4c7; }
    .yi-btns button.on b { background: var(--gold); }
    .yi-btns button small { margin-left: auto; font-weight: 700; opacity: .7; }
    .yi-btns .yi-lvl { display: table; margin: 0 0 .25rem; }
    .yi-btns button .q { font-weight: 700; }
    .yi-btns button .a { display: block; font-weight: 600; opacity: .7; font-size: .9rem; }
    .yi-phone .yi-q { font-size: 1.25rem; }
    .yi-phone .yi-card { padding: .7rem .9rem; }
    .yi-mine { font: 800 2.2rem var(--display); color: var(--gold); }
  `);
}
