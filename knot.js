// Sample a tube around each closed curve. Matching point counts let us
// interpolate between knots without loading meshes or running a physics loop.
const panel = document.querySelector('.knot');
const button = panel.querySelector('.sculpture');
const canvas = button.querySelector('canvas');
const ctx = canvas.getContext('2d');
const label = panel.querySelector('[aria-live]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const { sin, cos, hypot, PI } = Math;

function tube(curve, radius) {
  const points = [];
  for (let i = 0; i < 288; i++) {
    const t = 2 * PI * i / 288;
    const center = curve(t);
    const d = curve(t + .001).map((v, k) => v - center[k]);
    const [x, y, z] = d.map(v => v / hypot(...d));
    const h = hypot(x, y);
    // Two unit vectors perpendicular to the curve tangent.
    const a = [-y / h, x / h, 0];
    const b = [-z * x / h, -z * y / h, h];
    for (let j = 0; j < 36; j++) {
      const angle = 2 * PI * j / 36;
      const n = a.map((v, k) => v * cos(angle) + b[k] * sin(angle));
      points.push(...center.map((v, k) => v + radius * n[k]), ...n);
    }
  }
  return new Float32Array(points);
}

// A 144 x 72 grid matches the tube's 10,368 particles. The cross product
// of the two tangents gives the outward normal used by the dot renderer.
function surface(sample) {
  const points = [];
  for (let i = 0; i < 144; i++) {
    const u = 2*PI*i/144;
    for (let j = 0; j < 72; j++) {
      const v = (j+.5)/72;
      const p = sample(u, v);
      const [a,b,c] = sample(u+.0001,v).map((n,k) => n-p[k]);
      const [d,e,f] = sample(u,v+.0001).map((n,k) => n-p[k]);
      const normal = [b*f-c*e, c*d-a*f, a*e-b*d];
      const length = hypot(...normal);
      points.push(...p, ...normal.map(n => n/length));
    }
  }
  return new Float32Array(points);
}

function sphere(u, v) {
  const latitude = PI*(v-.5);
  return [cos(latitude)*cos(u), cos(latitude)*sin(u), sin(latitude)];
}

const knots = [
  tube(t => [sin(t) + 2*sin(2*t), cos(t) - 2*cos(2*t), -sin(3*t)], .58),
  // Fluted globe
  surface((u,v) => {
    const radius = 2.65 + .52*cos(7*u + 8*v)*sin(PI*v)**2;
    return sphere(u,v).map(x => x*radius);
  }),

  tube(t => [2.45*cos(t), 2.45*sin(t), 1.3*sin(4*t)], .64),
  tube(t => [(2 + cos(5*t))*cos(2*t), (2 + cos(5*t))*sin(2*t), sin(5*t)], .42),
  tube(t => [2.75*sin(t), 1.65*sin(2*t), 1.2*cos(t)], .62),
  // Rounded cube
  surface((u,v) => {
    const p = sphere(u,v);
    const norm = (p[0]**8 + p[1]**8 + p[2]**8)**(1/8);
    return p.map(x => x*2.22/norm);
  }),
  // Five-petal rosette
  tube(t => [(2+.88*cos(5*t))*cos(t), (2+.88*cos(5*t))*sin(t), .7*sin(5*t)], .4),
  // A torus with a twisting elliptical cross-section
  surface((u,v) => {
    const a = 1.26*cos(2*PI*v), b = .42*sin(2*PI*v);
    const radius = 2.06 + a*cos(2*u) - b*sin(2*u);
    return [radius*cos(u), radius*sin(u), a*sin(2*u) + b*cos(2*u)];
  })
];
const current = knots[0].slice();
let index = 0, yaw = -.24, pitch = .36;
let start, frame, drag, moved = false, vx = 0, vy = 0;

let visible = false, lastTime = 0;
const cursor = { x: 0, y: 0, strength: 0, active: false };

// Each dot keeps its own phase across frames and shape changes.
const phase = Float32Array.from({ length: current.length / 6 }, () => Math.random() * 2 * PI);
let flow = 0;

// Hover and drag share a low pitch bend. Shape changes have a separate chime.
const mute = panel.querySelector('.mute');
let audio, master, glide, muted = false;
try { muted = localStorage.getItem('knot-muted') === 'true'; } catch {}
function updateMute() {
  const blocked = !muted && audio?.state === 'suspended';
  const action = muted ? 'unmute' : blocked ? 'enable sound' : 'mute';
  mute.textContent = '[ ' + action + ' ]';
  mute.setAttribute('aria-label', blocked ? 'Enable sound' : muted ? 'Unmute sculpture' : 'Mute sculpture');
}

mute.addEventListener('click', () => {
  if (!muted && audio?.state === 'suspended') {
    pluck();
    return;
  }
  muted = !muted;
  if (master) master.gain.setTargetAtTime(muted ? 0 : .105, audio.currentTime, .018);
  updateMute();
  try { localStorage.setItem('knot-muted', String(muted)); } catch {}
  if (muted) quiet();
  else pluck();
});

function unlock() {
  if (muted || !window.AudioContext) return false;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = .105;
    master.connect(audio.destination);
    audio.addEventListener('statechange', () => {
      updateMute();
      if (audio.state === 'running' && cursor.active && !drag) hoverSound(0, 0);
    });
  }
  if (audio.state === 'suspended') audio.resume().catch(updateMute);
  return true;
}

// Prepare the graph before the pointer enters. If autoplay is blocked,
// resume on the first gesture without requiring a shape change.
function enableSound(e) {
  if (e.isTrusted && e.target !== mute && audio?.state !== 'running') unlock();
}
for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
  document.addEventListener(event, enableSound, true);
}

// A soft fundamental with a little second harmonic and a detuned overtone.
function voice(hz) {
  const gain = audio.createGain();
  gain.gain.value = 0;
  gain.connect(master);
  const sources = [1, 2, 3.03].map((ratio, i) => {
    const osc = audio.createOscillator();
    const level = audio.createGain();
    level.gain.value = [1, .23, .08][i];
    osc.frequency.value = hz * ratio;
    osc.connect(level).connect(gain);
    osc.start();
    return { osc, ratio };
  });
  return {
    volume: gain.gain,
    bend(target, time, speed) {
      for (const {osc, ratio} of sources) osc.frequency.setTargetAtTime(target * ratio, time, speed);
    },
    stop(time) {
      for (const {osc} of sources) osc.stop(time);
    }
  };
}

function pluck() {
  if (!unlock()) return;
  const t = audio.currentTime;
  const base = 116 + Math.random()*78;
  const note = voice(base * (1.6 + Math.random()));
  note.volume.setValueAtTime(0, t);
  note.volume.linearRampToValueAtTime(.66, t + .028);
  note.volume.exponentialRampToValueAtTime(.0001, t + .44);
  note.bend(base * .72, t, .033);
  note.bend(base * (1.2 + Math.random()*.65), t + .067, .035);
  note.bend(base * .85, t + .15, .046);
  note.stop(t + .46);
}

// Stagger three bright, inharmonic notes through the shape transition.
function reshapeSound() {
  if (!unlock()) return;
  const root = [330, 392, 294, 440, 349, 262, 415, 311][index];
  const now = audio.currentTime;
  for (const [i, ratio] of [1, 1.51, 2.04].entries()) {
    const t = now + i * .082;
    const note = voice(root * ratio * .87);
    note.volume.setValueAtTime(0, t);
    note.volume.linearRampToValueAtTime(.39 - i*.06, t + .012);
    note.volume.exponentialRampToValueAtTime(.0001, t + .56);
    note.bend(root * ratio, t, .016);
    note.stop(t + .58);
  }
}

let lastHover = -Infinity;
function hoverSound(dx, dy) {
  // Never queue stale hover sounds while the browser is blocking playback.
  if (muted || audio?.state !== 'running' || performance.now() - lastHover < 320) return;
  if (!dx && !dy) {
    lastHover = performance.now();
    pluck();
  } else {
    turnSound(dx, dy);
  }
}

// Reuse the same oscillators across the hover-to-drag transition.
// Only set targets at the current time so an in-flight fade stays continuous.
let releaseTimer;
function turnSound(dx, dy) {
  if (muted || audio?.state !== 'running') return;
  const t = audio.currentTime;
  const speed = Math.min(1, hypot(dx,dy)/24);
  glide ??= voice(150);
  glide.bend(125 + 120*speed + 26*sin(yaw*4 + pitch*3), t, .045);
  glide.volume.setTargetAtTime(.14 + .29*speed, t, .04);
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(quiet, 85);
}
function quiet() {
  clearTimeout(releaseTimer);
  if (!glide) return;
  const t = audio.currentTime;
  glide.volume.setTargetAtTime(0, t, .045);
  // Stop only after the tail has decayed by more than 90 dB.
  glide.stop(t + .5);
  glide = null;
}
window.addEventListener('blur', quiet);

function updateLabel() {
  label.textContent = [index + 1, knots.length].map(n => String(n).padStart(2,'0')).join('/');
}
updateLabel();

function pointAt(e) {
  if (e.pointerType === 'touch' || drag) return;
  const entering = !cursor.active;
  const oldX = cursor.x, oldY = cursor.y;
  const rect = canvas.getBoundingClientRect();
  cursor.x = (e.clientX - rect.left) * 500 / rect.width - 250;
  cursor.y = (e.clientY - rect.top) * 500 / rect.height - 250;
  cursor.active = true;
  schedule();
  if (entering) {
    if (unlock()) hoverSound(0, 0);
  } else if (cursor.x !== oldX || cursor.y !== oldY) {
    hoverSound(cursor.x - oldX, cursor.y - oldY);
  }
}
function releaseDots() {
  if (cursor.active) quiet();
  cursor.active = false;
  schedule();
}
canvas.addEventListener('pointerenter', pointAt);
canvas.addEventListener('pointermove', pointAt);
canvas.addEventListener('pointerleave', releaseDots);
canvas.addEventListener('pointercancel', releaseDots);

function draw() {
  const c = cos(yaw), s = sin(yaw), u = cos(pitch), v = sin(pitch);
  const scale = canvas.width / 500;
  ctx.setTransform(scale, 0, 0, scale, canvas.width/2, canvas.height/2);
  ctx.clearRect(-250, -250, 500, 500);
  ctx.fillStyle = '#080808';
  for (let i = 0; i < current.length; i += 6) {
    const x = current[i], y = current[i+1], z = current[i+2];
    const depth = c*z - s*x;
    const nz = v*current[i+4] + u*(c*current[i+5] - s*current[i+3]);
    if (nz < 0) continue;
    const distance = v*y + u*depth;
    const size = 1.65 + distance*.23 + (1-nz)*.55;
    ctx.globalAlpha = .69 + distance*.08;
    let px = (c*x + s*z)*61, py = (u*y - v*depth)*61;
    // A shifting edge moves groups of dots together. Smaller eddies separate neighbors.
    if (cursor.strength) {
      const dx = px - cursor.x, dy = py - cursor.y;
      const r2 = dx*dx + dy*dy;
      if (r2 < 110 * 110) {
        const r = Math.sqrt(r2);
        const angle = Math.atan2(dy, dx);
        const seed = phase[i / 6];
        const edge = 36 + 7*sin(3*angle + flow) + 5*cos(5*angle - .7*flow);
        const push = edge + 7*sin(seed + 1.4*flow) + 2*distance;
        const drift = 9*cos(2*angle - flow) + 5*sin(seed - flow);
        const weight = cursor.strength * (1 - r/110)**2 / (r || 1);
        px += (dx*push - dy*drift) * weight;
        py += (dy*push + dx*drift) * weight;
      }
    }
    ctx.fillRect(px, py, size, size);
  }
}

function schedule() {
  if (visible && !document.hidden) frame ??= requestAnimationFrame(tick);
}
function tick(time) {
  frame = null;
  if (!visible || document.hidden) return;
  const dt = Math.min(64, time - lastTime);
  // Limit idle redraws, but respond at the display rate during interaction.
  if (!drag && !start && !cursor.strength && !cursor.active &&
      !reduced.matches && !vx && !vy && dt < 32) return schedule();
  lastTime = time;
  if (!reduced.matches && cursor.strength) flow += dt * .0016;
  const target = cursor.active ? 1 : 0;
  cursor.strength += (target - cursor.strength) *
    (reduced.matches ? 1 : 1 - Math.exp(-dt / (target ? 55 : 95)));
  if (Math.abs(target - cursor.strength) < .005) cursor.strength = target;
  if (start) {
    const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (time-start.time)/760));
    const blend = t*t*(3-2*t);
    for (let i = 0; i < current.length; i++) {
      current[i] = start.points[i]*(1-blend) + knots[index][i]*blend;
    }
    if (t === 1) start = null;
  }
  if (!drag && !reduced.matches) {
    yaw += dt * .00012 * (cursor.active ? .3 : 1);
    yaw += vx * dt * .06;
    pitch += vy * dt * .06;
    const decay = .94 ** (dt / (1000/60));
    vx *= decay;
    vy *= decay;
    if (hypot(vx, vy) < .0005) vx = vy = 0;
    schedule();
  }
  if (start || cursor.strength !== target) schedule();
  draw();
}

button.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  cursor.active = false;
  schedule();
  unlock();
  button.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  moved = false;
  vx = vy = 0;
});
button.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!moved && hypot(dx, dy) < 5) return;
  moved = true;
  turnSound(dx,dy);
  drag.x = e.clientX;
  drag.y = e.clientY;
  vx = dx * .009;
  vy = dy * .009;
  yaw += vx;
  pitch += vy;
  schedule();
});
button.addEventListener('lostpointercapture', () => {
  // Capture release can synthesize another pointerenter over the canvas.
  lastHover = performance.now();
  quiet();
  drag = null;
  schedule();
});
button.addEventListener('click', e => {
  if (moved && e.detail) return;
  start = { points: current.slice(), time: performance.now() };
  index = (index + 1) % knots.length;
  updateLabel();
  schedule();
  lastHover = performance.now();
  reshapeSound();
});
button.addEventListener('keydown', e => {
  const steps = {ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0]};
  if (!steps[e.key]) return;
  e.preventDefault();
  const [x,y] = steps[e.key];
  vx = vy = 0;
  yaw += x*.16;
  pitch += y*.16;
  schedule();
});

reduced.addEventListener('change', () => {
  vx = vy = 0;
  schedule();
});
document.addEventListener('visibilitychange', schedule);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  schedule();
}).observe(canvas);
panel.hidden = false;
unlock();
updateMute();
new ResizeObserver(() => {
  canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 3));
  draw();
}).observe(canvas);
