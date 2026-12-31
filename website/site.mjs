import { readFileSync } from "node:fs"
import { join } from "node:path"

export const name = "Heme US Law"
export const base = "/heme-us-law-lsp/"
export const origin = "https://ameyanagi.github.io"
export const repository = "https://github.com/Ameyanagi/heme-us-law-lsp"
export const url = slug => slug ? base + slug + "/" : base
export const root = join(import.meta.dirname, "..")
export const read = path => readFileSync(join(root, path), "utf8")
export const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;")

const paths = {
  next: "M4 12h16m-7-7 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  external: "M6 18 18 6M7 6h11v11",
  chevron: "m9 6 6 6-6 6",
  search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.1 15.1 21 21",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  moon: "M21 13a9 9 0 0 1-10-10A9.1 9.1 0 1 0 21 13Z",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M6 6l12 12M18 6 6 18",
  copy: "M8 9a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v11H8ZM4 15V4h11",
  link: "M9 15l6-6m-4-2 3-3a4.3 4.3 0 0 1 6 6l-3 3M7 11l-3 3a4.3 4.3 0 0 0 6 6l3-3",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  book: "M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14",
  branch: "M6 4v12m0 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4ZM18 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4ZM18 8c0 6-12 2-12 8",
  marks: "M4 6h16M4 12h7m3 0h6M4 18h16M11 9.5h3v5h-3Z",
  type: "M5 7V4h14v3M12 4v16m-3 0h6",
  layers: "m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5",
  check: "m8 12 3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z",
}

export function icon(name) {
  return `<svg class="icon icon-${name}" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
