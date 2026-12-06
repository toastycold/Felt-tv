// "How to play" for games that list rules in their game.config.json (howTo: { goal, steps, phone, tips }).
// The TV shows it full screen (it never scrolls there); phones get a sheet they can scroll.
import { esc } from './ui.js';

export const hasHowTo = (config) => !!config?.howTo?.steps?.length;

export function openHowTo(config, { tv = false } = {}) {
  const h = config.howTo;
  closeHowTo();
  const el = document.createElement('div');
  el.id = 'howto';
  el.className = `howto ${tv ? 'tv' : 'phone'}`;
  el.setAttribute('role', 'dialog');
  el.innerHTML = `<div class="howto-box">
    <h2>How to play ${esc(config.name)}</h2>
    <p class="goal"><strong>Goal:</strong> ${esc(h.goal || '')}</p>
    <ol>${h.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    ${h.phone ? `<p class="phone-how"><strong>On your phone:</strong> ${esc(h.phone)}</p>` : ''}
    ${h.tips?.length ? `<p class="tips"><strong>Tips:</strong> ${h.tips.map(esc).join(' ')}</p>` : ''}
    <button class="btn btn-primary btn-big" id="howto-close">Got it</button></div>`;
  document.body.appendChild(el);
  const close = () => closeHowTo();
  el.querySelector('#howto-close').onclick = close;
  el.onclick = (e) => { if (e.target === el) close(); };
  el._key = (e) => { if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack') { e.preventDefault(); close(); } };
  addEventListener('keydown', el._key);
  if (tv) el.querySelector('#howto-close').focus();   // TV remotes need focus; phones should start at the top
  if (tv) fitTv(el);
}

export function closeHowTo() {
  const el = document.getElementById('howto');
  if (!el) return;
  removeEventListener('keydown', el._key);
  el.remove();
}

// On the TV the text shrinks until it fits on one screen.
function fitTv(el) {
  const box = el.querySelector('.howto-box');
  let size = 1.5;
  box.style.fontSize = `${size}rem`;
  while (box.scrollHeight > innerHeight * 0.92 && size > 0.8) { size -= 0.05; box.style.fontSize = `${size}rem`; }
}
