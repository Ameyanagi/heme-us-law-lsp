// Slugs double as stable page URLs. The build checks this list against docs/.
export const groups = [
  ["Use the extension", {
    "": "Overview",
    "getting-started": "Getting started",
    "features": "Editor features",
  }],
  ["Reference", {
    "recognized-forms": "Recognized forms",
    "protocol": "Protocol and verification",
  }],
]

export const pages = groups.flatMap(([group, links]) =>
  Object.entries(links).map(([slug, label]) => ({
    slug, label, group,
    source: slug ? `docs/${slug}.md` : "README.md",
  })),
)

const pagesOrigin = "https://ameyanagi.github.io/"
export const heme = pagesOrigin + "heme-lsp/"
export const family = [
  ["code", "Heme framework", heme, "Build a language server like this in Blood."],
  ["book", "Heme JP Law", pagesOrigin + "heme-jp-law-lsp/", "Links between Japanese statute drafts."],
  ["layers", "Heme US Patent", pagesOrigin + "heme-us-patent-lsp/", "Claim references in US patent drafts."],
  ["layers", "Heme JP Patent", pagesOrigin + "heme-jp-patent-lsp/", "Claim references in Japanese patent drafts."],
]
