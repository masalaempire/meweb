// Only predefined actions and in-memory files. Never interpret input as code or HTML.
import { makeScene } from './terminal-art.js';

import { setupWindow } from './terminal-window.js';

const launcher = document.querySelector('.prompt-key');
const base = document.querySelector('.name').href;
const pages = new Map([
  ['home', 'index.html'], ['projects', 'projects.html'], ['about', 'about.html'],
  ['contact', 'contact.html'], ['playground', 'playground.html']
]);
const scenes = ['saturn','rain','ocean','reef','vinyl','image','camera'];
const commands = [
  'help','ls','pwd','cd','cat','tree','open','play','scenes','man','neofetch',
  'fullscreen','whoami','date','echo','clear','exit','credits', ...pages.keys()
];
const art = new Map([
  ['donut','spinning torus'], ['pipes','endless plumbing'], ['bonsai','grow a little tree'],
  ['quantum','jump to Stanton'], ['sl','steam train'], ['coffee','freshly brewed']
]);
const secrets = new Map([...art, ['sudo','try your luck'], ['robot','meet the resident robot'],
  ['pierre','a thank you to Pierre Computer Company']]);
const help = [
  'ls  pwd  cd <dir>  cat <file>  tree',
  'open <page>    visit a page',
  'play [scene]   open the playground',
  'scenes         list scenes',
  'neofetch       session info',
  'fullscreen     toggle window size',
  'man simon      read the manual',
  'whoami  date  echo  credits  clear  exit',
  'Tab completes / Ctrl+C interrupts'
].join('\n');
const identity = 'SimonLM / Simon Qian\nApps, websites & games.';
const tribute = 'Thanks to Pierre Computer Company for the design inspiration.\nhttps://pierre.computer/';
const credits = 'Design & code   Simon Qian\nInspiration     pierre.computer\n                code.storage\nASCII studies   ascii.rest/typescript/';
const manual = [
  'SIMON(1)                 User Commands',
  '', 'NAME', '  Simon Qian (SimonLM)',
  '', 'SYNOPSIS', '  simon [code | design | games]',
  '', 'DESCRIPTION', '  I make apps, websites, and games.',
  '  I like spare industrial design.',
  '  Favorite game: Star Citizen.',
  '', 'SEE ALSO', '  open about, open projects, contact'
].join('\n');

function filesystem() {
  // Directories are Maps. Leaf nodes contain only text and an optional known page.
  const root = new Map([
    ['commands.txt', {text: [
      'COMMAND INDEX', help, '', 'Pages', [...pages.keys()].join('  '),
      '', 'All commands', [...commands,...secrets.keys()].sort().join('  '),
      '', 'Aliases: pieere = pierre, credeits = credits'
    ].join('\n')}],
    ['SUPER SECERT DO NOT OPEN', {text: 'You opened it.\n\n' +
      [...secrets].map(([name,desc]) => name.padEnd(9)+desc).join('\n') + '\n\nCtrl+C returns to the prompt.'}],
    ['about.txt', {text: manual}], ['credits.txt', {text: credits}],
    ['pages', new Map([...pages].map(([name,url]) => [name,{text: url,url}]))],
    ['scenes', new Map(scenes.map(name => [name,{text: 'play '+name,url: 'playground.html#'+name}]))]
  ]);
  let cwd = [];
  function find(path) {
    const parts = /^[~/]/.test(path) ? [] : [...cwd];
    let node = root;
    for (const part of path.split('/')) {
      if (!(node instanceof Map)) return;
      if (!part || part === '.' || part === '~') continue;
      if (part === '..') {
        parts.pop();
        node = parts.reduce((dir,key) => dir.get(key),root);
      } else {
        const key = [...node.keys()].find(k => k.toLowerCase() === part.toLowerCase());
        if (!key) return;
        parts.push(key);
        node = node.get(key);
      }
    }
    return {parts,node};
  }
  function tree(dir,prefix='') {
    return [...dir].map(([key,value],i) => {
      const last = i === dir.size-1;
      const line = prefix + (last ? '`-- ' : '|-- ') + key;
      return value instanceof Map ? line + '/\n' + tree(value,prefix+(last?'    ':'|   ')) : line;
    }).join('\n');
  }
  return {
    find,
    pwd: () => '/' + cwd.join('/'),
    read(cmd,path) {
      const result = find(path || (cmd==='cd' ? '/' : '.'));
      if (!result) return 'No such file or directory.';
      const {parts,node} = result;
      if (cmd==='cat') return node.text ?? 'Choose a file. Try ls.';
      if (!(node instanceof Map)) return 'Not a directory.';
      if (cmd==='cd') { cwd = parts; return; }
      if (cmd==='tree') return '/'+parts.join('/')+'\n'+tree(node);
      return [...node].map(([key,value]) => key+(value instanceof Map ? '/' : '')).join('\n');
    }
  };
}

function neofetch() {
  const seconds = Math.floor(performance.now()/1000);
  const browser = navigator.userAgent.match(/(Edg|Firefox|Chrome|Version)\//)?.[1];
  return [
    '   _____    simon@simonlm.one',
    '  / ___/    -----------------',
    '  \\__ \\     OS       SimonOS',
    ' ___/ /     Shell    simsh',
    '/____/      Browser  '+(browser==='Version'?'Safari':browser || 'Web'),
    '            Viewport '+innerWidth+' x '+innerHeight,
    '            Uptime   '+Math.floor(seconds/60)+'m '+seconds%60+'s',
    '            ░░▒▒▓▓██'
  ].join('\n');
}

launcher.hidden = false;
launcher.addEventListener('click', () => {
  const dialog = document.createElement('dialog');
  dialog.className = 'terminal';
  dialog.setAttribute('aria-label', 'SimonLM terminal');
  dialog.innerHTML = `
    <header><span>SIMONLM / TERMINAL</span>
      <button type="button" class="term-toggle" aria-label="Maximize terminal">[ + ]</button>
      <button type="button" class="term-close" aria-label="Close terminal">[ esc ]</button>
    </header>
    <pre role="log" aria-live="polite"></pre>
    <div class="term-stage" hidden><pre class="term-art" role="img"></pre></div>
    <button type="button" class="term-grip" aria-label="Resize terminal with arrow keys" title="Drag or use arrow keys to resize">◢</button>
    <button class="term-stop" hidden>[ Ctrl+C / stop ]</button>
    <form><label><span>~ $</span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command" maxlength="128"></label></form>`;
  document.body.append(dialog);
  const log = dialog.querySelector('pre');
  const stage = dialog.querySelector('.term-stage');
  const screen = dialog.querySelector('.term-art');
  const stop = dialog.querySelector('.term-stop');
  const form = dialog.querySelector('form');
  const prompt = form.querySelector('span');
  const input = form.querySelector('input');
  const fs = filesystem();
  const history = [];
  let position = 0, timer;
  const say = text => {
    log.textContent = (log.textContent + text + '\n').slice(-8000);
    log.scrollTop = log.scrollHeight;
  };
  function interrupt() {
    clearInterval(timer);
    say(stage.hidden ? prompt.textContent+' '+input.value+'^C' : '^C');
    stage.hidden = stop.hidden = true;
    log.hidden = form.hidden = false;
    log.scrollTop = log.scrollHeight;
    input.value = '';
    position = history.length;
    input.focus();
  }
  function animate(name) {
    const render = makeScene(name);
    const start = performance.now();
    screen.setAttribute('aria-label',art.get(name));
    stage.hidden = stop.hidden = false;
    log.hidden = form.hidden = true;
    stop.focus();
    const draw = () => {
      if (document.hidden) return;
      const t = (performance.now()-start)/1000;
      screen.textContent = render(t);
      if (name==='bonsai' && t>10) clearInterval(timer);
    };
    draw();
    timer = setInterval(draw,80);
  }
  function visit(url) {
    dialog.close();
    location.assign(new URL(url,base));
  }
  function run(line) {
    const cmd = line.split(/\s/)[0].toLowerCase();
    const raw = line.slice(cmd.length).trim();
    const arg = raw.replace(/^(['"])(.*)\1$/, '$2').replace(/\\ /g,' ').toLowerCase();
    if (pages.has(cmd)) return visit(pages.get(cmd));
    if (art.has(cmd)) return animate(cmd);
    switch (cmd) {
      case 'fullscreen': return maximize();
      case 'help': return say(help);
      case 'pwd': return say(fs.pwd());
      case 'ls': case 'tree': case 'cat': case 'cd': {
        const result = fs.read(cmd,arg);
        if (result !== undefined) say(result);
        prompt.textContent = (fs.pwd()==='/' ? '~' : '~'+fs.pwd())+' $';
        return;
      }
      case 'open': {
        if (pages.has(arg)) return visit(pages.get(arg));
        const file = fs.find(arg)?.node;
        if (file?.url) return visit(file.url);
        return say(file?.text ?? 'Try open about or ls pages.');
      }
      case 'whoami': return say(identity);
      case 'date': return say(new Date().toLocaleString());
      case 'echo': return say(raw);
      case 'clear': log.textContent = ''; return;
      case 'exit': return dialog.close();
      case 'scenes': return say(scenes.join('  '));
      case 'play':
        if (!arg) return visit(pages.get('playground'));
        if (!scenes.includes(arg)) return say('Try scenes to list the available pieces.');
        return visit('playground.html#'+arg);
      case 'neofetch': return say(neofetch());
      case 'man': return say(arg==='simon' ? manual : 'Try man simon.');
      case 'sudo': return say('You Wish.');
      case 'pieere': case 'pierre': return say(tribute);
      case 'credeits': case 'credits': return say(credits);
      case 'robot': return say('  [o.o]  /\n  /|_|--\n   / >');
      default: say('Unknown command. Try help.');
    }
  }
  say('Hello, I’m Simon. Type help to get started.');
  form.onsubmit = event => {
    event.preventDefault();
    const line = input.value.trim();
    input.value = '';
    if (!line) return;
    history.push(line);
    position = history.length;
    say(prompt.textContent+' '+line);
    run(line);
  };
  function complete() {
    const line = input.value.trimStart();
    const match = line.match(/^(\S+)\s+(.*)$/);
    let prefix = '', fragment = line, choices = commands;
    if (match) {
      const cmd = match[1].toLowerCase();
      prefix = cmd+' ';
      fragment = match[2];
      if (cmd==='play') choices = scenes;
      else if (cmd==='man') choices = ['simon'];
      else if (['ls','tree','cd','cat','open'].includes(cmd)) {
        const path = fragment.slice(0,fragment.lastIndexOf('/')+1);
        const dir = fs.find(path)?.node;
        if (!(dir instanceof Map)) return;
        choices = [...dir].filter(([,v]) => cmd!=='cd' || v instanceof Map)
          .map(([k,v]) => path+k+(v instanceof Map ? '/' : ''));
        if (cmd==='open' && !path) choices = [...new Set([...pages.keys(),...choices])];
      } else return;
    }
    const matches = choices.filter(k => k.toLowerCase().startsWith(fragment.toLowerCase()));
    if (!matches.length) return;
    let common = matches[0];
    while (!matches.every(k => k.startsWith(common))) common = common.slice(0,-1);
    if (matches.length>1) say(matches.join('  '));
    const space = matches.length===1 && !match && ['man','play','cat','cd','open'].includes(common);
    input.value = prefix+common+(space ? ' ' : '');
  }
  dialog.onkeydown = event => {
    const c = event.code==='KeyC' || event.key.toLowerCase()==='c' || event.key==='\x03';
    if (c && (event.ctrlKey || (event.metaKey && !stage.hidden))) {
      event.preventDefault();
      interrupt();
    }
  };
  // Some webviews deliver a copy action instead of the shortcut keydown.
  dialog.oncopy = event => {
    if (!stage.hidden && !window.getSelection()?.toString()) {
      event.preventDefault();
      interrupt();
    }
  };
  input.onkeydown = event => {
    if (event.key==='Tab' && !event.shiftKey && input.value.trim()) {
      event.preventDefault();
      return complete();
    }
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    position = Math.max(0, Math.min(history.length, position + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[position] || '';
  };
  stop.onclick = interrupt;
  dialog.querySelector('.term-close').onclick = () => dialog.close();
  dialog.onclose = () => { clearInterval(timer); dialog.remove(); launcher.focus({preventScroll:true}); };
  dialog.showModal();
  const maximize = setupWindow(dialog);
  input.focus();
});
