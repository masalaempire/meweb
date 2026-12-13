// Each scene owns its state and draws into the same 40 x 15 character grid.
const W = 40, H = 15;
const { sin, cos, PI, floor, round, random } = Math;
const pick = list => list[floor(random() * list.length)];

export function makeScene(name) {
  const grid = Array.from({ length: H }, () => Array(W));
  function put(x, y, text) {
    const row = grid[round(y)];
    if (!row) return;
    for (const ch of text) {
      if (round(x) >= 0 && round(x) < W) row[round(x)] = ch;
      x++;
    }
  }
  const draw = new Map([
    ['donut', donut], ['pipes', pipes], ['bonsai', bonsai],
    ['quantum', quantum], ['sl', train], ['coffee', coffee]
  ]).get(name)(put);
  return t => {
    for (const row of grid) row.fill(' ');
    draw(t);
    return grid.map(row => row.join('')).join('\n');
  };
}

function donut(put) {
  const shades = '.,-~:;=!*#$@';
  const depth = new Float32Array(W * H);
  return t => {
    depth.fill(0);
    const a = .7 + t * .65, b = t * .45;
    // Rotate the tube surface and its normals together under a fixed light.
    for (let u = 0; u < 2 * PI; u += .04) {
      for (let v = 0; v < 2 * PI; v += .09) {
        const r = 2 + cos(v), x = r*cos(u), y = r*sin(u), z = sin(v);
        const tilt = y*cos(a) - z*sin(a);
        const inv = 1 / (8 - y*sin(a) - z*cos(a));
        const col = round(19.5 + 37*inv*(x*cos(b) - tilt*sin(b)));
        const row = round(7 + 17*inv*(x*sin(b) + tilt*cos(b)));
        const i = row*W + col;
        if (inv <= depth[i]) continue;
        depth[i] = inv;
        const nx = cos(v)*cos(u), ny = cos(v)*sin(u);
        const light = ny*sin(a) + z*cos(a) - nx*(cos(b)+sin(b))
          + (ny*cos(a)-z*sin(a))*(sin(b)-cos(b));
        put(col, row, shades[round(5.5 + 3.1*light)]);
      }
    }
  };
}

function pipes(put) {
  const directions = [[1,0],[0,1],[-1,0],[0,-1]];
  const heads = [0,1,2].map(d => ({x: 10+d*10, y: 7, d}));
  const trail = [];
  return () => {
    for (const p of heads) {
      const corner = random() < .23;
      if (corner) p.d = (p.d + pick([1,3])) % 4;
      trail.push([p.x,p.y,corner ? '+' : p.d%2 ? '|' : '-']);
      p.x = (p.x + directions[p.d][0] + W) % W;
      p.y = (p.y + directions[p.d][1] + H) % H;
    }
    if (trail.length > 210) trail.splice(0,3);
    for (const cell of trail) put(...cell);
    for (const p of heads) put(p.x,p.y,'o');
  };
}

function bonsai(put) {
  const growth = [];
  function branch(x,y,dx,length,level) {
    for (let n=0; n<length; n++) {
      if (level < 3 && level > 0) growth.push([x+dx,y,'-']);
      x += dx * (level < 3 && level > 0 ? 2 : 1);
      growth.push([x,y--,dx < 0 ? '\\' : dx > 0 ? '/' : '|']);
      if (random()<.15) dx = pick([-1,0,1]);
    }
    if (level) {
      branch(x,y,-1,level,level-1);
      branch(x,y,1,level,level-1);
    } else {
      for (let i=-2; i<=2; i++) growth.push([x+i,y+pick([0,1]),pick('o*@:.')]);
    }
  }
  branch(20,11,pick([0,-1,1]),5,3);
  // Grow from the roots up, letting each pair of branches unfold together.
  growth.sort((a,b) => b[1]-a[1]);
  return t => {
    put(13,12,'_______________');
    put(13,13,'\\_____________/');
    put(16,14,'--       --');
    for (const cell of growth.slice(0,1+floor(t*9))) put(...cell);
  };
}

function quantum(put) {
  const stars = Array.from({length: 95}, () => [random()*2*PI,random()]);
  return t => {
    const speed = Math.min(1,t/3);
    for (const [angle,phase] of stars) {
      const radius = ((phase + t*(.1+.45*speed)) % 1)**2 * 1.5;
      const x = cos(angle)*22, y = sin(angle)*9;
      const symbol = Math.abs(y)<2 ? '-' : Math.abs(x)<4 ? '|' : x*y>0 ? '\\' : '/';
      for (let i=0; i<=speed*radius*9; i++) {
        const r = radius*(1-i*.042);
        if (r>.14) put(19.5+x*r,7+y*r,i || speed<.4 ? '.' : symbol);
      }
    }
    put(18,7,'+  +');
    put(10,14,'[ QD '+String(floor(speed*100)).padStart(3,'0')+'% / STANTON ]');
  };
}

function train(put) {
  return t => {
    const x = 40 - floor((t*12+18)%82);
    for (let i=0; i<5; i++) put(x+5+i*2+sin(t*3+i),6-i,pick(['.','o','O']));
    put(x,7,'    _||_     ______');
    put(x,8,'   |    |____| [] |    ___________');
    put(x,9,'  /===============|   | SIMON  LM |');
    put(x,10,' /________________|===|___________|');
    const wheel = '('+'|/-\\'[floor(t*8)%4]+')';
    put(x,11,'   '+wheel.repeat(4)+'         '+wheel+'   '+wheel);
    put(0,12,'='.repeat(W));
  };
}

function coffee(put) {
  return t => {
    for (let i=0; i<3; i++) for (let j=0; j<5; j++) {
      const y = (j+5-t*3%5)%5;
      put(15+3*i+sin(y+t*3+i),2+y,y<1 ? '.' : cos(y+t*3+i)>0 ? '(' : ')');
    }
    put(12,8,' .-----------.');
    put(12,9,' |~~~~~~~~~~~|--.');
    put(12,10,' |  SIMONLM  |  |');
    put(12,11,"  \\_________/'--'");
    put(10,12," '---------------'");
  };
}
