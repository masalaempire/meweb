function vinyl(side) {
  const lines = [];
  for (let y = -10; y <= 10; y++) {
    let line = '';
    for (let x = -19; x <= 19; x++) {
      const r = Math.hypot(x, y * 1.79);
      const theta = Math.atan2(y * 1.79, x);
      let mark = ' ';
      if (r > 17.8 && r <= 18.8) mark = y > 4 ? "'" : y < -4 ? '.' : '|';
      if (r <= 17.8 && r > 6.2) {
        const glint = Math.cos(2 * theta + (side === 'A' ? 1.6 : -1.6));
        const groove = Math.round(r * 1.45) % 3;
        mark = glint > .8 ? ' .:'[groove] : glint > .55 ? ':-='[groove] : '%#@'[groove];
      }
      if (r > 5.35 && r <= 6.2) mark = Math.abs(y) > 2 ? '-' : ':';
      if (y === -1 && Math.abs(x) < 3) mark = 'SIMON'[x + 2];
      if (!y && !x) mark = 'o';
      if (y === 1 && !x) mark = side;
      line += mark;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

const record = document.querySelector('.record');
if (record) {
  const disc = record.querySelector('.disc');
  const caption = record.querySelector('figcaption');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let side = 'A';
  let flipping = false;
  disc.textContent = vinyl(side);
  record.hidden = false;
  record.querySelector('button').onclick = async () => {
    if (flipping) return;
    flipping = true;
    const animate = !reduce.matches && disc.animate;
    const flat = { transform: 'rotateY(0)' };
    const edge = { transform: 'rotateY(90deg)' };
    if (animate) await disc.animate([flat, edge], {duration: 160, easing: 'ease-in'}).finished;
    side = side === 'A' ? 'B' : 'A';
    disc.textContent = vinyl(side);
    caption.textContent = 'side ' + side.toLowerCase();
    if (animate) await disc.animate([edge, flat], {duration: 160, easing: 'ease-out'}).finished;
    flipping = false;
  };
}

const game = document.querySelector('.catch');
if (game) {
  const button = game.querySelector('button');
  const hint = game.querySelector('[role="status"]');
  let dodges = 0;
  let caught = false;
  game.hidden = false;
  button.onpointerenter = event => {
    if (caught || event.pointerType !== 'mouse' || button.matches(':focus-visible')) return;
    button.classList.toggle('away');
    if (++dodges === 2) hint.textContent = 'try Tab';
  };
  button.onclick = () => {
    caught = !caught;
    dodges = 0;
    button.textContent = caught ? '[ again? ]' : '[ catch me ]';
    hint.textContent = caught ? 'ok you got me.' : '';
    if (!caught) button.classList.remove('away');
  };
}
