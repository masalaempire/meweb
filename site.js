// The prompt is a small, local command palette. Input never leaves the page.
const launcher = document.querySelector('.prompt-key');
const base = document.querySelector('.name').href;
launcher.hidden = false;
launcher.addEventListener('click', () => {
  const dialog = document.createElement('dialog');
  dialog.className = 'terminal';
  dialog.setAttribute('aria-label', 'SimonLM terminal');
  dialog.innerHTML = `
    <header>SIMONLM / TERMINAL <button type="button" aria-label="Close terminal">[ esc ]</button></header>
    <pre role="log" aria-live="polite"></pre>
    <form><label>~ $ <input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command" maxlength="128"></label></form>`;
  document.body.append(dialog);
  const log = dialog.querySelector('pre');
  const input = dialog.querySelector('input');
  const history = [];
  let position = 0;
  const say = text => {
    log.textContent = (log.textContent + text + '\n').slice(-8000);
    log.scrollTop = log.scrollHeight;
  };
  const pages = new Map([
    ['home', 'index.html'], ['projects', 'projects.html'], ['about', 'about.html'],
    ['contact', 'contact.html'], ['playground', 'playground.html']
  ]);
  const scenes = ['saturn', 'rain', 'ocean', 'reef', 'vinyl', 'image', 'camera'];
  const help = 'ls                list pages\nopen about        visit a page\nplay saturn       open a scene\nscenes            list scenes\nwhoami  date  echo  clear  exit';
  say('Hello, I’m Simon. Type help to get started.');
  function run(line) {
    const [cmd, arg] = line.toLowerCase().split(/\s+/);
    if (pages.has(cmd)) {
      dialog.close();
      return location.assign(new URL(pages.get(cmd), base));
    }
    switch (cmd) {
      case 'help': return say(help);
      case 'ls': return say([...pages.keys()].join('  '));
      case 'open': return pages.has(arg) ? run(arg) : say('Try ls for the list of pages.');
      case 'whoami': return say('SimonLM / Simon Qian\nApps, websites & games.');
      case 'date': return say(new Date().toLocaleString());
      case 'echo': return say(line.slice(5));
      case 'clear': log.textContent = ''; return;
      case 'exit': return dialog.close();
      case 'scenes': return say(scenes.join('  '));
      case 'play':
        if (!arg) return run('playground');
        if (!scenes.includes(arg)) return say('Try scenes to list the available pieces.');
        dialog.close();
        return location.assign(new URL('playground.html#' + arg, base));
      case 'robot': return say('  [o.o]  /\n  /|_|--\n   / >');
      default: say('Unknown command. Try help.');
    }
  }
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const line = input.value.trim();
    input.value = '';
    if (!line) return;
    history.push(line);
    position = history.length;
    say('~ $ ' + line);
    run(line);
  };
  input.onkeydown = event => {
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    position = Math.max(0, Math.min(history.length, position + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[position] || '';
  };
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclose = () => { dialog.remove(); launcher.focus({preventScroll:true}); };
  dialog.showModal();
  input.focus();
});
