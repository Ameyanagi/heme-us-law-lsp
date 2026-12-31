import assert from "node:assert/strict"
import { readFileSync, statSync } from "node:fs"
import test from "node:test"
import { parse } from "parse5"
import { blood, revision, version } from "../layout.mjs"
import { family, pages } from "../navigation.mjs"
import { search } from "../search.js"
import { base, escape, name, origin, read, repository, root, url } from "../site.mjs"

function* elements(node) {
  if (node.tagName) yield { name: node.tagName, ...Object.fromEntries(node.attrs.map(a => [a.name, a.value])) }
  for (const child of node.childNodes ?? []) yield* elements(child)
}

const index = JSON.parse(read("dist/site/search.json"))
const pagePaths = [...pages.map(p => url(p.slug)), base + "404.html"]
const html = path => read("dist/site/" + path.slice(base.length) + (path.endsWith("/") ? "index.html" : ""))

const targets = new Map(pagePaths.map(path => {
  const errors = []
  const all = [...elements(parse(html(path), { onParseError: error => errors.push(error.code) }))]
  const ids = new Set(all.filter(e => e.id).map(e => e.id))
  return [path, { ids, all, errors }]
}))

test("every document parses, with a unique title heading and addressable sections", () => {
  for (const [path, { ids, all, errors }] of targets) {
    assert.deepEqual(errors, [], path)
    assert.equal(all.filter(e => e.name === "h1").length, 1, path)
    assert.equal(all.filter(e => e.id).length, ids.size, `Duplicate id on ${path}`)
  }
})

test("links, navigation, search results and assets resolve under the project path", () => {
  const failures = new Set()
  const siblingSites = new Set(family.map(([, , href]) => href))
  const check = (path, ref) => {
    const address = new URL(ref, origin + path)
    // The framework and sibling server docs share this origin under their own project paths.
    if (address.origin !== origin || siblingSites.has(ref)) return
    const { pathname, hash } = address
    if (!pathname.startsWith(base)) failures.add(`${path} escapes site: ${ref}`)
    else if (targets.has(pathname)) {
      const id = decodeURIComponent(hash.slice(1))
      if (id && !targets.get(pathname).ids.has(id)) failures.add(`${path}: ${ref}`)
    } else {
      try {
        const asset = statSync(root + "/dist/site/" + pathname.slice(base.length))
        if (!asset.isFile() || asset.size < 1) failures.add(ref)
      } catch {
        failures.add(`${path}: ${ref}`)
      }
    }
  }
  for (const [path, { all, ids }] of targets) {
    for (const element of all) {
      for (const attr of ["href", "src"]) if (attr in element) check(path, element[attr])
      for (const attr of ["aria-controls", "aria-labelledby"]) {
        if (attr in element) assert.ok(ids.has(element[attr]), `Missing ${element[attr]} in ${path}`)
      }
    }
  }
  for (const result of index) check(base, result.href)
  assert.deepEqual([...failures], [])
  const addresses = new Set(index.map(s => s.href))
  for (const p of pages) {
    assert.ok(addresses.has(url(p.slug)), p.slug)
    assert.ok(read("dist/site/sitemap.xml").includes(`<loc>${origin}${url(p.slug)}</loc>`))
    const pageUrl = origin + url(p.slug)
    const { all } = targets.get(url(p.slug))
    assert.ok(all.some(e => e.name === "link" && e.rel === "canonical" && e.href === pageUrl), p.slug)
    assert.ok(all.some(e => e.name === "meta" && e.property === "og:url" && e.content === pageUrl), p.slug)
  }
  for (const asset of ["geist.woff2", "geist-LICENSE.txt", "geist-mono.woff2", "geist-mono-LICENSE.txt"]) {
    assert.ok(statSync(root + "/dist/site/" + asset).size > 0, asset)
  }
})

test("source links point to files in this repository", () => {
  const prefix = repository + "/"
  let count = 0
  for (const [path, { all }] of targets) {
    for (const { href } of all.filter(e => e.href?.startsWith(prefix))) {
      const [, kind, file] = href.match(/\/(blob|tree)\/main\/([^#]+)/) ?? []
      assert.ok(file, `${path}: ${href}`)
      assert.equal(statSync(root + "/" + file).isDirectory(), kind === "tree", href)
      count++
    }
  }
  assert.ok(count > 10)
})

test("the site names the versions pinned by the extension and package manifest", () => {
  const manifest = read("package.blood")
  assert.ok(manifest.includes(`toolchain: "${blood}"`))
  assert.equal(JSON.parse(read("editors/vscode/package.json")).version, version)
  assert.deepEqual(new Set(manifest.match(/[0-9a-f]{40}/g)), new Set([revision]))
  const badge = `${name} ${version} · Blood ${blood} · Heme ${revision.slice(0, 7)}`
  for (const path of pagePaths) assert.ok(html(path).includes(escape(badge)), path)
  assert.match(manifest.split("deps:")[0], /caps: \[\.Stdio\]/)
  for (const guide of ["getting-started", "protocol"]) {
    const mentioned = read(`docs/${guide}.md`).match(/Blood \d+\.\d+\.\d+/g)
    assert.deepEqual([...new Set(mentioned)], ["Blood " + blood], guide)
  }
})

test("every page links to the framework and its sibling servers", () => {
  for (const [path, { all }] of targets) {
    const links = new Set(all.map(e => e.href))
    for (const [, label, href] of family) assert.ok(links.has(href), `${label} on ${path}`)
  }
})

test("tutorial drafts match the packaged examples", () => {
  const [, draft] = read("docs/getting-started.md").match(/```uslaw\n([\s\S]*?)```/)
  assert.equal(draft, read("examples/observatory.uslaw"))
})

test("draft examples color headings and citations but leave other sources plain", () => {
  const code = html(url("getting-started")).match(/<code class="language-uslaw">([\s\S]*?)<\/code>/)[1]
  const marked = kind => [...code.matchAll(new RegExp(`<span class="hljs-${kind}">([^<]*)</span>`, "g"))].map(m => m[1])
  assert.deepEqual(marked("keyword"), ["Title 99"])
  assert.deepEqual(marked("title"), ["§ 101", "§ 102a–2"])
  assert.deepEqual(marked("string"), ["§ 102a-2(a)(1)", "98 U.S.C. § 101", "section 101 of this title"])
})

test("the VS Code image is the original PNG with accurate dimensions and useful alt text", () => {
  for (const path of [base, url("getting-started")]) {
    const images = targets.get(path).all.filter(e => e.name === "img" && e.src?.endsWith(".png"))
    assert.deepEqual(images.map(e => e.src), [base + "screenshots/us-law.png"], path)
    const [{ src, alt, width, height }] = images
    const name = src.slice(base.length)
    const file = readFileSync(root + "/dist/site/" + name)
    assert.ok(file.equals(readFileSync(root + "/docs/" + name)))
    assert.equal(file.toString("latin1", 0, 8), "\x89PNG\r\n\x1a\n")
    assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1240, 748])
    assert.deepEqual([Number(width), Number(height)], [1240, 748])
    assert.match(alt, /observatory\.uslaw.*section 101, Comet log, in station\.uslaw/)
  }
})

test("search ranks features and citation terms above incidental mentions", () => {
  for (const [query, target] of [
    ["getting started", "getting-started"], ["getting-started", "getting-started"],
    ["recognized forms", "recognized-forms"], ["features", "features"], ["protocol", "protocol"],
    ["install", "getting-started#install-on-linux-x64"], ["companion", "getting-started#companion-tabs"],
    ["call hierarchy", "features#call-hierarchy"], ["workspace symbols", "features#workspace-symbols"],
    ["LocationLink", "features#go-to-definition"], ["hover", "features#hover"],
    ["ambiguous-heading", "features#diagnostics"], ["pinpoint", "recognized-forms#pinpoints"],
    ["App. §", "recognized-forms#sources-that-are-skipped"], ["push diagnostics", "protocol#push-diagnostics"],
    ["Server.checked", "protocol#capabilities"], ["documentSymbolProvider", "protocol#capabilities"],
    ["duplicate-heading", "features#diagnostics"], ["benchmarks", "protocol#benchmarks"],
  ]) {
    const [slug, id] = target.split("#")
    assert.equal(search(index, query)[0]?.href, url(slug) + (id ? "#" + id : ""), query)
  }
  assert.ok(search(index, "Ctrl+Space").every(r => r.href !== url("features") + "#workspace-symbols"))
  assert.ok(search(index, "Ctrl+Space").some(r => r.href === url("features") + "#completion"))
  assert.ok(search(index, "follow").some(r => r.href === url("")))
  assert.deepEqual(search(index, "doesNotExistInTheGuides"), [])
})

test("search treats dash spellings of a section number alike", () => {
  const expected = search(index, "102a-2").map(r => r.href)
  assert.ok(expected.includes(url("features") + "#workspace-symbols"))
  for (const query of ["102a–2", "102a‑2"]) {
    assert.deepEqual(search(index, query).map(r => r.href), expected, query)
  }
  for (const query of ["", " ", "?"]) {
    assert.deepEqual(search(index, query).map(r => r.href), pages.slice(1).map(p => url(p.slug)))
  }
})
