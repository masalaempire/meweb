// Scene time is in seconds. Keep the imported artwork at its native cell resolution.
import saturn, { meta as saturnMeta } from './scenes/saturn-rise.js';
import rain, { meta as rainMeta } from './scenes/tokyo-rain.js';
import ocean, { meta as oceanMeta } from './scenes/ocean-sunset.js';
import reef, { meta as reefMeta } from './scenes/deep-reef.js';
import vinyl, { meta as vinylMeta } from './scenes/vinyl.js';

const $ = selector => document.querySelector(selector);
const lab = $('.lab'), menu = $('#scene'), screen = $('#screen');
const ctx = screen.getContext('2d'), dial = $('#dial input'), status = $('#scene-status');
const freeze = $('#freeze'), expand = $('#expand-scene'), camera = $('#camera-toggle');
const file = $('#local-image'), save = $('#save-ascii');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const studies = {
  saturn: [saturn, saturnMeta, 'orbit speed', 40],
  rain: [rain, rainMeta, 'rainfall', 80],
  ocean: [ocean, oceanMeta, 'sunset', 65],
  reef: [reef, reefMeta, 'current', 40],
  vinyl: [vinyl, vinylMeta, 'turn speed', 40],
  camera: [null, { note: 'Your live camera rendered in text', fps: 15 }, 'contrast', 45],
  image: [null, { note: 'Your local image rendered in text' }, 'contrast', 45]
};
const names = Object.keys(studies);
const ink = '#0b0b0d', paper = '#f7f7f8';
let scene, render, meta, time = 0, frame, last = 0, palette;
let paused = motion.matches, visible = false, text = '';
const colors = new Uint8Array(200*100);
screen.width = 1600;
screen.height = 800;

// The four dot glyphs have nearly circular silhouettes. Cache each palette's
// glyphs in a sprite sheet instead of shaping 20,000 characters every frame.
function glyphs(colors) {
  const atlas = document.createElement('canvas');
  atlas.width = 32;
  atlas.height = 8*colors.length;
  const brush = atlas.getContext('2d');
  colors.forEach((color, row) => {
    brush.fillStyle = color;
    [1.15, 2.35, 3.6].forEach((radius, col) => {
      brush.beginPath();
      brush.arc(col*8+4,row*8+4,radius,0,2*Math.PI);
      brush.fill();
    });
  });
  return atlas;
}
function draw() {
  const amount = Number(dial.value)/100;
  ctx.fillStyle = meta.ground || paper;
  ctx.fillRect(0,0,screen.width,screen.height);
  if (!render) return drawMedia(amount);
  const output = render(time, { color: colors, paper: true, sunset: amount, rainfall: amount });
  if (palette) {
    for (let y=0; y<meta.rows; y++) {
      for (let x=0; x<meta.cols; x++) {
        const i = y*meta.cols+x;
        const col = '·•●'.indexOf(output[i+y]);
        if (col>=0) ctx.drawImage(palette,col*8,colors[i]*8,8,8,x*8,y*8,8,8);
      }
    }
  } else {
    drawText(output.split('\n'), meta.cols);
  }
}
function drawText(lines, cols) {
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cell = Math.min(screen.width/cols, screen.height/(lines.length*1.85));
  ctx.font = (cell*1.65)+'px Menlo, Consolas, monospace';
  lines.forEach((line, i) => ctx.fillText(line,800,400+(i-(lines.length-1)/2)*cell*1.85));
}

function sync() {
  cancelAnimationFrame(frame);
  last = 0;
  freeze.hidden = scene==='image' || (scene==='camera' && !video.srcObject);
  freeze.textContent = paused ? '[ play ]' : '[ pause ]';
  if (!paused && visible && !document.hidden && !freeze.hidden) frame = requestAnimationFrame(tick);
}
function tick(now) {
  if (now-last >= 1000/meta.fps) {
    const speed = ['saturn','vinyl','reef'].includes(scene) ? Number(dial.value)/40 : 1;
    if (last) time += Math.min(150, now-last)*speed/1000;
    last = now;
    draw();
  }
  frame = requestAnimationFrame(tick);
}

const sample = document.createElement('canvas');
const sampler = sample.getContext('2d', { willReadFrequently: true });
const video = document.createElement('video');
video.muted = true;
video.playsInline = true;
let image, request = 0;
function drawMedia(contrast) {
  const live = scene==='camera';
  const source = live ? video : image;
  const w = live ? video.videoWidth : image?.width;
  const h = live ? video.videoHeight : image?.height;
  if (!h || !w || (live && (!video.srcObject || video.readyState<2))) {
    drawText([live ? '[ camera off ]' : '[ drop an image here ]'],66);
    return;
  }
  const cols = sample.width = Math.max(1,Math.round(Math.min(156, 80*w/h)));
  const rows = sample.height = Math.max(1,Math.round(Math.min(43, 84*h/w)));
  sampler.fillStyle = paper;
  sampler.fillRect(0,0,cols,rows);
  sampler.drawImage(source,0,0,cols,rows);
  const pixels = sampler.getImageData(0,0,cols,rows).data;
  const lines = [], ramp = '@%#*+=-:. ';
  for (let j=0; j<rows; j++) {
    let line = '';
    for (let i=0; i<cols; i++) {
      const k = (j*cols+(live ? cols-1-i : i))*4;
      const light = (.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2])/255;
      const tone = (light-.5)*(.5+contrast*1.75)+.5;
      line += ramp[Math.min(9,Math.max(0,Math.round(9*tone)))];
    }
    lines.push(line);
  }
  text = lines.join('\n');
  drawText(lines,cols);
  save.disabled = false;
}
function stopMedia() {
  request++;
  video.srcObject?.getTracks().forEach(track => track.stop());
  video.srcObject = null;
  image?.close();
  image = null;
  file.value = '';
  camera.disabled = false;
  camera.textContent = '[ start camera ]';
  text = '';
  save.disabled = true;
}
function cameraOff(message) {
  stopMedia();
  status.textContent = message;
  sync();
  draw();
}
camera.onclick = async () => {
  if (video.srcObject) return cameraOff('Camera off.');
  const id = ++request;
  camera.disabled = true;
  status.textContent = 'Waiting for permission…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:true, audio:false});
    if (id!==request) return stream.getTracks().forEach(track=>track.stop());
    video.srcObject = stream;
    stream.getVideoTracks()[0].onended = () => {
      if (id===request) cameraOff('Camera off.');
    };
    await video.play();
    if (id!==request) return;
    camera.disabled = false;
    camera.textContent = '[ stop camera ]';
    status.textContent = 'Live · processed on this device.';
    paused = false;
    sync();
    draw();
  } catch {
    if (id===request) cameraOff('Camera unavailable. Check browser permissions.');
  }
};
async function readImage(blob) {
  if (!blob || scene!=='image') return;
  const id = ++request;
  try {
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(blob.type)) throw Error();
    const decoded = await createImageBitmap(blob);
    if (id!==request) return decoded.close();
    image?.close();
    image = decoded;
    draw();
    status.textContent = 'Processed on this device.';
  } catch {
    if (id===request) status.textContent = 'Try a PNG, JPEG, GIF, WebP or AVIF image.';
  }
}
$('#choose-image').onclick = () => file.click();
file.onchange = () => readImage(file.files[0]);
screen.ondragover = e => e.preventDefault();
screen.ondrop = e => {
  e.preventDefault();
  readImage(e.dataTransfer.files[0]);
};
save.onclick = () => {
  if (!text) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
  a.download = scene+'.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};

function show(name) {
  if (!names.includes(name)) name = 'saturn';
  stopMedia();
  scene = menu.value = name;
  const [factory, info, control, initial] = studies[name];
  meta = info;
  render = factory?.();
  palette = meta.palette && glyphs(meta.palette);
  dial.value = initial;
  $('#dial span').textContent = control;
  screen.setAttribute('aria-label',meta.note);
  $('.lab-media').hidden = !!factory;
  $('#source-credit').hidden = !factory;
  camera.hidden = name!=='camera';
  $('#choose-image').hidden = name!=='image';
  status.textContent = !factory ? 'Processed locally. Nothing is uploaded.' : '';
  time = 0;
  draw();
  sync();
}
function select(name) {
  history.replaceState(null,'','#'+name);
  show(name);
}
function step(n) { select(names[(names.indexOf(scene)+n+names.length)%names.length]); }
menu.onchange = () => select(menu.value);
$('#back-scene').onclick = () => step(-1);
$('#next-scene').onclick = () => step(1);
$('#random-scene').onclick = () => {
  const choices = names.filter(name=>studies[name][0] && scene!==name);
  select(choices[Math.floor(Math.random()*choices.length)]);
};
freeze.onclick = () => { paused = !paused; sync(); };
dial.oninput = draw;

function updateFullscreen() {
  expand.textContent = document.fullscreenElement || lab.classList.contains('expanded') ? '[ exit ]' : '[ fullscreen ]';
}
expand.onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (!lab.classList.contains('expanded') && lab.requestFullscreen) {
    try { await lab.requestFullscreen(); return; } catch {}
  }
  lab.classList.toggle('expanded');
  updateFullscreen();
};
document.addEventListener('fullscreenchange', updateFullscreen);
lab.addEventListener('keydown', e => {
  if (e.key==='Escape') {
    lab.classList.remove('expanded');
    updateFullscreen();
  }
  if (e.target.matches('input, select') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    e.preventDefault();
    step(e.key==='ArrowLeft' ? -1 : 1);
  }
});
motion.addEventListener('change', () => { paused = motion.matches; sync(); });
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
window.addEventListener('pagehide',stopMedia);
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && scene==='camera') cameraOff('Camera off.');
  else sync();
});
lab.hidden = false;
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(screen);
show(location.hash.slice(1));
