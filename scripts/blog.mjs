import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const time = date => `<time datetime="${date}">${longDate.format(new Date(date))}</time>`;

// A deliberately small Markdown subset. All prose is escaped, including inside links.
function inline(text) {
  return escape(text).replace(/`([^`]+)`|\[([^\]]+)\]\(([^()\s]+)\)/g, (match, code, label, href) => {
    if (code) return `<code>${code}</code>`;
    if (!/^(https:\/\/|[\w./-]+(?:#[\w-]+)?$)/.test(href)) throw Error('Unsupported blog link: '+href);
    return `<a href="${href}">${label}</a>`;
  });
}

function block(text) {
  if (text.startsWith('## ')) return `<h2>${inline(text.slice(3))}</h2>`;
  if (text.startsWith('```')) {
    const lines = text.split('\n');
    const label = lines.shift().slice(3).trim();
    if (!label || lines.pop() !== '```') throw Error('Diagram needs a description and closing fence');
    return `<pre role="img" aria-label="${escape(label)}">${escape(lines.join('\n'))}</pre>`;
  }
  if (text === '::record::') return `<figure class="record" hidden>
  <button type="button" aria-label="Flip the record">
    <span class="disc" aria-hidden="true"></span>
    <span>[ flip the record ]</span>
  </button>
  <figcaption aria-live="polite">side a</figcaption>
</figure>`;
  if (text === '::catch::') return `<div class="catch" hidden>
  <div class="track"><button type="button">[ catch me ]</button></div>
  <span role="status"></span>
</div><noscript><p>(You’ll need JavaScript for the button to run away.)</p></noscript>`;
  return `<p>${inline(text.replaceAll('\n',' '))}</p>`;
}

export async function readPosts(directory) {
  const posts = [];
  const seen = new Set(['index']);
  for (const name of await readdir(directory)) {
    if (!name.endsWith('.md')) continue;
    const [,date,slug] = name.match(/^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/) || [];
    if (!date || seen.has(slug) || new Date(date).toISOString().slice(0,10) !== date)
      throw Error('Invalid date or duplicate post slug in '+name);
    seen.add(slug);
    const raw = (await readFile(join(directory,name),'utf8')).replaceAll('\r\n','\n').trim();
    const [header,...paragraphs] = raw.split(/\n[ \t]*\n+/);
    const [,title,pin] = header.match(/^# (.+?)(\nPinned: true)?$/) || [];
    if (!title || !paragraphs.length) throw Error('Expected a title and body in '+name);
    const description = paragraphs[0].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replaceAll('\n',' ');
    posts.push({slug, date, title, description, pinned: !!pin, body: paragraphs.map(block).join('\n'),
      interactive: paragraphs.some(p => p==='::record::' || p==='::catch::')});
  }
  return posts.sort((a,b)=>b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

function archive(posts) {
  // Keep the earliest essay on top without changing chronological post navigation.
  const pins = posts.filter(p=>p.pinned).sort((a,b)=>a.date.localeCompare(b.date));
  const groups = new Map();
  for (const post of posts) {
    if (post.pinned) continue;
    const key = post.date.slice(0,7);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(post);
  }
  const months = Array.from(groups, ([month,list]) => `<section class="month" data-month="${month}">
<h2>${shortMonth.format(new Date(month+'-01'))}</h2>
<ul>${list.map(p=>`<li data-date="${p.date}"><time datetime="${p.date}">${p.date.slice(-2)}</time> <a href="${p.slug}.html">${escape(p.title)}</a></li>`).join('\n')}</ul>
</section>`);
  return `<h1>Blog</h1>
<div class="archive">
<aside class="calendar" aria-label="Browse posts by date" hidden>
  <div class="picker"><button aria-label="Previous month with posts">[&lt;]</button><button></button><button aria-label="Next month with posts">[&gt;]</button></div>
  <table aria-label="Publication dates"><thead><tr>${['su','mo','tu','we','th','fr','sa'].map(day=>`<th scope="col">${day}</th>`).join('')}</tr></thead><tbody></tbody></table>
  <div class="clock-line"><span></span><time></time></div>
  <div class="calendar-tools"><button type="button">[ all posts ]</button><span role="status"></span></div>
</aside>
<div class="entries">
${pins.map(pin=>`<section class="pin" data-date="${pin.date}">
<h2><span aria-hidden="true">[*]</span> Pinned · ${time(pin.date)}</h2>
<a href="${pin.slug}.html">${escape(pin.title)}</a>
<p>${escape(pin.description)}</p>
</section>`).join('\n')}
<div class="months">${months.join('\n')}</div>
</div>
</div>`;
}

export function blogPages(posts,shell) {
  const options = { prefix:'../', active:'blog', css:'../blog' };
  const files = {
    'blog/index.html': shell('Blog','Posts about the things I make, play and mess around with.',archive(posts),
      {...options,type:'blog-index',art:'../calendar'})
  };
  posts.forEach((post,i)=>{
    const adjacent = (item,label) => item
      ? `<a href="${item.slug}.html" aria-label="${label}: ${escape(item.title)}" title="${escape(item.title)}">[ ${label} ]</a>`
      : '<span></span>';
    files['blog/'+post.slug+'.html'] = shell(post.title,post.description,`<article>
<header><div class="byline"><a href="./">[ &lt; Blog ]</a> ${time(post.date)}</div>
<h1>${escape(post.title)}</h1></header>
${post.body}
</article>
<nav class="post-nav" aria-label="Browse posts">${adjacent(posts[i+1],'older')}<a href="./">[ all posts ]</a>${adjacent(posts[i-1],'newer')}</nav>`,
      {...options,type:'blog-post',art:post.interactive?'../post':''});
  });
  return files;
}
