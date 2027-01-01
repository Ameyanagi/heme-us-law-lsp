# Protocol and verification

The Heme US Law server speaks the Language Server Protocol over standard I/O. This page covers its limits, how to run it outside the extension and how to check a change.

## Run the server

Build the binary with [Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30) and Clang 16 or later on x86-64 Linux.

```sh
scripts/fetch.sh
blood build --frozen --release uslawls.main -o heme-us-law-lsp
```

Start `./heme-us-law-lsp` from a client that uses standard input and output. The server takes no arguments and reads no configuration file.

### Set the language ID

Send `uslaw` as the `languageId` when you open a document. The server ignores every other language ID, whatever the filename.

```json
{
  "jsonrpc": "2.0",
  "method": "textDocument/didOpen",
  "params": {
    "textDocument": {
      "uri": "file:///drafts/station.uslaw",
      "languageId": "uslaw",
      "version": 1,
      "text": "Title 98\n\n§ 101. Comet log\n"
    }
  }
}
```

A URI whose path ends in `.jplaw` stays out of the index even with the `uslaw` language ID. That suffix belongs to [Heme JP Law](https://ameyanagi.github.io/heme-jp-law-lsp/). The check ignores case and decodes percent escapes in the suffix.

## Capabilities

The server negotiates UTF-8, UTF-16 or UTF-32 positions and accepts incremental edits. A client that supports the usual features receives these capabilities.

```json
{
  "textDocumentSync": { "openClose": true, "change": 2 },
  "positionEncoding": "utf-16",
  "hoverProvider": true,
  "definitionProvider": true,
  "referencesProvider": true,
  "documentSymbolProvider": { "label": "US Code Sections" },
  "completionProvider": { "triggerCharacters": ["§"] },
  "workspaceSymbolProvider": {},
  "documentHighlightProvider": true,
  "foldingRangeProvider": true,
  "selectionRangeProvider": true,
  "callHierarchyProvider": true
}
```

[`handlers()`](../src/main.blood) lists every provider. Minimal clients without outline label support receive `"documentSymbolProvider": true` instead. `Server.checked` validates that list at startup. An inconsistent registration stops the server and names the field on standard error.

### Push diagnostics

The server sends `textDocument/publishDiagnostics` and does not advertise `diagnosticProvider`. The bundled `vscode-languageclient` 12.0.0 pulls automatically when a server offers both, so Problems would list each item twice. Pushing also lets an edit in one draft update the notices in its peers.

## Offline by design

The [package manifest](../package.blood) grants one runtime capability, `.Stdio`, to both the server and [Heme](https://ameyanagi.github.io/heme-lsp/).

```blood
caps: [.Stdio]
```

Without filesystem or network capabilities, the server only knows the text its client sends. The VS Code extension starts the bundled binary from a fixed directory. The extension can check and open a [companion tab](getting-started.md#companion-tabs) through VS Code. The server never reads that file itself.

## How the index stays current

[Incremental analysis](../src/incremental.blood) rescans the changed lines and the lines next to them, then follows any wrapped references. Editing the first nonblank line or changing the sequence of section numbers triggers a full scan.

[Conflict tracking](../src/diagnostics.blood) refreshes the other drafts of a title when a draft changes its set of numbers, switches title or closes.

## Verify a change

Run the full set from the repository root. The editor tests need desktop VS Code. On headless Linux, they also need `xvfb-run` and `xauth`.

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

- [Incremental tests](../src/incremental_tests.blood) compare the index after random edits with a fresh scan.
- [Structure tests](../src/structure_tests.blood) compare navigation, folds, selections and call hierarchies with a clean open after each edit.
- [Verification tests](../src/verify_tests.blood) cover all three position encodings and several client profiles.
- A [four-draft model](../src/linked_model_tests.blood) checks conflict counts and links after every open, edit and close.
- The [desktop tests](../scripts/test-vscode.sh) run the extension in isolated VS Code profiles. The packaged run installs the VSIX first.

To run the four-draft model on 196,608 events, use more seeds.

```sh
blood test --frozen --engine native -k 'Four drafts' --seeds 16384
```

## Benchmarks

The [edit benchmarks](../bench/edits.blood) use 1,200 headings and 4,801 lines. Compare each `_edits` result with its `_full` counterpart to see what incremental analysis saves.

```sh
blood bench --frozen --samples 21 --warmup-ms 250 --min-ms 60
```

The timings include document updates and diagnostic publication. They exclude opening, transport and editor rendering.

The [authority benchmarks](../bench/authority.blood) repeat a section sign up to 16,000 times on one line to check long scans. Run them with `blood bench --frozen -k signs`. Use `-k duplicates_40k` to measure 40,000 repeated headings.
