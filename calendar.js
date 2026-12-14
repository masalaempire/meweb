// Use the printed dates as the source of truth, including the pinned post.
const posts = [...document.querySelectorAll('.archive [data-date]')];
const days = [...new Set(posts.map(post => post.dataset.date))].sort();
const months = [...new Set(days.map(day => day.slice(0, 7)))];
const calendar = document.querySelector('.calendar');
const [prev, monthButton, next] = calendar.querySelectorAll('.picker button');
const reset = calendar.querySelector('.calendar-tools button');
const status = calendar.querySelector('[role="status"]');
const tbody = calendar.querySelector('tbody');
const clock = calendar.querySelector('.clock-line time');
const label = calendar.querySelector('.clock-line span');
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });

function choose(when) {
  const url = new URL(location.href);
  if (when) url.searchParams.set('when', when);
  else url.searchParams.delete('when');
  if (url.href !== location.href) history.pushState(null, '', url);
  render();
}

function render() {
  const query = new URLSearchParams(location.search).get('when');
  const filter = days.includes(query) || months.includes(query) ? query : '';
  const month = filter.slice(0, 7) || months.at(-1);
  const index = months.indexOf(month);
  const first = new Date(month + '-01');
  const title = monthName.format(first).toLowerCase();
  monthButton.textContent = title;
  monthButton.setAttribute('aria-label', 'Posts in ' + title);
  monthButton.setAttribute('aria-pressed', String(filter === month));
  monthButton.onclick = () => choose(filter === month ? '' : month);
  calendar.querySelector('table').setAttribute('aria-label', 'Posts in ' + title);
  const focused = document.activeElement;
  prev.disabled = index === 0;
  next.disabled = index === months.length - 1;
  prev.onclick = () => choose(months[index - 1]);
  next.onclick = () => choose(months[index + 1]);
  reset.disabled = !filter;
  if ([prev, next, reset].includes(focused) && focused.disabled) monthButton.focus({ preventScroll: true });

  let count = 0;
  for (const post of posts) {
    post.hidden = !post.dataset.date.startsWith(filter);
    if (!post.hidden) count++;
  }
  for (const group of document.querySelectorAll('.month')) {
    group.hidden = !group.querySelector('li:not([hidden])');
  }
  status.textContent = (filter ? count + ' of ' : '') + posts.length + (posts.length === 1 ? ' post' : ' posts');

  // A day is a calendar date, never a timestamp in the visitor's time zone.
  const current = days.filter(day => day.startsWith(filter)).at(-1);
  label.textContent = weekday.format(new Date(current)).toLowerCase() + ' ' + Number(current.slice(-2));
  const focusDate = document.activeElement?.dataset.day;
  tbody.replaceChildren();
  const offset = first.getUTCDay();
  const last = new Date(month + '-01');
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  // Leave room for a sixth week so switching months never moves the controls.
  let row;
  for (let i = 0; i < 42; i++) {
    if (i % 7 === 0) row = tbody.insertRow();
    const cell = row.insertCell();
    const day = i - offset + 1;
    if (day < 1 || day > last.getUTCDate()) continue;
    const date = month + '-' + String(day).padStart(2, '0');
    if (!days.includes(date)) {
      cell.textContent = day;
      continue;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.day = date;
    button.setAttribute('aria-label', 'Posts on ' + fullDate.format(new Date(date)));
    button.setAttribute('aria-pressed', String(date === filter));
    const value = document.createElement('u');
    value.textContent = day;
    if (date === current) button.append('[', value, ']');
    else button.append(value);
    button.onclick = () => choose(date === filter ? month : date);
    cell.append(button);
    if (date === focusDate) button.focus({ preventScroll: true });
  }
}

if (posts.length) {
  calendar.hidden = false;
  reset.onclick = () => choose('');
  window.addEventListener('popstate', render);
  render();
  clock.title = 'Your local time';
  const tick = () => { clock.textContent = new Date().toTimeString().slice(0, 8); };
  tick();
  setInterval(tick, 1000);
}
