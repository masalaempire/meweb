# Simon’s portfolio

A static portfolio. The homepage is the project gallery; the index lists all work. About and Contact are deliberately short. Featured projects have their own pages.

## Hosting

Serve the repository root. No installation, build step, external fonts, or browser JavaScript is required. Existing `index.html`, `projects.html`, `about.html`, and `contact.html` URLs remain available.

## Editing the homepage entrance

Add an object to `variations` in `entrance.js`. Give it a unique `id`, a `prompt`, and one or more `[button, reply]` pairs in `answers`. Use `\n` in a reply to reveal a second line after a short pause. Every answer leads to the homepage.

Run `node scripts/build.mjs` and include the generated `index.html` with your changes. The build embeds `entrance.css` and `entrance.js` only on the homepage. To see a fresh draw, open the site root in a new private session. The entrance records the visit in `sessionStorage` as soon as the homepage opens, so even a mid-question refresh skips it. Links with a fragment such as `/#projects` go straight to their target.

## Editing projects

Project content lives in `projects.json`. The order in that file controls the gallery and index.

1. Add or edit an entry with a unique lowercase `slug`, `name`, `category`, `description`, `status`, and `url`.
2. Use `"status": "in-progress"` for upcoming work. A non-featured entry can omit its URL until it has something to visit; it renders as text rather than a dead link.
3. To feature a project, add `"featured": true`, an image in `assets/`, descriptive `alt` text, its natural `width` and `height`, and project-page content (`intro`, `paragraphs`, `caption`, `action`). Optional fields: `source`, `secondImage`, `secondAlt`, `secondCaption`.
4. Run `node scripts/build.mjs` with Node.js 18 or later and commit the generated HTML along with the content changes.

The generator resolves paths relative to itself, so it works from any directory. It uses only Node built-ins. To remove a featured project completely, also delete its old HTML file under `projects/`; regeneration does not delete files.

## Writing a blog post

1. Add `posts/YYYY-MM-DD-your-slug.md`. The date in the filename is the publication date. Keep the slug unique and use lowercase letters, numbers and hyphens.
2. Start with `# Your title`, a blank line and a short opening paragraph. This paragraph doubles as the page description. To pin a post, put `Pinned: true` directly under its title. Pinned posts appear above the archive, oldest first. Remove that line to return a post to its month.
3. Separate paragraphs with blank lines. The generator supports `## Subheadings`, inline code, Markdown links and fenced ASCII diagrams with an accessible description after the opening fence. Relative links start in `blog/`.
4. Run `node scripts/build.mjs` and commit the Markdown along with the updated HTML in `blog/`. If you remove or rename a post, delete its old HTML too.

The calendar reads dates from the generated index. All articles and links work without JavaScript. The calendar controls and the two interactive sketches use JavaScript.

## Design and images

The shared layout and responsive rules live in `styles.css`. The archive, calendar and article layouts live in `blog.css`.

The project screenshots are existing repository assets, copied without modifying their image content. Images retain their original proportions. The site uses monospace fonts, visible keyboard focus, a skip link, semantic landmarks, and reduced-motion support.
