# Heme US Law

Navigate US Code sections in open plain-text drafts on Linux x64.

If you used Heme Law, uninstall `heme-local.heme-law` and reload VS Code
before using this extension. Both extensions register the `uslaw` mode.

## Try it without saving files

Press **Ctrl+Shift+P** and run **Heme US Law: Open Example**. The command
opens two fictional drafts in unsaved tabs. Keep both open. In the active
observatory draft, press **F12** on `98 U.S.C. § 101` to jump to the comet
log in the station draft. Use **Shift+F12** to find its references.

日本語のコマンドパレットで **Heme US Law: 米国法典の例を開く** を実行すると、
架空の米国法典の草稿が未保存のタブで二つ開きます。両方のタブを開いたまま、
`98 U.S.C. § 101` の上で **F12** を押すと参照先に移動できます。
草稿の見出し、候補の説明、診断は英語で表示されます。

## Use a draft

Open a local `.uslaw` file or press **Ctrl+K M** and select **US Code draft**
in a local file or unsaved tab. Plain text stays inactive until selected.
The `.jplaw` suffix is reserved for a different product. Language status
shows Heme US Law as inactive on such files even under a manual override.

US Code drafts wrap prose and allow common drafting punctuation such
as § and en dashes without suppressing warnings for invisible characters.

When you focus a local US Code draft, the extension can load up to eight
already-open `.uslaw` tabs per editor group and workspace folder. It skips
hidden paths within the folder, literal backslashes, symbolic links including
linked directories, and files over 1 MiB. It waits up to 300 ms for a
batch. Select a skipped or slow tab to load it. No directory is scanned.

- Put a title such as `Title 99` on the first nonblank line to share
  section numbers across drafts of that title.
- Start a heading with a section sign, number, period and caption.
  For example, `§ 102a–2. Moon maps`.
- Hover over `See § 102a-2(a)(1)` to preview the heading. Use
  **Ctrl+Shift+O** for Outline or type `§` for suggestions.
- Press **Ctrl+T** to search section numbers, titles and captions in all
  loaded drafts. Use **Show Call Hierarchy** on a heading or citation to
  trace incoming and outgoing citations across drafts. Sections fold at
  their headings, and the editor highlights other uses of the section at
  the caret.
- Duplicate headings in one draft produce linked warnings. Drafts of
  the same title with overlapping section numbers get one notice each.
  If a target is missing, hover offers guidance.

The bundled server runs locally in Restricted Mode and works offline
with your open drafts. It does not retrieve legislation, check validity or
give legal advice. See **Output → Heme US Law** for startup errors.

The [project guide](https://github.com/Ameyanagi/heme-us-law-lsp#readme)
covers supported forms, limitations and examples. Original code is
available under `MIT OR Apache-2.0`.
