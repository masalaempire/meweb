// Inlined at the start of the homepage. Nothing is hidden until showModal succeeds.
(() => {
  const dialog = document.createElement('dialog');
  if (!dialog.showModal || !['/', '/index.html', '/index'].includes(location.pathname)) return;
  try {
    // Count the visit immediately, even if the visitor reloads mid-question.
    const key = 'simonlm-entrance';
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, 'seen');
  } catch { return; }
  if (location.hash || document.referrer.startsWith(location.origin + '/') ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  // Each answer is [button, reply, optional cat expression]. Use \n for a second beat.
  const variations = [
    {
      id: 'vibe',
      prompt: 'Before entering, are you cool?',
      answers: [['Yes', 'Excellent.'], ['No', 'We appreciate your honesty.']]
    },
    {
      id: 'cat',
      prompt: 'Would you pet him?',
      answers: [['Yes', 'Human verified.', 'happy'], ['No', 'The cat looks disappointed.', 'sad']]
    },
    {
      id: 'security',
      prompt: 'Are you a suspicious individual?',
      answers: [['Yes', "At least you're honest."], ['No', "That's exactly what a suspicious individual would say."]]
    },
    {
      id: 'math',
      prompt: 'What is 2 + 2?',
      answers: [['4', 'Correct.'], ['Fish', 'Close enough.']]
    },
    {
      id: 'denied',
      prompt: 'ACCESS DENIED.',
      answers: [['Please?', 'Okay.']]
    },
    {
      id: 'forbidden',
      prompt: 'Under no circumstances should you press this button.',
      answers: [['Enter website', 'Oh.\nOf course you did.']]
    },
    {
      id: 'maintenance',
      prompt: 'This website is temporarily closed.',
      answers: [
        ['Okay', 'Thank you for your understanding.\nAnyway, come in.'],
        ['Open anyway', 'Apparently, that was optional.']
      ]
    }
  ];
  const {id, prompt, answers} = variations[Math.floor(Math.random() * variations.length)];
  dialog.className = 'entrance';
  dialog.dataset.screen = id;
  dialog.setAttribute('aria-label', 'SimonLM');
  dialog.innerHTML = `
    <div class="entrance-stage" data-nosnippet>
      <p id="entrance-question" tabindex="-1" autofocus></p>
      <div class="entrance-actions"></div>
      <p class="entrance-reply" role="status" aria-atomic="true" tabindex="-1"></p>
    </div>
    <button type="button" class="entrance-skip" aria-keyshortcuts="Escape">Skip</button>`;
  const question = dialog.querySelector('#entrance-question');
  const actions = dialog.querySelector('.entrance-actions');
  const status = dialog.querySelector('[role=status]');
  question.textContent = prompt;
  if (id === 'cat') {
    question.insertAdjacentHTML('beforebegin', kitten());
    dialog.setAttribute('aria-describedby', 'entrance-cat');
  }
  for (const [label, reply, face] of answers) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => answer(reply, face);
    actions.append(button);
  }

  let timer;
  function dismiss() {
    clearTimeout(timer);
    window.removeEventListener('pagehide', dismiss);
    window.removeEventListener('hashchange', dismiss);
    dialog.close();
    dialog.remove();
  }
  function enter() {
    dismiss();
    document.getElementById('main')?.focus({preventScroll: true});
  }
  function answer(reply, face) {
    if (dialog.dataset.answered) return;
    clearTimeout(timer);
    dialog.dataset.answered = face || 'done';
    status.focus({preventScroll: true});
    const [line, second] = reply.split('\n');
    // Announce the entire reply once, even when the second line appears later.
    if (second) {
      const beat = document.createElement('span');
      beat.textContent = ' ' + second;
      status.replaceChildren(line, beat);
    } else status.textContent = line;
    timer = setTimeout(enter, Math.max(1250, (second ? 1050 : 650) + reply.length * 43));
  }
  dialog.querySelector('.entrance-skip').onclick = enter;
  dialog.oncancel = event => { event.preventDefault(); enter(); };
  document.body.append(dialog);
  dialog.showModal();

  // Quietly let an idle visitor through. Never rush someone using the controls.
  const stopIdle = () => { if (!dialog.dataset.answered) clearTimeout(timer); };
  dialog.addEventListener('keydown', stopIdle);
  dialog.addEventListener('pointerdown', stopIdle);
  actions.addEventListener('pointerenter', stopIdle);
  timer = setTimeout(dismiss, 6500);
  window.addEventListener('pagehide', dismiss);
  window.addEventListener('hashchange', dismiss);

  function kitten() {
    return `<svg id="entrance-cat" viewBox="0 0 48 36" role="img" aria-label="A little striped kitten with both paws tucked under his chin" shape-rendering="crispEdges" fill="currentColor">
      <path d="M7 2h4v2h3v2h3v2h14V6h3V4h3V2h4v12h2v3h2v9h-2v3h-3v2h-5v1H13v-1H8v-2H5v-3H3v-9h2v-3h2Z"/>
      <path fill="var(--paper)" d="M9 5h2v2h3v2h3v1h14V9h3V7h3V5h2v10h2v3h2v7h-2v3h-4v1H11v-1H7v-3H5v-7h2v-3h2Z"/>
      <path d="M11 10h2v2h2v1h-4Zm26 0h-2v2h-2v1h4ZM18 9h3v4h-3Zm5 0h2v6h-2Zm4 0h3v4h-3Z"/>
      <path d="M0 20h7v1H0Zm2 5h6v1H2Zm39-5h7v1h-7Zm-1 5h6v1h-6Z"/>
      <g class="cat-waiting">
        <path d="M12 17h5v6h-5Zm19 0h5v6h-5Z"/>
        <path fill="var(--paper)" d="M13 18h2v2h-2Zm19 0h2v2h-2Z"/>
      </g>
      <path class="cat-happy" d="M11 21v-2h2v-2h3v2h2v2h-2v-1h-3v1Zm19 0v-2h2v-2h3v2h2v2h-2v-1h-3v1Z"/>
      <path class="cat-mouth" d="M22 21h4v2h-1v1h3v-1h1v2h-4v-1h-2v1h-4v-2h1v1h3v-1h-1Z"/>
      <path class="cat-sad" d="M11 18h3v-2h3v2h-2v2h-4Zm26 0h-3v-2h-3v2h2v2h4ZM12 21h5v2h-5Zm19 0h5v2h-5Zm-9 1h4v2h-4Zm-2 5v-2h8v2h-2v-1h-4v1Z"/>
      <path d="M9 29h2v-2h8v2h2v5H9Zm18 0h2v-2h8v2h2v5H27Z"/>
      <path fill="var(--paper)" d="M11 30h2v-1h4v1h2v2h-8Zm18 0h2v-1h4v1h2v2h-8Z"/>
    </svg>`;
  }
})();
