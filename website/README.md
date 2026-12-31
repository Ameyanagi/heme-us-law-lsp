# Heme US Law documentation site

[Read the published guides](https://ameyanagi.github.io/heme-us-law-lsp/). The design follows the [Heme documentation site](https://github.com/Ameyanagi/heme-lsp/tree/main/website).

## Edit a guide

Keep the content in [docs](../docs/) and use repository-relative Markdown links. Add new files to [the navigation](navigation.mjs). A file named `docs/features.md` becomes `/heme-us-law-lsp/features/`. The build checks for missing guides, duplicate page names and missing linked source files.

Use a `uslaw` code block for text the server recognizes. Use `text` for a form it skips or one with context the highlighter cannot see. The draft in the getting started guide must match [observatory.uslaw](../examples/observatory.uslaw).

The screenshot shows **Peek Definition** on `98 U.S.C. § 101` in the two example drafts, in a clean VS Code profile. The home page uses the same file. Store PNGs in `docs/screenshots/` and describe the visible result in the Markdown alt text.

The version labels come from the [extension manifest](../editors/vscode/package.json) and [package.blood](../package.blood). When the Blood version changes, update it in the guides too. A test compares them.

## Build and check

Use Node.js 24 or newer and npm. The browser tests use an installed Google Chrome. Run the commands from the repository root.

```sh
npm ci --prefix website --ignore-scripts
npm test --prefix website
```

The test command rebuilds `dist/site/`, validates the generated HTML, links, anchors, search entries and screenshot, and exercises the site in headless Chrome. Browser requests resolve to generated files locally under the GitHub Pages project path. For a build alone, run `npm run build --prefix website`.

The build only replaces `dist/site/`. The VSIX in `dist/` comes from [scripts/package.sh](../scripts/package.sh), which packages `editors/vscode/` and never reads this folder.

## Publish

The [Documentation workflow](../.github/workflows/pages.yml) checks pull requests. On `main`, changes to the guides, examples, renderer, version files or workflow publish only `dist/site/` to GitHub Pages. A manual run on `main` can republish the same tree. The repository needs **Settings → Pages → Source** set to **GitHub Actions**.

The site serves its own CSS, JavaScript and fonts. Search loads its index when opened and runs locally. The build copies the SIL Open Font License for Geist and Geist Mono beside their WOFF2 files.
