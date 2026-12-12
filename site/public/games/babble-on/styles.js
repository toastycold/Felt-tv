import { injectStyles } from '../../js/ui.js';

export function babbleStyles() {
  injectStyles('babble-on', `
    .bo { text-align: center; display: flex; flex-direction: column; align-items: center; gap: .7rem; }
    .bo-meta { align-self: stretch; display: flex; justify-content: space-between; align-items: center; font-weight: 700; }
    .bo-h { font: 800 clamp(1.7rem, 4.6vw, 3.4rem)/1.05 var(--display); margin: .2rem 0; }
    .bo-sub { opacity: .85; margin: 0; max-width: 46rem; }
    .bo-red { color: #ff8a7d; } .bo-blue { color: #8cc2ff; }
    .bo-pill { display: inline-block; padding: .25rem .8rem; border-radius: 99px; font: 800 1rem var(--display); }
    .bo-pill.red { background: #d6453d; color: #fff; } .bo-pill.blue { background: #2f7bd6; color: #fff; } .bo-pill.all { background: var(--gold); color: var(--ink); }
    .bo-scores { display: flex; gap: 1rem; }
    .bo-scores span { font: 800 1.2rem var(--display); padding: .2rem .8rem; border-radius: 10px; background: rgba(0,0,0,.25); }
    .bo-scores span.on { outline: 3px solid var(--gold); }
    .bo-card { position: relative; background: var(--card); color: var(--ink); border-radius: 20px; padding: 1.4rem 2rem 1.6rem; box-shadow: 0 7px 0 var(--card-edge);
      max-width: 1000px; width: 100%; transform: rotate(-1deg); }
    .bo-card .hint { position: absolute; top: -.8rem; left: 50%; transform: translateX(-50%) rotate(1deg); background: var(--gold); color: var(--ink);
      font: 800 .95rem var(--display); padding: .2rem .9rem; border-radius: 99px; white-space: nowrap; }
    .bo-words { font: 800 clamp(2.2rem, 7vw, 5.2rem)/1.08 var(--display); margin: .2rem 0 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 0 .35em; }
    .bo-words span:nth-child(odd) { color: #c2382f; }
    .bo-clock { font: 800 clamp(2.4rem, 6vw, 4.4rem) var(--display); color: var(--gold); min-width: 3ch; }
    .bo-clock .timer { font: 800 clamp(1.8rem, 4.4vw, 3rem) var(--display); min-width: 2.4em; height: 2.4em; border-width: 4px; }
    .bo-phone .bo-clock .timer { font-size: 1.5rem; }
    .bo-flash { font: 800 clamp(1.2rem, 3vw, 2rem) var(--display); min-height: 1.4em; }
    .bo-flash.got { color: #8be38b; } .bo-flash.pass { color: var(--gold); } .bo-flash.miss { opacity: .7; }
    .bo-list { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .4rem; justify-content: center; max-width: 1000px; }
    .bo-list li { background: rgba(0,0,0,.25); border-radius: 10px; padding: .3rem .7rem; font-weight: 700; }
    .bo-list li small { display: block; font-weight: 600; opacity: .7; font-size: .8rem; }
    .bo-list li.got { background: #2f9e5b; color: #fff; }
    .bo-teams { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: 100%; max-width: 900px; }
    .bo-team { border-radius: 16px; padding: .8rem; min-height: 8rem; }
    .bo-team.red { background: rgba(214,69,61,.35); } .bo-team.blue { background: rgba(47,123,214,.35); }
    .bo-team h3 { margin: 0 0 .4rem; font: 800 1.4rem var(--display); }
    .bo-team ul { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; }
    .bo-team li { background: rgba(0,0,0,.3); padding: .2rem .6rem; border-radius: 99px; font-weight: 700; }
    .bo-row { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
    .bo-answer { background: var(--card); color: var(--ink); border-radius: 16px; padding: .8rem 1rem; font: 800 1.8rem/1.1 var(--display); box-shadow: 0 5px 0 var(--card-edge); width: 100%; }
    .bo-answer small { display: block; font: 600 .85rem var(--body); opacity: .7; margin-bottom: .2rem; }
    .bo-form { display: flex; flex-direction: column; gap: .5rem; width: 100%; }
    .bo-form input { font: 700 1.3rem var(--body); padding: .75rem 1rem; border-radius: 12px; border: 2px solid var(--card-edge); background: var(--card); color: var(--ink); text-align: center; }
    .bo-phone .bo-words { font-size: 1.7rem; }
    .bo-phone .bo-card { padding: 1.1rem 1rem 1rem; }
    .bo-big-btn { width: 100%; }
  `);
}
