// Point your phone's camera at the TV's QR code to fill in the room code.
// Uses the browser's built-in barcode reader when there is one, otherwise a small QR library.

/** Pulls the 4-letter room code out of whatever the QR holds (a join link or just the code). */
export function codeFrom(text) {
  try { const c = new URL(text).searchParams.get('code'); if (c) return c.toUpperCase().slice(0, 4); } catch { /* not a link */ }
  const m = String(text || '').toUpperCase().match(/\b[A-Z]{4}\b/);
  return m ? m[0] : '';
}

/** Opens a full-screen camera view; resolves with the room code, or '' if cancelled. */
export function scanForCode() {
  return new Promise(async (resolve) => {
    const box = document.createElement('div');
    box.className = 'qr-scan';
    box.innerHTML = `<video playsinline muted></video><div class="qr-frame"></div>
      <p class="qr-tip">Point at the QR code on the TV</p>
      <div class="qr-zoom" hidden><button type="button" class="qr-z" data-z="-1" aria-label="Zoom out">−</button>
        <input type="range" min="1" max="4" step="0.1" value="1" aria-label="Zoom"><button type="button" class="qr-z" data-z="1" aria-label="Zoom in">+</button><span class="qr-zv">1×</span></div>
      <button class="btn btn-primary qr-cancel" type="button">Cancel</button>`;
    document.body.appendChild(box);
    const video = box.querySelector('video');
    let stream = null, done = false, raf = 0;
    const finish = (code) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      box.remove();
      resolve(code);
    };
    box.querySelector('.qr-cancel').onclick = () => finish('');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch {
      box.querySelector('.qr-tip').textContent = "Couldn't open the camera. Allow camera access for this site, or type the code instead.";
      return;
    }
    video.srcObject = stream;
    await video.play().catch(() => {});

    // Zoom: the camera's own zoom when it has one (sharper), otherwise a digital zoom on the
    // picture. The reader then looks only at the zoomed-in middle, so small or far codes read.
    const track = stream.getVideoTracks()[0];
    const caps = track?.getCapabilities?.() || {};
    const lens = caps.zoom && caps.zoom.max > caps.zoom.min ? caps.zoom : null;
    const zoomBox = box.querySelector('.qr-zoom'), range = zoomBox.querySelector('input'), label = zoomBox.querySelector('.qr-zv');
    let digital = 1;
    if (lens) { range.min = lens.min; range.max = Math.min(lens.max, 10); range.step = lens.step || 0.1; range.value = track.getSettings?.().zoom || lens.min; }
    const setZoom = (z) => {
      z = Math.max(Number(range.min), Math.min(Number(range.max), z));
      range.value = z; label.textContent = `${Math.round(z * 10) / 10}×`;
      if (lens) track.applyConstraints({ advanced: [{ zoom: z }] }).catch(() => {});
      else { digital = z; video.style.transform = `scale(${z})`; }
    };
    range.oninput = () => setZoom(Number(range.value));
    zoomBox.querySelectorAll('.qr-z').forEach((b) => (b.onclick = () => setZoom(Number(range.value) + Number(b.dataset.z) * 0.5)));
    // Pinch with two fingers to zoom too.
    let pinch = null;
    box.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), z: Number(range.value) }; }, { passive: true });
    box.addEventListener('touchmove', (e) => { if (pinch && e.touches.length === 2) setZoom(pinch.z * Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY) / pinch.d); }, { passive: true });
    box.addEventListener('touchend', () => { pinch = null; }, { passive: true });
    zoomBox.hidden = false;
    setZoom(Number(range.value));

    // The part of the picture to read: all of it, or just the middle when zoomed digitally.
    const frame = document.createElement('canvas');
    const fctx = frame.getContext('2d', { willReadFrequently: true });
    const grab = () => {
      const w = video.videoWidth, h = video.videoHeight;
      if (!w) return null;
      const cw = w / digital, ch = h / digital, sc = Math.min(1, 720 / cw);
      frame.width = cw * sc; frame.height = ch * sc;
      fctx.drawImage(video, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, frame.width, frame.height);
      return frame;
    };
    let detect;
    if ('BarcodeDetector' in window) {
      const d = new window.BarcodeDetector({ formats: ['qr_code'] });
      detect = async () => { const f = digital > 1 ? grab() : video; return f ? (await d.detect(f))[0]?.rawValue || '' : ''; };
    } else {
      const { default: jsQR } = await import('https://esm.sh/jsqr@1.4.0');
      detect = async () => {
        const f = grab();
        if (!f) return '';
        return jsQR(fctx.getImageData(0, 0, f.width, f.height).data, f.width, f.height)?.data || '';
      };
    }
    const tick = async () => {
      if (done) return;
      try {
        const text = await detect();
        const code = text && codeFrom(text);
        if (code) { navigator.vibrate?.(40); finish(code); return; }
      } catch { /* keep looking */ }
      raf = requestAnimationFrame(() => setTimeout(tick, 120));
    };
    tick();
  });
}
