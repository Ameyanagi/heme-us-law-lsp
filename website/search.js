// Match the server: en dashes and nonbreaking hyphens name the same section.
const fold = text => text.toLowerCase().replace(/[–‑]/g, "-")
export const tokenize = text => fold(text).match(/§|[\p{L}\p{N}_./+-]+/gu) ?? []

// Rank page names and section titles above incidental mentions in examples.
export function search(index, query) {
  const phrase = fold(query).trim()
  const terms = tokenize(query)
  if (!terms.length) return index.filter(item => !item.href.includes("#")).slice(1, 7)
  const symbol = phrase.replace(/[\s_-]+/g, "")
  const matches = []
  for (const entry of index) {
    const title = fold(entry.title)
    const label = fold(entry.label)
    // Treat “getting started” and getting-started as the same name.
    const guide = entry.href.split("#")[0].split("/").at(-2).replaceAll("-", "")
    if (!entry.href.includes("#") && (symbol === guide || symbol === label.replaceAll(" ", ""))) {
      matches.push({ score: 100, entry })
      continue
    }
    let score = title === phrase || label === phrase ? 24 : 0
    if (title.includes(phrase)) score += 12
    if (label.includes(phrase)) score += 8
    if (!entry.href.includes("#")) score += 4
    for (const term of terms) {
      if (title.includes(term)) score += 6
      else if (label.includes(term)) score += 4
      else if (entry.text.includes(term)) score += 1
      else { score = 0; break }
    }
    if (score) matches.push({ score, entry })
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, 20).map(m => m.entry)
}
