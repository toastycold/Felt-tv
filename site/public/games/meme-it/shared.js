// Drawing a meme: the picture with big white captions on top, plus styles.
import { injectStyles, esc } from '../../js/ui.js';

/** Where each caption starts: top and bottom for two, spread out for more. */
export function defaultSpots(n) {
  if (n <= 1) return [[50, 86]];
  if (n === 2) return [[50, 10], [50, 88]];
  return Array.from({ length: n }, (_, i) => [50, 10 + (i * 78) / (n - 1)]);
}

const fontFor = (t) => (t.length < 18 ? 9 : t.length < 36 ? 7.2 : t.length < 60 ? 5.8 : 4.8);

/** The image source for a template (an internet link, a Felt picture, or a family upload via media). */
export const srcOf = (tpl, media) => (tpl?.media ? media?.(tpl.media) || '' : tpl?.url || '');

/** A finished (or in-progress) meme. opts.edit: caption boxes get data-cap and can be dragged. */
export function memeHtml(tpl, caps = [], media, { edit = false, cls = '' } = {}) {
  const src = srcOf(tpl, media);
  const boxes = caps.map((c, i) => (c.t || edit) ? `<div class="mm-cap ${edit ? 'edit' : ''} ${!c.t ? 'blank' : ''}" ${edit ? `data-cap="${i}"` : ''}
    style="left:${c.x}%;top:${c.y}%;--fs:${fontFor(c.t || '')}">${c.t ? esc(c.t) : `Text ${i + 1}`}</div>` : '').join('');
  const ar = tpl?.w && tpl?.h ? tpl.w / tpl.h : 1;
  return `<div class="mm ${cls}" style="aspect-ratio:${ar.toFixed(4)};width:min(100%, calc(var(--mmh, 60vh) * ${ar.toFixed(4)}))">${src ? `<img src="${esc(src)}" alt="" draggable="false" referrerpolicy="no-referrer">` : '<div class="mm-wait">Loading picture…</div>'}${boxes}</div>`;
}

export const STARS = ['😐', '🙂', '😄', '😂', '🤣'];

export function memeStyles() {
  injectStyles('meme-it', `@import url('https://fonts.googleapis.com/css2?family=Anton&display=swap');
    .mm { position: relative; container-type: inline-size; display: block; margin: 0 auto; flex: none; border-radius: 10px; overflow: hidden; background: #111; line-height: 0; user-select: none; -webkit-user-select: none; }
    .mm img { display: block; width: 100%; height: 100%; object-fit: fill; }
    .mm-wait { width: 100%; height: 100%; display: grid; place-items: center; color: #fff; line-height: 1.2; }
    .mm-cap { position: absolute; transform: translate(-50%, -50%); width: 92%; text-align: center; color: #fff; text-transform: uppercase;
      font: 400 calc(var(--fs) * 1cqw)/1.05 Anton, Impact, 'Arial Black', sans-serif; letter-spacing: .01em; overflow-wrap: anywhere;
      text-shadow: 2px 2px 0 #000, -2px 2px 0 #000, 2px -2px 0 #000, -2px -2px 0 #000, 0 2px 0 #000, 0 -2px 0 #000, 2px 0 0 #000, -2px 0 0 #000; }
    .mm-cap.edit { outline: 2px dashed rgba(255,255,255,.7); outline-offset: 2px; border-radius: 4px; cursor: grab; touch-action: none; padding: .1em 0; }
    .mm-cap.blank { opacity: .55; }
    .mm-cap.drag { outline-color: var(--gold); cursor: grabbing; }
    /* TV */
    .mi { display: flex; flex-direction: column; align-items: center; gap: .8rem; text-align: center; }
    .mi-head { display: flex; gap: 1rem; align-items: center; font: 800 1.6rem var(--display); }
    .mi-note { opacity: .85; }
    .mi-done { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; }
    .mi-done span { background: rgba(0,0,0,.25); padding: .3rem .7rem; border-radius: 99px; font-weight: 700; opacity: .55; }
    .mi-done span.on { opacity: 1; box-shadow: inset 0 0 0 2px var(--gold); }
    .mi-big { --mmh: calc(100vh - 230px); } .mi-big > .mm { width: min(90vw, calc(var(--mmh) * var(--ar, 1))); }
    .mi-by { font: 800 1.8rem var(--display); color: var(--gold); animation: mi-pop .4s cubic-bezier(.2,1.5,.4,1) both; }
    @keyframes mi-pop { from { transform: scale(.4); opacity: 0; } }
    .mi-board { display: grid; gap: .35rem; min-width: 22rem; }
    .mi-board div { display: flex; justify-content: space-between; background: rgba(0,0,0,.25); padding: .4rem .8rem; border-radius: 10px; font-weight: 700; }
    .mi-board div.won { background: rgba(242,194,48,.3); }
    .mi-board b { color: var(--gold); }
    .mi-row { display: flex; gap: 1.5rem; align-items: flex-start; justify-content: center; flex-wrap: wrap; }
    .mi-hall { display: flex; gap: 1rem; justify-content: center; }
    .mi-hall figure { margin: 0; display: flex; flex-direction: column; gap: .3rem; align-items: center; }
    .mi-hall { --mmh: 34vh; } .mi-hall.one { --mmh: 52vh; }
    /* Phone */
    .mi-phone { display: flex; flex-direction: column; gap: .5rem; align-items: center; text-align: center; }
    .mi-phone { --mmh: 42vh; } .mi-prev { width: 100%; }
    .mi-status { font: 800 1.15rem var(--display); }
    .mi-caps { display: flex; flex-direction: column; gap: .35rem; width: min(94vw, 30rem); }
    .mi-caps input { width: 100%; }
    .mi-btns { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; }
    .mi-stars { display: flex; gap: .3rem; justify-content: center; }
    .mi-stars button { font-size: 2rem; width: 3.6rem; height: 3.6rem; border-radius: 14px; border: 0; background: rgba(0,0,0,.25); cursor: pointer; }
    .mi-stars button.on { background: var(--gold); transform: scale(1.1); }
    .mi-hint { font-size: .85rem; opacity: .85; }
  `);
}
