// Solo only for now: the whole snow field runs in its own frame, filling the screen under the top bar.
let frame = null;

export function renderPlayer(el) {
  if (frame && el.contains(frame)) return;
  frame = document.createElement('iframe');
  frame.title = 'Snowball Fight';
  frame.src = new URL('snow.html', import.meta.url).href;
  Object.assign(frame.style, { position: 'fixed', left: 0, right: 0, bottom: 0, width: '100%', border: 0, background: '#000', touchAction: 'none' });
  el.replaceChildren(frame);
  const size = () => {
    if (!frame.isConnected) return removeEventListener('resize', size);
    const top = Math.ceil(document.querySelector('.solo-bar')?.getBoundingClientRect().bottom || 0);
    frame.style.top = `${top}px`;
    frame.style.height = `calc(100dvh - ${top}px)`;
  };
  size(); addEventListener('resize', size); setTimeout(size, 200);
}
