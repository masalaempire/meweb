const radar = document.querySelector('.radar');
const links = Array.from(document.querySelectorAll('.social-links a'));
const scope = document.createElement('div');
scope.className = 'radar-scope';
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
canvas.setAttribute('aria-hidden', 'true');
scope.append(canvas);
const caption = document.createElement('figcaption');
const status = document.createElement('span');
const toggle = document.createElement('button');
toggle.type = 'button';
caption.append(status, toggle);
radar.setAttribute('aria-label', 'Social links radar');
radar.append(scope, caption);

// Coordinates are shared between the graphics and real, keyboard-accessible links.
const positions = [[32,28], [68,23], [79,52], [60,76], [32,68], [53,41]];
const tau = 2 * Math.PI;
const targets = links.map((link, i) => {
  const name = link.getAttribute('aria-label');
  const [x,y] = positions[i] ?? [50+30*Math.cos(i), 50+30*Math.sin(i)];
  const marker = document.createElement('a');
  marker.className = 'radar-signal';
  marker.href = link.href;
  marker.style.left = x + '%';
  marker.style.top = y + '%';
  marker.setAttribute('aria-label', name);
  const label = document.createElement('span');
  label.textContent = name;
  marker.append(label);
  scope.append(marker);
  return { link, marker, name, x, y, bearing: Math.atan2(x-50, 50-y) };
});

let hovered, focused, selected;
function highlight() {
  selected = hovered ?? focused;
  for (const t of targets) {
    for (const el of [t.link,t.marker]) el.classList.toggle('is-active', selected === t);
  }
  status.textContent = selected
    ? selected.name.toUpperCase() + ' / ' + degrees(selected.bearing)
    : String(targets.length).padStart(2,'0') + ' SIGNALS';
  draw();
}
for (const t of targets) {
  for (const el of [t.link,t.marker]) {
    el.addEventListener('pointerenter', () => { hovered = t; highlight(); });
    el.addEventListener('pointerleave', () => { hovered = null; highlight(); });
    el.addEventListener('focus', () => { focused = t; highlight(); });
    el.addEventListener('blur', () => { focused = null; highlight(); });
  }
}

function degrees(angle) {
  return String(Math.round(angle*360/tau + 360) % 360).padStart(3,'0') + '°';
}

// Cache the range rings, azimuth ticks and crosshairs between sweeps.
const plate = document.createElement('canvas');
const base = plate.getContext('2d');
let size = 0, radius = 0, scale = 1;
const font = getComputedStyle(radar).fontFamily;
function prepare(c, pixels) {
  c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = pixels + 'px ' + font;
  c.fillStyle = '#080808';
}
function ring(c, r, count, glyph) {
  for (let i=0; i<count; i++) {
    const a = i*tau/count;
    c.fillText(glyph, Math.sin(a)*r, -Math.cos(a)*r);
  }
}
function resize() {
  size = scope.clientWidth;
  if (!size) return;
  radius = size*.418;
  canvas.width = canvas.height = plate.width = plate.height =
    Math.round(size * Math.min(devicePixelRatio, 2));
  scale = canvas.width/size;
  prepare(base, 10);
  for (const x of [-1,1]) for (const y of [-1,1]) {
    base.fillText('+', x*(size/2-6), y*(size/2-6));
  }
  // A broken coastline on the southwest edge of the chart.
  base.globalAlpha = .65;
  for (let x=-radius; x<0; x+=6) {
    for (let y=0; y<radius; y+=8) {
      if (Math.hypot(x,y)>radius-4) continue;
      const depth = (y-x)/radius + .036*Math.sin(x*.21) + .056*Math.cos(y*.17);
      if (depth>1.18) base.fillText(depth>1.34 ? '#' : depth>1.26 ? '+' : ':', x,y);
    }
  }
  for (let i=1; i<=4; i++) {
    base.globalAlpha = i === 4 ? .9 : .55;
    ring(base, radius*i/4, Math.round(radius*i*tau/(i===4?15:26)), i===4 ? '•' : '.');
  }
  base.globalAlpha = .42;
  for (let r=0; r<radius; r+=9) {
    for (const sign of [-1,1]) {
      base.fillText('-', sign*r, 0);
      base.fillText('|', 0, sign*r);
    }
  }
  base.globalAlpha = 1;
  for (let i=0; i<72; i++) {
    const a = i*tau/72;
    const x = Math.sin(a), y = -Math.cos(a);
    base.fillText(i%6 ? '·' : '+', x*(radius+5), y*(radius+5));
    if (i%6 === 0 && (size>350 || i%18 === 0)) {
      base.fillText(degrees(a), x*(size/2-14), y*(size/2-14));
    }
  }
  draw();
}

let angle = .72;
function draw() {
  if (!size) return;
  ctx.resetTransform();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.globalAlpha = 1;
  ctx.drawImage(plate,0,0);
  prepare(ctx, 10);
  // A wake made of progressively lighter characters, leaving the paper visible.
  for (let r=12; r<radius; r+=7) {
    const step = 7/r;
    for (let i=0; i*step<1; i++) {
      const a = angle-i*step;
      ctx.globalAlpha = i === 0 ? .95 : .65*(1-i*step);
      const glyph = i===0 ? '#' : i*step<.18 ? '+' : i*step<.46 ? ':' : '.';
      ctx.fillText(glyph, r*Math.sin(a), -r*Math.cos(a));
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillText('[+]', 0, 0);
  for (const target of targets) {
    const age = (angle-target.bearing+tau)%tau;
    const active = target === selected;
    if (!active && age >= .85) continue;
    ctx.save();
    ctx.translate((target.x-50)*size/100, (target.y-50)*size/100);
    ctx.globalAlpha = active ? 1 : 1-age/.85;
    ring(ctx, active ? 24 : 10+age*22, 24, active ? '+' : '.');
    ctx.restore();
  }
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduce.matches, onScreen = false, timer;
function update() {
  clearInterval(timer);
  toggle.textContent = paused ? '[ resume ]' : '[ pause ]';
  if (paused || !onScreen || document.hidden) return;
  let previous = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    angle = (angle + Math.min(now-previous, 150)*tau/7600)%tau;
    previous = now;
    draw();
  }, 1000/18);
}
toggle.addEventListener('click', () => { paused = !paused; update(); });
reduce.addEventListener('change', () => { paused = reduce.matches; update(); });
document.addEventListener('visibilitychange', update);
radar.hidden = false;
new ResizeObserver(resize).observe(scope);
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  update();
}).observe(scope);
highlight();
update();
