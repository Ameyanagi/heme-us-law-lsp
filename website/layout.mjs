import { base, escape, icon, name, origin, read, repository, url } from "./site.mjs"
import { family, groups, heme, pages } from "./navigation.mjs"

export const { version } = JSON.parse(read("editors/vscode/package.json"))
const manifest = read("package.blood")
export const blood = manifest.match(/toolchain: "([^"]+)"/)[1]
export const revision = manifest.match(/rev: "([0-9a-f]{40})"/)[1]
const brand = `<a href="${base}" class="brand" aria-label="${name} home">
  <img src="${base}mark.svg" width="35" height="35" alt="">${name}</a>`

function header({ slug }) {
  const link = (to, text) => `<a href="${url(to)}"${slug === to ? ' class="active"' : ""}>${text}</a>`
  return `<header class="site-header"><div class="bar">
    <button type="button" class="menu-toggle" aria-label="Open navigation" aria-haspopup="dialog">${icon("menu")}</button>
    ${brand}
    <nav aria-label="Main">${link("", "Overview")}${link("getting-started", "Get started")}${link("features", "Features")}</nav>
    <button type="button" class="search-button" aria-keyshortcuts="Control+k Meta+k /" aria-haspopup="dialog">
      ${icon("search")}<span>Search docs</span><kbd>Ctrl K</kbd>
    </button>
    <a class="source" href="${repository}">GitHub ${icon("external")}</a>
    <button type="button" class="theme" aria-label="Switch color theme">${icon("moon")}${icon("sun")}</button>
  </div></header>`
}

function navigation(page) {
  return `<nav id="guides" aria-label="Documentation">
    ${groups.map(([group, entries]) => `<details open>
      <summary>${group}${icon("chevron")}</summary>
      ${Object.entries(entries).map(([slug, label]) =>
        `<a href="${url(slug)}"${page.slug === slug ? ' aria-current="page"' : ""}>${label}</a>`).join("")}
    </details>`).join("")}
    <details open>
      <summary>Heme servers${icon("chevron")}</summary>
      ${family.map(([, label, href]) => `<a href="${href}">${label}</a>`).join("")}
    </details>
    <a class="nav-repo" href="${repository}">GitHub repository ${icon("external")}</a>
  </nav>`
}

const dialogs = `<dialog id="mobile-nav" aria-label="Guide navigation">
  <div class="dialog-bar">${brand}<button type="button" data-close aria-label="Close navigation">${icon("close")}</button></div>
</dialog>
<dialog id="search" aria-label="Search documentation">
  <div class="dialog-bar">${icon("search")}
    <input type="search" placeholder="Search features and citation forms…" aria-label="Search the documentation"
      aria-controls="matches" autocomplete="off" spellcheck="false" autofocus>
    <button type="button" data-close aria-label="Close search">${icon("close")}</button></div>
  <p role="status" id="feedback"></p>
  <div id="matches"></div>
  <div class="keys"><kbd>↑</kbd> <kbd>↓</kbd> Navigate <kbd>Enter</kbd> Open <kbd>Esc</kbd> Close</div>
</dialog>
<dialog id="photo" aria-label="VS Code screenshot">
  <button type="button" data-close aria-label="Close screenshot">${icon("close")}</button>
  <figure tabindex="0"><img alt=""><figcaption></figcaption></figure>
</dialog>`

export function layout(page, content, kind) {
  const title = escape(page.title + " · " + name)
  const description = escape((page.description || page.label).replace(/\s+/g, " ").slice(0, 230))
  const pageUrl = `${origin}${url(page.slug)}`
  const canonical = kind === "missing" ? '<meta name="robots" content="noindex">' :
    `<link rel="canonical" href="${pageUrl}">\n  <meta property="og:url" content="${pageUrl}">`
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  ${canonical}
  <meta property="og:type" content="${kind === "home" ? "website" : "article"}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${origin}${base}screenshots/us-law.png">
  <link rel="icon" href="${base}mark.svg">
  <link rel="preload" href="${base}geist.woff2" as="font" type="font/woff2" crossorigin>
  <script>
    const site = document.documentElement
    site.classList.add("js")
    try { site.dataset.theme = localStorage.getItem("heme-theme") || "" } catch {}
  </script>
  <link rel="stylesheet" href="${base}style.css">
  <script type="module" src="${base}client.js"></script>
</head>
<body class="${kind}">
  <a href="#content" class="skip">Skip to content</a>
  ${header(page)}
  <div class="layout">
    <div id="sidebar">${navigation(page)}</div>
    ${content}
  </div>
  <footer><div><span>${name} ${version} · Blood ${blood} · Heme ${revision.slice(0, 7)}</span>
    <a href="${heme}">Heme documentation</a>
    <a href="${repository}#origin-and-license">License</a>
    <a href="${repository}">GitHub ${icon("external")}</a></div></footer>
  ${dialogs}
</body>
</html>`
}

export const overview = {
  ...pages[0], title: "Citation navigation for US Code drafts",
  description: "Follow section references between open US Code drafts in VS Code. Heme US Law runs on your computer, reads only open tabs and works offline.",
}

const card = ([symbol, title, href, subtitle]) => `<a href="${href}">
  ${icon(symbol)}<strong>${title}</strong><span>${subtitle}</span>${icon(href.startsWith(base) ? "next" : "external")}</a>`

export function home(docs) {
  const shots = docs.find(p => p.slug === "getting-started").screenshots
  if (shots.length !== 1) throw new Error("Check the getting started screenshot")
  const features = docs.find(p => p.slug === "features")
  const feature = (symbol, title, id, subtitle) => {
    if (!features.headings.some(h => h.id === id)) throw new Error(`Missing feature section: ${id}`)
    return card([symbol, title, url("features") + "#" + id, subtitle])
  }
  return layout(overview, `<main id="content">
    <section class="hero">
      <div>
        <div class="eyebrow"><span class="dot"></span> ${name} ${version} <span class="muted">/</span> Blood ${blood}</div>
        <h1>Follow citations across <em>US&nbsp;Code</em> drafts.</h1>
        <p>Jump from a section reference to its heading in VS Code, even when the other draft is unsaved. Your text stays on your computer.</p>
        <div class="actions"><a class="primary" href="${url("getting-started")}">Get started ${icon("next")}</a>
          <a class="secondary" href="${url("recognized-forms")}">Recognized forms</a></div>
      </div>
      <div class="model"><img src="${base}cell.svg" alt="" width="510" height="350"></div>
    </section>
    <section class="tour" aria-labelledby="tour-heading">
      <div class="tour-text">
        <div class="eyebrow">In the editor</div>
        <h2 id="tour-heading">Two drafts, two sections&nbsp;101</h2>
        <p>The title number in the citation decides which one opens.</p>
        <ol class="points">
          <li><span>Line 4 of the observatory draft cites <strong>98 U.S.C. § 101</strong>.</span></li>
          <li><span>Peek Definition opens <strong>Comet log</strong> in the Title 98 draft.</span></li>
          <li><span>The other § 101, <strong>Public viewing</strong>, belongs to Title 99 and stays out of the results.</span></li>
        </ol>
        <a href="${url("getting-started")}#try-the-two-drafts" class="more">Try these drafts ${icon("next")}</a>
      </div>
      <div class="frames"><figure>
        ${shots[0].html}
        <figcaption>Peek Definition in VS Code, running in Restricted Mode.</figcaption>
      </figure></div>
    </section>
    <section class="explore">
      <h2>What you can do</h2><div>
      ${[
        feature("link", "Jump to a section", "go-to-definition", "Land on the heading in any open draft."),
        feature("branch", "Trace citations", "call-hierarchy", "See what cites a section and what it cites."),
        feature("search", "Search every draft", "workspace-symbols", "Find sections by number, title or caption."),
        feature("marks", "Highlight and fold", "document-highlights", "Mark each mention and collapse sections."),
        feature("type", "Complete a number", "completion", "Choose a section after typing the sign."),
        feature("check", "Spot repeated numbers", "diagnostics", "Compare duplicate headings from Problems."),
      ].join("")}
      </div>
    </section>
    <section class="explore">
      <h2>More from Heme</h2><div>
      ${family.map(([symbol, label, href, subtitle]) => card([symbol, label, href, subtitle])).join("")}
      </div>
    </section>
  </main>`, "home")
}

export function article(page) {
  const i = pages.findIndex(p => p.slug === page.slug)
  const adjacent = (p, prev) => p ? `<a href="${url(p.slug)}" rel="${prev ? "prev" : "next"}">
    <small>${prev ? icon("back") + " Previous" : "Next " + icon("next")}</small>${p.label}</a>` : ""
  const sections = page.headings.slice(1)
  const list = sections.map(h =>
    `<a href="#${escape(h.id)}"${h.level > 2 ? ' class="subsection"' : ""}>${escape(h.title)}</a>`).join("")
  const source = `<a class="source" href="${repository}/blob/main/${page.source}">View source ${icon("external")}</a>`
  return layout(page, `<main id="content">
    <div class="crumb"><a href="${base}">Docs</a> ${icon("chevron")} ${page.group}</div>
    ${sections.length ? `<details class="compact-toc"><summary>On this page</summary>${list}</details>` : ""}
    <article>${page.html}</article>
    <div class="article-end">${source}</div>
    <nav class="adjacent" aria-label="More guides">${adjacent(pages[i - 1], true)}${adjacent(pages[i + 1], false)}</nav>
  </main>
  <aside>${sections.length ? `<nav aria-label="On this page"><strong>On this page</strong>${list}</nav>` : ""}${source}</aside>`, "reader")
}

export function missing() {
  return layout({ title: "Page not found", description: "Find a guide in the Heme US Law documentation." },
    `<main id="content"><div class="eyebrow">404</div><h1>Page not found</h1>
    <p>Search the guides or return to the documentation.</p><a class="primary" href="${base}">Documentation ${icon("next")}</a></main>`, "missing")
}
