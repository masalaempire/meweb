// Three small character drawings. Measure in half-widths so that circular
// forms stay round even though characters are taller than they are wide.
const { sin, cos, hypot, atan2, PI, max, min, abs, floor } = Math;
const figure = document.querySelector('.interest-art');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
const caption = document.createElement('figcaption');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ink = ' .:;=+*ox%#@';
const shade = value => ink[Math.round(min(1, max(0, value)) * (ink.length-1))];

function planet(x, y, t, seed) {
  // Tilt the planet and its ring plane together.
  const u = .927*x - .375*y, v = .375*x + .927*y;
  const r = hypot(u, v/.31);
  const d = hypot(u,v) / .409;
  if (r > .486 && r < .974 && (v > 0 || d > 1)) {
    if ((r > .778 && r < .81) || (r > .91 && r < .927)) return ' ';
    const bands = .53 + .21*cos(51*r) + .12*sin(83*r) + .07*sin(36*r + t*.35);
    return shade(bands * (r < .78 ? 1.2 : .72) + (abs(r-.75)<.01 ? .21 : 0));
  }
  if (d <= 1) {
    const z = Math.sqrt(1-d*d);
    const lat = v/.409 + .29*z;
    const lon = atan2(u/.409,z) - t*.31;
    const swirls = lat + .027*sin(lon*4+lat*9) + .018*cos(8*lon-6*lat);
    const clouds = .1*sin(21*swirls) + .09*cos(37*swirls) + .08*sin(72*swirls);
    const light = -.64*u/.409 - .46*v/.409 + .61*z;
    const shadow = lat > .08 && lat < .21 && u > -.25 ? .21 : 0;
    return shade(.66 - .46*light + clouds + shadow - .31*d**14);
  }
  if (seed < .004) return '+';
  if (seed < .022) return sin(seed*911 + t*1.7) > .55 ? '*' : '.';
  return ' ';
}

function vinyl(x, y, t) {
  const u = x+.12, r = hypot(u,y);
  const a = atan2(y,u), phase = a - t*PI*10/9;
  // Tonearm with a pivot and a rectangular cartridge.
  const pivot = hypot(x-.63,y+.41);
  if (pivot < .105) return pivot < .036 || pivot > .08 ? '#' : '.';
  const arm = (x-.63)*.866 + (y+.41)*.5;
  const along = -(x-.63)*.5 + (y+.41)*.866;
  if (along > .634 && along < .78 && abs(arm)<.048) return '@';
  if (along > 0 && along < .66 && abs(arm)<.035) return abs(arm)>.013 ? '/' : ' ';
  if (r > .6) return ' ';
  if (r > .566) return r > .584 ? '+' : '@';
  if (r < .022) return '@';
  if (r < .184) {
    if (r > .16) return '=';
    return cos(phase) > .76 && r > .068 ? '#' : '.';
  }
  const reflection = Math.pow(abs(cos(a+.83)), 8);
  const groove = .76 + .14*cos(113*r) - .48*reflection;
  return shade(groove + .11*sin(phase*3) + .1*cos(10*phase+77*r));
}

function chip(x,y,t) {
  const u = max(abs(x),abs(y)), v = abs(x)>abs(y) ? y : x;
  if (u < .31) {
    if (hypot(x+.239,y+.235)<.029) return 'o';
    if (u > .28) return '#';
    if (u > .22) return '.';
    if (u > .19) return '+';
    if (u < .145) {
      const column = floor((x+.15)*36), row = floor((y+.15)*29);
      return shade(.48 + .32*sin(column*2+row*.6+t*2) + .15*cos(row*8-t));
    }
    return ' ';
  }
  const horizontal = abs(x) > abs(y);
  const bend = min(.16,max(0,u-.43));
  if (abs(v) < bend) {
    if (abs(v) > .015 || u >= .6) return ' ';
    return horizontal ? '-' : '|';
  }
  const track = v - Math.sign(v)*bend;
  const lane = Math.round(track/.084);
  const end = (horizontal ? .82 : .56) + .09*cos(lane*12.1+Math.sign(x+y));
  if (abs(lane)>3 || u>end+.019) return ' ';
  if (hypot(track-lane*.084,u-end)<.019) return 'o';
  if (abs(track-lane*.084) > .0208) return ' ';
  if (u < .37 || sin(14*u-t*4+lane*123) > .79) return '#';
  if (u > .43 && u < .59) return x*y>0 ? '\\' : '/';
  return horizontal ? '-' : '|';
}

const drawings = { planet, vinyl, chip };
const descriptions = {
  planet: 'A ringed planet turning among stars',
  vinyl: 'A vinyl record spinning under a stylus',
  chip: 'A processor with pulsing circuit traces'
};
let active = 'planet', visible = false, paused = false;
let timer, columns = 0, rows = 0, elapsed = 0;
function draw() {
  if (!columns) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = '12px Menlo, Consolas, monospace';
  const advance = ctx.measureText('M').width;
  ctx.save();
  ctx.scale(canvas.width / (columns*advance), canvas.height / (rows*12));
  ctx.fillStyle = '#080808';
  const art = drawings[active];
  const time = elapsed / 1000;
  // Seed star positions identically on each frame.
  let seed = 27;
  for (let j=0; j<rows; j++) {
    let line = '';
    for (let i=0; i<columns; i++) {
      seed = (seed*16807) % 2147483647;
      line += art((i+.5)*2/columns-1, ((j+.5)/rows-.5)*1.4, time, seed/2147483647);
    }
    ctx.fillText(line, 0, j*12+10);
  }
  ctx.restore();
}

function sync() {
  clearInterval(timer);
  if (!visible || document.hidden) return;
  draw();
  if (paused || reduced.matches) return;
  let last = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    elapsed += min(160,now-last);
    last = now;
    draw();
  }, 1000/15);
}

const controls = [];
function selectArt(name) {
  active = name;
  canvas.setAttribute('aria-label', descriptions[name]);
  for (const control of controls) {
    control.setAttribute('aria-pressed', String(control.dataset.art === name));
  }
  draw();
}
function control(name, callback) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.addEventListener('click', callback);
  caption.append(b);
  return b;
}

caption.append('[ ');
for (const name of Object.keys(drawings)) {
  if (controls.length) caption.append(' / ');
  const b = control(name, () => selectArt(name));
  b.dataset.art = name;
  controls.push(b);
}
caption.append(' ]');
const pause = control('[ pause ]', () => {
  paused = !paused;
  pause.textContent = paused ? '[ play ]' : '[ pause ]';
  sync();
});
function motionChange() {
  pause.hidden = reduced.matches;
  sync();
}
for (const b of document.querySelectorAll('.short-copy [data-art]')) {
  const select = () => selectArt(b.dataset.art);
  b.addEventListener('pointerenter', select);
  b.addEventListener('focus', select);
  b.addEventListener('click', select);
  b.setAttribute('aria-controls','interest-drawing');
  b.setAttribute('title', 'Show ' + descriptions[b.dataset.art].toLowerCase());
}

canvas.id = 'interest-drawing';
canvas.setAttribute('role','img');
figure.append(canvas,caption);
figure.hidden = false;
selectArt(active);
motionChange();
reduced.addEventListener('change', motionChange);
document.addEventListener('visibilitychange', sync);
new ResizeObserver(([entry]) => {
  const {width,height} = entry.contentRect;
  const scale = min(2,devicePixelRatio);
  canvas.width = Math.round(width*scale);
  canvas.height = Math.round(height*scale);
  columns = width > 440 ? 117 : 79;
  rows = columns === 117 ? 49 : 33;
  draw();
}).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(figure);
