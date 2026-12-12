// Sample a tube around each closed curve. Matching point counts let us
// interpolate between knots without loading meshes or running a physics loop.
const button = document.querySelector('.knot');
const canvas = button.querySelector('canvas');
const ctx = canvas.getContext('2d');
const label = button.querySelector('span');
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

const knots = [
  tube(t => [sin(t) + 2*sin(2*t), cos(t) - 2*cos(2*t), -sin(3*t)], .58),
  tube(t => [2.45*cos(t), 2.45*sin(t), 1.3*sin(4*t)], .64),
  tube(t => [(2 + cos(5*t))*cos(2*t), (2 + cos(5*t))*sin(2*t), sin(5*t)], .42)
];
const current = knots[0].slice();
let index = 0, yaw = -.24, pitch = .36;
let start, frame, drag, moved = false, vx = 0, vy = 0;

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
    ctx.fillRect((c*x + s*z)*61, (u*y - v*depth)*61, size, size);
  }
}

function schedule() {
  frame ??= requestAnimationFrame(tick);
}
function tick(time) {
  frame = null;
  if (start) {
    const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (time-start.time)/760));
    const blend = t*t*(3-2*t);
    for (let i = 0; i < current.length; i++) {
      current[i] = start.points[i]*(1-blend) + knots[index][i]*blend;
    }
    if (t === 1) start = null;
  }
  if (!drag && !reduced.matches && hypot(vx, vy) > .0005) {
    yaw += vx;
    pitch += vy;
    vx *= .94;
    vy *= .94;
    schedule();
  }
  if (start) schedule();
  draw();
}

button.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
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
  drag.x = e.clientX;
  drag.y = e.clientY;
  vx = dx * .009;
  vy = dy * .009;
  yaw += vx;
  pitch += vy;
  schedule();
});
button.addEventListener('lostpointercapture', () => {
  drag = null;
  schedule();
});
button.addEventListener('click', e => {
  if (moved && e.detail) return;
  start = { points: current.slice(), time: performance.now() };
  index = (index + 1) % knots.length;
  label.textContent = '0' + (index + 1) + ' / 03';
  schedule();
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

button.hidden = false;
new ResizeObserver(() => {
  canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 3));
  draw();
}).observe(canvas);
