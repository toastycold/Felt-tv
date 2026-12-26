// The slideshow at the end of Telestrations: one page of a sketchbook at a time, on every phone at once.
// Everyone sees the same slide (it follows state.revealBook / revealPage); only the VIP gets the buttons.
import { esc, nameOf } from '../../js/ui.js';

/** What the Next button does from here (TV and phone say the same thing). */
export function nextLabel(s) {
  const book = s.books[s.revealBook];
  return s.revealPage < book.pages.length ? 'Next page' : s.revealBook < s.books.length - 1 ? 'Next book' : 'Finish';
}

const atStart = (s) => s.revealBook === 0 && s.revealPage === 0;

export const slideButtons = (s) => `<div class="ts-slide-nav">
  <button class="btn btn-ghost" id="ts-prev" ${atStart(s) ? 'disabled' : ''}>Back</button>
  <button class="btn btn-primary btn-big" id="ts-next">${nextLabel(s)}</button></div>`;

/** Buttons send the slide they were pressed on, so a double tap never skips a page. */
export function wireSlideButtons(el, s, sendAction) {
  const at = { book: s.revealBook, page: s.revealPage };
  el.querySelector('#ts-next')?.addEventListener('click', () => sendAction('game:reveal-next', at));
  el.querySelector('#ts-prev')?.addEventListener('click', () => sendAction('game:reveal-prev', at));
}

const words = (t) => (t ? esc(t) : '<em>(no guess)</em>');

export function slideHtml(s, players, isVip) {
  const book = s.books[s.revealBook], k = s.revealPage, page = book.pages[k - 1];
  const caption = k === 0 ? 'The secret word' : `${esc(nameOf(page.by, players))} ${page.type === 'draw' ? 'drew' : 'guessed'}`;
  const slide = page?.type === 'draw'
    ? `<canvas class="ts-art" width="800" height="600" data-media="${page.media}"></canvas>`
    : `<div class="ts-slide-words">${k === 0 ? esc(book.word) : words(page.text)}</div>`;
  // Every page shown so far in this book, so you can see where it went wrong. Pages to come stay blank.
  const strip = [0, ...book.pages.map((_, i) => i + 1)].map((i) => {
    const pg = book.pages[i - 1];
    const inside = i > k ? '' : pg?.type === 'draw' ? `<canvas width="160" height="120" data-media="${pg.media}"></canvas>` : `<span>${i === 0 ? esc(book.word) : words(pg.text)}</span>`;
    return `<div class="ts-thumb ${i === k ? 'now' : ''} ${i > k ? 'next' : ''}">${inside}</div>`;
  }).join('');
  const ended = k > 0 && k === book.pages.length ? `It started as “${esc(book.word)}”` : '';
  return `<div class="ts-slideshow">
    <div class="ts-slide-head"><b>${esc(nameOf(book.owner, players))}'s sketchbook</b><span>${s.revealBook + 1} of ${s.books.length}</span></div>
    <div class="ts-slide-by">${caption}</div>
    <div class="ts-slide">${slide}</div>
    <div class="ts-slide-end">${ended}</div>
    <div class="ts-strip">${strip}</div>
    ${isVip ? slideButtons(s) : `<p class="muted center">${esc(players[0]?.name || 'The VIP')} is running the slideshow.</p>`}
  </div>`;
}
