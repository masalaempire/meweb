// Sample a tube around each closed curve. Matching point counts let us
// interpolate between knots without loading meshes or running a physics loop.
const panel = document.querySelector('.knot');
const button = panel.querySelector('.sculpture');
const canvas = button.querySelector('canvas');
const ctx = canvas.getContext('2d');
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
const outputLevel = .09;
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
  if (master) master.gain.setTargetAtTime(muted ? 0 : outputLevel, audio.currentTime, .018);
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
    master.gain.value = outputLevel;
    const compressor = audio.createDynamicsCompressor();
    compressor.threshold.value = -9;
    compressor.knee.value = 3;
    compressor.ratio.value = 16;
    compressor.attack.value = .003;
    compressor.release.value = .09;
    master.connect(compressor).connect(audio.destination);
    glide = motionVoice();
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
  if (e.target.closest?.('.entrance')) return;
  if (e.isTrusted && e.target !== mute && audio?.state !== 'running') unlock();
}
for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
  document.addEventListener(event, enableSound, true);
}

// Keep one oscillator phase across pointer events, including pauses and
// capture changes. Only the pitch and level move, both with smooth targets.
function motionVoice() {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  gain.gain.value = 0;
  osc.frequency.value = 160;
  osc.setPeriodicWave(audio.createPeriodicWave(
    new Float32Array(4), new Float32Array([0, 1, .16, .04])
  ));
  osc.connect(gain).connect(master);
  osc.start();
  return { pitch: osc.frequency, volume: gain.gain };
}

// Render the short effects once. Their phase is integrated sample by sample,
// and both ends of every note reach zero with a raised-cosine fade.
function effect(notes) {
  const rate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.ceil(.76 * rate), rate);
  const data = buffer.getChannelData(0);
  for (const { hz, delay, level, hover } of notes) {
    const offset = Math.round(delay * rate);
    const length = Math.round((hover ? .46 : .56) * rate);
    let angle = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const fade = Math.min(1, t / .024, (length - 1 - i) / (.045 * rate));
      const envelope = .5 * (1 - cos(PI * fade)) * Math.exp(-10*t);
      const bend = hover
        ? 1 + 1.25*Math.exp(-32*t) - .42*sin(t*39)*Math.exp(-9*t)
        : 1 - .13*Math.exp(-58*t);
      angle += 2*PI * hz * bend / rate;
      data[offset+i] += level * envelope * (sin(angle) + .16*sin(2*angle));
    }
  }
  return buffer;
}

const effects = new Map();
const playing = new Set();
let lastEffect = -Infinity;
function playEffect(key, notes) {
  const t = audio.currentTime;
  if (t - lastEffect < .055) return;
  lastEffect = t;
  if (!effects.has(key)) effects.set(key, effect(notes));
  // At most three one-shots plus the continuous motion voice.
  if (playing.size >= 3) {
    const oldest = playing.values().next().value;
    oldest.gain.gain.setTargetAtTime(0, t, .004);
    oldest.source.stop(t + .045);
    playing.delete(oldest);
  }
  const source = audio.createBufferSource();
  source.buffer = effects.get(key);
  const gain = audio.createGain();
  source.connect(gain).connect(master);
  const entry = { source, gain };
  playing.add(entry);
  source.onended = () => playing.delete(entry);
  source.start();
}

function pluck() {
  if (!unlock()) return;
  const hz = 132 + 12*Math.floor(Math.random()*6);
  playEffect(hz, [{ hz, delay: 0, level: .38, hover: true }]);
}
function reshapeSound() {
  if (!unlock()) return;
  const root = [330, 392, 294, 440, 349, 262, 415, 311][index];
  playEffect(index, [1, 1.51, 2.04].map((ratio,i) => ({
    hz: root*ratio, delay: i*.082, level: .3 - i*.05
  })));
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

// Coalesce high-rate mouse events without retriggering the envelope.
let releaseTimer, lastBend = -Infinity;
function turnSound(dx, dy) {
  if (muted || audio?.state !== 'running') return;
  const t = audio.currentTime;
  if (t - lastBend < .014) return;
  lastBend = t;
  const speed = Math.min(1, hypot(dx,dy)/24);
  glide.pitch.setTargetAtTime(138 + 100*speed + 22*sin(yaw*4 + pitch*3), t, .06);
  glide.volume.setTargetAtTime(.14 + .19*speed, t, .05);
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(quiet, 115);
}
function quiet() {
  clearTimeout(releaseTimer);
  if (glide) glide.volume.setTargetAtTime(0, audio.currentTime, .06);
}
window.addEventListener('blur', quiet);

// Closing the entrance can put the canvas under a stationary pointer.
// Wait for a real movement before playing the first hover note.
let waitForMotion = !!document.querySelector('.entrance[open]');
function pointAt(e) {
  if (e.pointerType === 'touch' || drag) return;
  if (waitForMotion && e.type === 'pointerenter') return;
  waitForMotion = false;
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

// Both modes share projection, mouse displacement, morphs and audio. Resolve
// the nearest surface per character cell to keep crossings legible in ASCII.
const modes = [...panel.querySelectorAll('[data-render]')];
let ascii = true, mix = 1, cols, rows, cell, zBuffer, tones;
const ramp = '.:-=+*#%@';
function fitGrid() {
  cols = Math.min(98, Math.max(48, Math.floor(canvas.clientWidth / 6.7)));
  cell = 500 / cols;
  rows = Math.ceil(cols * .6);
  zBuffer = new Float32Array(rows * cols);
  tones = new Uint8Array(rows * cols);
}
function selectMode(mode, initial = false) {
  ascii = mode === 'ascii';
  for (const item of modes) item.setAttribute('aria-pressed', String((item.dataset.render === 'ascii') === ascii));
  if (initial || reduced.matches) mix = Number(ascii);
  else schedule();
}
for (const item of modes) item.onclick = () => {
  selectMode(item.dataset.render);
  try { localStorage.setItem('knot-render', item.dataset.render); } catch {}
};
try {
  if (localStorage.getItem('knot-render') === 'particles') selectMode('particles', true);
} catch {}

const hint = document.querySelector('.play-hint');
try { hint.hidden = localStorage.getItem('play-hint-dismissed') === 'yes'; }
catch { hint.hidden = false; }
hint.onclick = () => {
  hint.hidden = true;
  try { localStorage.setItem('play-hint-dismissed', 'yes'); } catch {}
};

// Some projected samples fall just over a column apart. Interpolate only
// between neighbors at similar depths, keeping the outline and crossings open.
function bridgeSamples() {
  for (let q = cols + 1; q < zBuffer.length - cols - 1; q++) {
    if (zBuffer[q] !== -Infinity) continue;
    const step = Math.abs(zBuffer[q-1] - zBuffer[q+1]) < .68 ? 1 : cols;
    if (!(Math.abs(zBuffer[q-step] - zBuffer[q+step]) < .68)) continue;
    zBuffer[q] = (zBuffer[q-step] + zBuffer[q+step]) / 2;
    tones[q] = Math.round((tones[q-step] + tones[q+step]) / 2);
  }
}

function printGrid() {
  if (!start) bridgeSamples();
  ctx.globalAlpha = mix;
  ctx.font = (cell / .602) + 'px Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) {
      const q = row * cols + col;
      const depth = zBuffer[q];
      // Leave a hairline of paper where an overlapping strand recedes.
      const behind = (col && zBuffer[q-1] > depth+1.05) ||
        (col+1 < cols && zBuffer[q+1] > depth+1.05) ||
        zBuffer[q-cols] > depth+1.3 || zBuffer[q+cols] > depth+1.3;
      line.push(depth === -Infinity || behind ? ' ' : ramp[tones[q]]);
    }
    ctx.fillText(line.join(''), 0, (row+.5-rows/2)*cell/.602, 500);
  }
}

function draw() {
  if (!zBuffer) fitGrid();
  if (mix) zBuffer.fill(-Infinity);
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
    if (mix < 1) {
      ctx.globalAlpha = (1-mix)*(.69 + distance*.08);
      ctx.fillRect(px, py, size, size);
    }
    if (mix) {
      const col = Math.floor(cols/2 + px/cell);
      const row = Math.floor(rows/2 + py*.602/cell);
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      const q = row*cols + col;
      if (zBuffer[q] >= distance) continue;
      zBuffer[q] = distance;
      const nx = c*current[i+3] + s*current[i+5];
      const ny = u*current[i+4] - v*(c*current[i+5] - s*current[i+3]);
      const light = Math.max(0, -.48*nx - .62*ny + .62*nz);
      tones[q] = Math.round(8*Math.min(1, Math.max(0, .91 - .86*light + distance*.036)));
    }
  }
  if (mix) printGrid();
}

function schedule() {
  if (visible && !document.hidden) frame ??= requestAnimationFrame(tick);
}
function tick(time) {
  frame = null;
  if (!visible || document.hidden) return;
  const dt = Math.min(64, time - lastTime);
  // Limit idle redraws, but respond at the display rate during interaction.
  if (mix === Number(ascii) && !drag && !start && !cursor.strength && !cursor.active &&
      !reduced.matches && !vx && !vy && dt < 32) return schedule();
  lastTime = time;
  if (mix !== Number(ascii)) {
    const step = reduced.matches ? 1 : dt / 300;
    mix = ascii ? Math.min(1, mix + step) : Math.max(0, mix - step);
    schedule();
  }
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
  fitGrid();
  canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 3));
  draw();
}).observe(canvas);
