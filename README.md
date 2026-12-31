# Heme US Law

Follow section references between open US Code drafts in VS Code. Hover
shows a heading from your text. **F12** opens its location and **Shift+F12**
finds uses across drafts, including unsaved ones.

[Read the documentation](https://ameyanagi.github.io/heme-us-law-lsp/) for
a walkthrough with a screenshot, the recognized citation forms and every
editor feature.

[Heme](https://github.com/Ameyanagi/heme-lsp) handles the language server
protocol. The Blood server reads editor snapshots over standard I/O and
has no filesystem or network capability. The extension works offline
after installation. It does not retrieve official text, check whether
a citation is valid, determine which edition applies or give legal advice.
The [examples](examples/) are fictional.

## Install on Linux x64

If you previously installed Heme Law, uninstall `heme-local.heme-law`
and reload VS Code to avoid duplicate providers. Existing `.uslaw`
files and the `uslaw` language ID still work.

Building requires x86-64 Linux with glibc, [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26),
Clang 16 or later, Git and Node.js 24 with npm. Use desktop VS Code 1.91
or later. Run these commands in the repository root.

```sh
scripts/package.sh
code --install-extension "$PWD/dist/heme-us-law-linux-x64.vsix"
code --new-window
```

The script checks the Blood dependency lock, builds the native server,
installs locked client dependencies and packages `ameyanagi.heme-us-law`.
The first build needs network access. The installed extension runs its
bundled binary from a fixed directory and supports [Restricted Mode](https://code.visualstudio.com/api/extension-guides/workspace-trust).

## Try the two drafts

1. Press **Ctrl+Shift+P** and run **Heme US Law: Open Example**. The command
   opens unsaved copies of [station.uslaw](examples/station.uslaw) and
   [observatory.uslaw](examples/observatory.uslaw), then focuses the
   observatory draft. Keep both tabs open.
2. Hover over `§ 102a-2(a)(1)` after the planet emoji. The heading uses an
   en dash. Press **F12** on `98 U.S.C. § 101` to jump to the comet log in
   the station draft. Use **Shift+F12** on its heading to see the reference.
3. Return to the observatory draft. Press **Ctrl+Shift+O** for its Outline.
   Add a line starting with `See §`. Use **Ctrl+Space** to see suggestions
   for a partial section number. Press **Ctrl+T** and enter `comet` to
   find the comet log in the station draft.
4. Change `Title 98` in the station draft to `Title 99`. Both drafts now
   define § 101 in the same title. Look for a linked notice in Problems.
   Undo the edit to clear both notices.

In a Japanese interface, run **Heme US Law: 米国法典の例を開く**.
The command and server status follow the editor language. Section
previews, suggestions and diagnostic explanations use English.

To try the saved files instead, open the examples folder with both drafts.
The cursor starts on the cross-title reference.

```sh
code --new-window examples --goto examples/observatory.uslaw:4:29 examples/station.uslaw
```

### Use your own drafts

Open a local `.uslaw` file. For a plain `.txt` file or an unsaved tab,
press **Ctrl+K M** and choose **US Code draft**. Plain text stays inactive
until selected. The extension only synchronizes local files and unsaved
tabs in this mode. A `.jplaw` suffix is reserved for another product
and stays inactive even under a manual mode override.

VS Code can restore a background tab before it loads the text. When you
focus a local US Code draft, the extension can ask VS Code to load other
`.uslaw` tabs in that editor group and workspace folder. This works even
if you started with an unsaved example. It never scans a directory or
changes a tab's language mode. Drafts already loaded in US Code mode
remain available across groups and folders.

Each group has a budget of eight background candidates per workspace
folder, shared across focus changes. The extension skips hidden paths
within the folder, literal backslashes, symbolic links (including parent
directories) and files larger than 1 MiB. Navigation, references, hover,
completion, call hierarchy and workspace symbol search wait up to 300 ms
for a batch. Select a skipped or slow tab yourself to load it before
navigating.

Text wraps in US Code drafts. The language configuration treats a section
number and its pinpoint as one word and defines matching brackets.
The section sign, en and em dashes, nonbreaking hyphen and curly quotes
are allowed in this mode's Unicode highlighting. Other character warnings
stay enabled. The language status reports local analysis as inactive for a
reserved filename. For startup errors, see **Output → Heme US Law**.

## Recognized forms

Use one title per file. An optional first nonblank line identifies the
title. Without it, a bare section number can only resolve in the same
draft. An explicit title still reaches another open draft.

| Form | Examples |
| --- | --- |
| Title header | `Title 99` or `TITLE 99—Sky maps` |
| Section heading | `§ 102a–2. Moon maps` |
| Local reference | `See §102a-2(a)(1)`, `section 101 of this title` |
| Another title | `98 U.S.C. § 101`, `98 USC 101`, `section 101 of title 98` |
| Trailing source | `§ 101, title 98, United States Code`, `§ 101 (title 98)`, `§ 101 [title 98]` |
| Other accepted spellings | `98 U. S. C. § 101`, `98 U.S. Code § 101`, `98 U.S.C. Sec. 101` |

A heading starts a line, apart from indentation. Follow its section number
with a period, whitespace and a caption. Letter suffixes retain case.
ASCII hyphens, nonbreaking hyphens and en dashes match in section numbers.
Other dash-like separators such as a minus sign can prevent navigation.
Pinpoints such as `(a)(1)` navigate to the containing section.

The scanner carries a named title through a joined list. For example,
both signs in `98 U.S.C. § 101 et seq. and § 102` refer to title 98.
It does not expand `et seq.` or identify an edition from a note like
`(Supp. V)`. A citation can wrap after a title or a list comma.
If a list continues after a balanced note containing a citation,
the list keeps its outer title even across a line break.
A same-line trailing title can also qualify repeated pinpoints or a list
of bare signs. Both numbers in `See § 101 and § 102 of title 98` belong
to title 98. A title explicitly written before an earlier item stays
with that item. Keep a trailing source on the same line. A hard wrap
before `of title 98` or inside the source can prevent navigation.
The scanner checks one following line for a shared source, including
after a list connector. In longer wrapped lists, put the title before
the first section or repeat it for each item.
A wrapped reference stays out of Outline. After unfinished prose such
as `The agency violated`, a line starting with `§ 102. The court agreed.`
is skipped because it could be a reference. Use a blank line before
an independent heading to clear any preceding citation context.

The scanner skips many unsupported sources such as regulations,
appendices, public laws and dated editions before a sign. It also
skips conflicting explicit titles, including a foreign title paired with
`of this title`, and jurisdiction labels such as
`section 10 of title 40 (California)`. An abbreviation or an unknown label
inside an unsupported list does not reliably mark a sentence boundary.
An explicit restart like `. See § 101` is easier to recognize.
Unfamiliar lead-ins and connectors can suppress genuine citations.
A capitalized name before a connector can look like another source.
Prefer a clear phrase like `See § 101` or include the title.
Ambiguous prose, tables of contents, amendments,
ranges, lists with omitted signs and references to other authorities
can be missed or misread.

### Navigation and diagnostics

- **F12** and **Shift+F12** work within or immediately after a citation.
  **F12** returns `LocationLink` targets spanning each destination section
  (falling back to plain locations for minimal clients). Hover inside a
  citation for an escaped Markdown preview (or plain text fallback) or
  guidance on which draft to open. Missing sections are common in excerpts
  and produce no warnings.
- **Show Call Hierarchy** traces cross-draft citation graphs from any
  section heading or resolved citation: incoming calls list sections that
  cite the target, and outgoing calls list sections it cites across open
  drafts. Citations before a draft's first heading appear in **Shift+F12**
  (Find All References) rather than Call Hierarchy incoming calls.
- **Ctrl+T** searches section numbers, titles and captions in all open
  drafts, including hyphen variants and multi-word title queries such as
  `102a-2`, `Title 98`, `99 102a-2` or `98 U.S.C. § 101`. Each result's
  container includes its normalized section number and, for titled drafts,
  its title and U.S.C. citation (`Title 98 · 98 U.S.C. § 101`).
- With the caret in or just after a citation, the editor highlights the
  same section throughout that draft. The server marks headings as writes
  and citations as reads. A local `§ 7` in a draft without a title stays
  separate from `98 U.S.C. § 7`.
- Each section folds from its heading to its last line with text. **Expand
  Selection** grows from a citation to its line, its section and the draft.
- Type `§` for up to 100 distinct suggestions from the relevant open
  drafts, with caption and title label details where supported. Completing
  inside a section number replaces the entire identifier with the heading's
  spelling and preserves a following pinpoint.
- A repeated number in one draft produces a warning (`duplicate-heading`)
  linked to its first occurrence. The server sends up to 100 of these
  warnings per draft. If there are more, the last warning gives the total.
  All headings still participate in navigation and conflict detection.
- Drafts of the same title that share numbers each get one informational
  notice (`ambiguous-heading`). It counts distinct shared sections and
  links to one matching heading in another open draft. **F12** lists all
  candidates. **Shift+F12** groups references by title and number.

### Format references

The [Office of the Law Revision Counsel's detailed guide](https://uscode.house.gov/detailed_guide.html)
describes title and section organization, bracketed citations and references
to other titles. Its [section display](https://uscode.house.gov/us/usc/119-154/t2/s285/)
illustrates the US heading format. The Supreme Court's
[Lindke opinion](https://www.supremecourt.gov/opinions/23pdf/601us1r08_a8cf.pdf#page=8)
shows spaced initials. The House [Popular Name Tool](https://uscode.house.gov/popularnames/popularnames.html)
shows `et seq.` and public law citations alongside Code references.
[GovInfo's CFR title 5](https://www.govinfo.gov/content/pkg/CFR-2026-title5-vol1/xhtml/CFR-2026-title5-vol1.html)
illustrates why a title and section number alone can be ambiguous.
These sources inform the grammar. The extension distributes no statutory text.

## Development

Build just the server with Blood and Clang.

```sh
scripts/fetch.sh
blood build --frozen --release uslawls.main -o heme-us-law-lsp
```

The standalone `./heme-us-law-lsp` speaks LSP over standard I/O. Set
`languageId` to `uslaw` explicitly. Other language IDs never enter
the document overlay. Run `scripts/package.sh` to also prepare the
development client. Reload VS Code after rebuilding.

```sh
code --extensionDevelopmentPath="$PWD/editors/vscode" examples/*.uslaw
```

### Documentation site

The [published site](https://ameyanagi.github.io/heme-us-law-lsp/) is built
from [docs](docs/) by the renderer in [website](website/README.md).

```sh
npm ci --prefix website --ignore-scripts
npm test --prefix website
```

### Verify changes

```sh
scripts/package.sh
blood check --frozen
blood lint --frozen
blood test --frozen --engine vm
blood test --frozen --engine native
blood test --frozen --release
blood test --frozen --asan
blood test --frozen --ubsan
blood test --frozen -k 'Partial citations' -k 'Completion ranges' -k 'Incremental indices' -k 'Four drafts' --fuzz 256
shellcheck scripts/*.sh
actionlint
env -u DISPLAY scripts/test-vscode.sh
env -u DISPLAY scripts/test-vscode.sh --packaged
```

The desktop tests use disposable copies and independent profiles for
command and file activation in Restricted Mode. They check the first
definition request after changing groups or workspace folders and after
opening unsaved examples. They also check that closed, hidden and linked
tabs stay unloaded. The packaged test installs
the VSIX in an isolated extension directory via the VS Code CLI and
compares its binary with the local build. Only a manifest for the test
driver uses the development path. The tests need GNU `timeout`, `xvfb-run`
and `xauth` on headless Linux. Set `VSCODE_BIN` to the Code executable
or its `bin/code` launcher if needed.

### Providers

[`handlers()`](src/main.blood) lists every provider. `Server.checked`
validates that list at startup. An inconsistent registration stops the
server with the name of the field on standard error, and a
[test](src/symbols_tests.blood) covers the same check.

The server pushes diagnostics and does not register Heme's `pull` handlers.
The bundled `vscode-languageclient` 12.0.0 pulls automatically when a server
advertises `diagnosticProvider`. It keeps pulled and pushed diagnostics in
separate collections, so Problems would list each one twice. Pushing also
lets an edit in one draft update the notices in its peers.

### Index and test model

[Heme](package.blood) applies edits and negotiates UTF-8, UTF-16 or UTF-32
positions. [Incremental analysis](src/incremental.blood) compares
`Context.previous` using `Document.changes_since`. It rescans the changed
lines and both adjacent lines because a qualifier can occur before or
after a citation. It then follows wrapped references until the next
line would see the same preceding citation. Editing the first nonblank
line or changing the sequence of heading keys triggers a full scan.
[Randomized tests](src/incremental_tests.blood) compare each result with
a fresh scan. Additional tests compare diagnostic messages byte for byte
against a server that always rebuilds. [Structure tests](src/structure_tests.blood)
compare highlights, folds, selections, symbols, definitions, hovers,
references and call hierarchies with a clean open after each edit,
expanding the selection from every character. [Verification tests](src/verify_tests.blood)
run a `heme_verify.Matrix` across all three encodings and capability
profiles and a `heme_verify.Scenario` across open, edit, conflict, undo
and close transitions.

[Conflict tracking](src/diagnostics.blood) refreshes peers when a draft
changes the set of section numbers, switches title, closes or loses sync.
When only heading positions move, it updates the peers whose links moved.
An [independent four-draft model](src/linked_model_tests.blood) checks
the counts, versions and link destinations after every open, edit and
close. A default run uses eight seeds of twelve events each. Exercise
196,608 events with the native engine.

```sh
blood test --frozen --engine native -k 'Four drafts' --seeds 16384
```

Run `blood bench --frozen --samples 21 --warmup-ms 250 --min-ms 60` for
[paired measurements](bench/edits.blood) on 1,200 headings and 4,801
lines. Compare `_edits` with `_full` for a body edit, a line insertion
and an edit in a pair sharing all 1,200 headings. Measurements include
document updates and diagnostic publication. They exclude opening,
transport and editor rendering. Snapshot comparison and shifting later
entries can still take time proportional to the document size.

Use `blood bench --frozen -k signs` to compare [single-line scans](bench/authority.blood).
The fixtures repeat a section sign 1,000 to 16,000 times after a known
or unsupported source. Additional fixtures cover repeated regulations,
prose, balanced notes and unfinished parentheses. Run
`blood bench --frozen -k duplicates_40k` to measure indexing and
warning construction for 40,000 repeated headings before serialization.

## Origin and license

This independent US product derives from [Heme Law at 9472fe4](https://github.com/Ameyanagi/heme-law-lsp/commit/9472fe4f9e743ef8ae0452dd7c83e5409f839047).
You may use the original code under either the [MIT License](LICENSE-MIT)
or the [Apache License, Version 2.0](LICENSE-APACHE), at your option.
The SPDX expression is `MIT OR Apache-2.0`. See the
[third-party notices](THIRD-PARTY-NOTICES.md) for dependencies.
