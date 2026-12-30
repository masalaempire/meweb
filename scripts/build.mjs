import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readPosts, blogPages } from './blog.mjs';

function render(projects, playground, posts, entrance) {
 const e=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const featured=projects.filter(p=>p.featured);
 const socials=[["GitHub","https://github.com/masalaempire","@masalaempire"],["YouTube","https://www.youtube.com/@SimonLMLD","@SimonLMLD"],["Instagram","https://www.instagram.com/simonlm0608","@simonlm0608"],["X / Twitter","https://x.com/laomengsi","@laomengsi"],["Reddit","https://www.reddit.com/user/SimonLMLD/","u/SimonLMLD"],["Inara","https://simonlm.space","CMDR SimonLM"]];
 const link=(label,url)=>url
   ? `<a class="md" aria-label="${e(label)}" href="${e(url)}">[${e(label)}](<u>${e(url)}</u>)</a>`
   : e(label);
 const email="mailto:simonlm@simonlm.one";
 const shell=(title,description,body,{prefix="",active="work",type="",home=false,art="",css=art}={})=>{
 return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title.toLowerCase())}</title>
<meta name="description" content="${e(description)}">
<meta name="theme-color" content="#f7f7f8">
<link rel="icon" href="${prefix}favicon.ico">
<link rel="stylesheet" href="${prefix}styles.css">${home?`
<style>
${entrance.css}</style>`:""}
<script type="module" src="${prefix}site.js"></script>${css?`
<link rel="stylesheet" href="${css}.css">`:""}${art?`
<script type="module" src="${art}.js"></script>`:""}
</head>
<body>${home?`
<script>
${entrance.js}</script>`:""}
<a class="skip-link" href="#main">Skip to content</a>
<div class="layout">
<header class="masthead">
<div><a class="name" href="${prefix}index.html">SimonLM / Simon Qian</a><button type="button" class="prompt-key" aria-label="Open terminal" aria-haspopup="dialog" hidden></button>
<p>Apps, websites &amp; games.</p></div>
<nav aria-label="Main navigation">
<div>[ <a href="${prefix}index.html#projects"${active==="work"?' aria-current="page"':""}>Projects</a> ] [ <a href="${prefix}blog/"${active==="blog"?' aria-current="page"':""}>Blog</a> ]</div>
<div>[ <a href="${prefix}about.html"${active==="about"?' aria-current="page"':""}>About</a> / <a href="${prefix}contact.html"${active==="contact"?' aria-current="page"':""}>Contact</a> ]</div>
<div>${home?'<button class="play-hint" type="button" aria-label="Dismiss Playground hint" title="Dismiss" hidden>try it <span aria-hidden="true">--&gt;</span></button>':""}[ <a href="${prefix}playground.html"${active==="playground"?' aria-current="page"':""}>Playground</a> ]</div>
<div>[ <a href="${email}">Email</a> ]</div>
</nav>
</header>
<div class="document">
<p>~*~ © 2026 Simon ~*~</p>
<main id="main" class="${type}" tabindex="-1">${body}</main>
<footer class="footer"><p>~*~</p>${link("GitHub","https://github.com/masalaempire")}<br>${link("Email",email)}${home?`
<p class="credit">Thanks to ${link("Pierre Computer Company","https://pierre.computer/")} for the design inspiration.</p>`:""}
<div class="robot-track" aria-hidden="true"><span class="walker">[o.o]<br> /|\\<br><span class="feet"> / \\</span></span></div>
</footer>
</div>
</div>
</body>
</html>
`;
 };
 const photo=p=>`<img src="../${e(p.image)}" alt="${e(p.alt)}" width="${p.width}" height="${p.height}" fetchpriority="high" decoding="async">`;
 const entry=p=>p.featured?`projects/${p.slug}.html`:p.url;
 const row=p=>`<li class="index-row" id="${e(p.slug)}">${link(p.name,entry(p))}
<span class="index-category">${e(p.category)}${p.status==="in-progress"?' · In progress':""}</span>
<p>${e(p.description)}</p></li>`;
 const bio=`<section class="small-about" aria-labelledby="about-heading"><h2 id="about-heading">A little about me</h2><div><p>I’m Simon, a student interested in computer science and design. I also play piano and spend time in space games.</p>${link("More about me","about.html")}</div></section>`;
 const files={};
 files["index.html"]=shell("Home","Apps, websites, and games by Simon.",`<section class="landing-intro" aria-labelledby="intro-title"><h1 id="intro-title">Hello, I’m SimonLM.</h1><div class="intro-bottom"><p>I make apps, websites, and games.<br> I’m a student interested in computer science and design.</p>${link("Explore my projects","#projects")}</div></section>
<div hidden class="knot">
<button class="sculpture" type="button" aria-label="Change shape. Drag or use arrow keys to rotate."><canvas aria-hidden="true"></canvas></button>
<div class="render-mode" role="group" aria-label="Rendering style">[ <button type="button" data-render="particles" aria-pressed="false">particles</button> / <button type="button" data-render="ascii" aria-pressed="true">ascii</button> ]</div>
<div class="knot-hint">drag to turn · <span class="action">click</span><span class="touch-action">tap</span> to reshape
<button type="button" class="mute">[ mute ]</button></div>
</div>
<script type="module" src="knot.js"></script>
<header class="work-heading" id="projects" tabindex="-1"><div><h2>Projects</h2><p>Things I’ve been making.</p></div>${link("View index","projects.html")}</header>
<ul class="project-index">${featured.map(row).join("\n")}</ul>
<section class="other-work" aria-labelledby="other-heading"><div class="section-heading"><h2 id="other-heading">Other work</h2>${link("Ongoing projects on GitHub","https://github.com/masalaempire")}</div><ul class="project-index">${projects.filter(p=>!p.featured).map(row).join("\n")}</ul></section>
${bio}`,{home:true});
 files["projects.html"]=shell("projects","All projects by Simon.",`<header class="work-heading"><div><h1>Project index</h1><p>Apps, websites &amp; games.</p></div>${link("View gallery","index.html")}</header><ul class="project-index full-index">${projects.map(row).join("\n")}</ul><p class="index-note">New work and updates on ${link("GitHub","https://github.com/masalaempire")}.</p>`,{type:"index-page"});
 files["playground.html"]=shell("playground","Interactive ASCII experiments by Simon.",playground,{active:"playground",type:"playground-page",art:"playground"});
 const interest=(mode,text)=>`<button type="button" data-art="${mode}">${text}</button>`;
 files["about.html"]=shell("About","A little about Simon.",`<header class="simple-heading"><h1>About</h1></header><div class="short-copy"><p class="lead">I’m Simon, also known as SimonLM. I’m a student interested in ${interest("chip","computer science")} and design.</p><p>I make apps, websites, and games. I write C++ for competitive programming and Swift for Mac apps.</p><p>Outside that, I play ${interest("vinyl","piano")}, listen to ${interest("vinyl","records")}, and play ${interest("planet","Elite Dangerous")}. I like spare, industrial design.</p><p>I’m really interested in how computers, games, and design come together. I play a lot of ${interest("planet","Star Citizen")}. It’s my favorite game and a big inspiration for me.</p><p class="pronouns">He / they.</p>${link("See my projects","index.html")}</div><figure class="interest-art" hidden></figure>`,{art:"about",active:"about",type:"secondary-page"});
 files["contact.html"]=shell("Contact","Email and social links for Simon.",`<header class="simple-heading"><h1>Contact</h1></header>${link("simonlm@simonlm.one",email)}<ul class="social-links">${socials.map(([name,url,handle])=>`<li>${link(name,url)} <span class="handle">${e(handle)}</span></li>`).join("\n")}</ul><figure class="radar" hidden></figure>`,{art:"radar",active:"contact",type:"secondary-page"});
 featured.forEach((p,i)=>{
 const next=featured[(i+1)%featured.length];
 files[`projects/${p.slug}.html`]=shell(p.name,p.detailDescription||p.description,`<header class="project-heading"><p>${e(p.category)}${p.status==="in-progress"?" · In progress":""}</p><h1>${e(p.name)}</h1><div class="project-introduction"><p>${e(p.detailDescription||p.description)}</p><div class="project-links">${p.url?`${link(p.action||"Visit project",p.url)}`:""}${p.source?`${link("Source",p.source)}`:""}</div></div></header>
<figure class="detail-figure"><div class="project-image ${e(p.slug)}">${photo(p)}</div><figcaption>${e(p.caption)}</figcaption></figure>
<section class="project-notes" aria-label="About this project"><h2>${e(p.intro)}</h2><div>${(p.paragraphs||[]).map(t=>`<p>${e(t)}</p>`).join("")}</div></section>
${p.secondImage?`<figure class="detail-figure secondary-figure"><div class="project-image ${e(p.slug)}"><img src="../${e(p.secondImage)}" alt="${e(p.secondAlt)}" loading="lazy" decoding="async"></div><figcaption>${e(p.secondCaption)}</figcaption></figure>`:""}
${p.gallery?.length?`<section class="project-gallery" aria-labelledby="gallery-title"><h2 id="gallery-title">Screenshots</h2><div class="gallery-grid">${p.gallery.map(item=>`<figure><a href="../${e(item.image)}" aria-label="View full-size screenshot: ${e(item.caption)}"><img src="../${e(item.image)}" alt="${e(item.alt)}" width="${item.width}" height="${item.height}" loading="lazy" decoding="async"></a><figcaption>${e(item.caption)}</figcaption></figure>`).join("")}</div></section>\n`:""}<nav class="project-bottom" aria-label="More projects">${link("All projects","../index.html")}${link("Next: "+next.name,next.slug+".html")}</nav>`,{prefix:"../",active:"",type:"detail-page"});
 });
 return {...files, ...blogPages(posts, shell)};
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projects = JSON.parse(await readFile(resolve(root, 'projects.json'), 'utf8'));
const slugs = new Set();
for (const project of projects) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || slugs.has(project.slug)) throw new Error('Invalid or duplicate project slug: ' + project.slug);
  slugs.add(project.slug);
  if (!project.name || !project.category || !project.description) throw new Error('Missing project content: ' + project.slug);
  if (!['published', 'in-progress'].includes(project.status)) throw new Error('Invalid status: ' + project.slug);
  if (project.status === 'published' && !project.url) throw new Error('Published project needs a URL: ' + project.slug);
  for (const key of ['url', 'source']) if (project[key] && !/^https:\/\//.test(project[key])) throw new Error('Use HTTPS URLs: ' + project.slug);
  if (project.featured && (!project.image || !project.alt || !project.width || !project.height)) throw new Error('Featured project needs an image, alt text, and dimensions: ' + project.slug);
}
const playground = await readFile(resolve(root, 'playground.fragment.html'), 'utf8');
const posts = await readPosts(resolve(root, 'posts'));
// Open the optional greeting before first paint without a blocking script request.
const entrance = {
  css: await readFile(resolve(root, 'entrance.css'), 'utf8'),
  js: await readFile(resolve(root, 'entrance.js'), 'utf8')
};
const files = render(projects, playground, posts, entrance);
for (const [path, content] of Object.entries(files)) {
  await mkdir(dirname(resolve(root, path)), { recursive: true });
  await writeFile(resolve(root, path), content);
}
console.log('Generated ' + Object.keys(files).length + ' pages.');
