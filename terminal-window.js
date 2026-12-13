// Keep the preferred size separate from the viewport-constrained rectangle.
// Opening a keyboard or rotating a phone should never overwrite the saved size.
export function setupWindow(dialog) {
  const title = dialog.querySelector('header');
  const grip = dialog.querySelector('.term-grip');
  const toggle = dialog.querySelector('.term-toggle');
  const log = dialog.querySelector('[role="log"]');
  const key = 'terminal-size';
  const viewport = window.visualViewport;
  const preferred = dialog.getBoundingClientRect().toJSON();
  let full = false;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Number.isFinite(saved?.width) && Number.isFinite(saved?.height)) {
      preferred.width = saved.width;
      preferred.height = saved.height;
    }
  } catch { /* Storage may be disabled. */ }

  function fit() {
    const w = viewport?.width ?? innerWidth;
    const h = viewport?.height ?? innerHeight;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const width = full ? w : Math.min(w, Math.max(280, preferred.width));
    const height = full ? h : Math.min(h, Math.max(200, preferred.height));
    const bottom = log.scrollHeight - log.scrollTop - log.clientHeight < 2;
    Object.assign(dialog.style, {
      width: width+'px', height: height+'px',
      left: (left + Math.min(w-width, Math.max(0, preferred.x)))+'px',
      top: (top + Math.min(h-height, Math.max(0, preferred.y)))+'px'
    });
    if (bottom) log.scrollTop = log.scrollHeight;
  }

  function save() {
    try {
      const {width,height} = preferred;
      localStorage.setItem(key, JSON.stringify({width,height}));
    } catch { /* The current window still works without persistence. */ }
  }

  function maximize() {
    full = !full;
    dialog.classList.toggle('maximized', full);
    grip.hidden = full;
    toggle.textContent = full ? '[ - ]' : '[ + ]';
    toggle.setAttribute('aria-label', full ? 'Restore terminal' : 'Maximize terminal');
    fit();
  }
  toggle.onclick = maximize;
  title.ondblclick = event => {
    if (!event.target.closest('button')) maximize();
  };
  dialog.oncancel = event => {
    if (!full) return;
    event.preventDefault();
    maximize();
  };

  function adjust(start, dx, dy, resizing) {
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    if (resizing) {
      preferred.width = Math.max(280,Math.min(start.width+dx,(viewport?.width ?? innerWidth)+left-start.x));
      preferred.height = Math.max(200,Math.min(start.height+dy,(viewport?.height ?? innerHeight)+top-start.y));
    } else {
      preferred.x = start.x-left+dx;
      preferred.y = start.y-top+dy;
    }
    fit();
  }

  for (const handle of [title, grip]) {
    handle.onpointerdown = event => {
      if (full || !event.isPrimary || event.button !== 0 ||
          (handle === title && event.target.closest('button'))) return;
      event.preventDefault();
      const start = dialog.getBoundingClientRect();
      handle.setPointerCapture(event.pointerId);
      handle.onpointermove = move => {
        if (move.pointerId === event.pointerId && !full)
          adjust(start, move.clientX-event.clientX, move.clientY-event.clientY, handle === grip);
      };
      handle.onlostpointercapture = () => {
        handle.onpointermove = null;
        if (handle === grip) save();
      };
    };
  }
  grip.onkeydown = event => {
    const delta = new Map([['ArrowLeft',[-16,0]],['ArrowRight',[16,0]],
      ['ArrowUp',[0,-16]],['ArrowDown',[0,16]]]).get(event.key);
    if (!delta) return;
    event.preventDefault();
    adjust(dialog.getBoundingClientRect(), ...delta, true);
    save();
  };

  fit();
  const listeners = new AbortController();
  const options = {signal: listeners.signal};
  window.addEventListener('resize',fit,options);
  viewport?.addEventListener('resize',fit,options);
  viewport?.addEventListener('scroll',fit,options);
  dialog.addEventListener('close', () => listeners.abort(), {once:true});
  return maximize;
}
