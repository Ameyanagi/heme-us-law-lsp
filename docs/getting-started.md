# Getting started

Install the extension from source, open two short drafts and follow a citation from one to the other. You need x86-64 Linux and desktop VS Code 1.91 or later.

Heme US Law reads the text in your open tabs. It does not retrieve official text, check whether a citation is valid, determine which edition applies or give legal advice. The [example drafts](../examples/) are fictional.

## Install on Linux x64

Install these build tools first.

- [Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30)
- Clang 16 or later on a system with glibc
- Git
- Node.js 24 with npm

Then clone the repository, build the package and install it.

```sh
git clone https://github.com/Ameyanagi/heme-us-law-lsp.git
cd heme-us-law-lsp
scripts/package.sh
code --install-extension "$PWD/dist/heme-us-law-linux-x64.vsix"
code --new-window
```

The script checks the Blood dependency lock, builds the native server and packages `ameyanagi.heme-us-law`. The first build needs network access. After installation the extension works offline and supports [Restricted Mode](https://code.visualstudio.com/api/extension-guides/workspace-trust).

If you installed the earlier Heme Law extension, uninstall `heme-local.heme-law` and reload VS Code. Otherwise both extensions answer the same requests. Your `.uslaw` files and the `uslaw` language ID still work.

## Try the two drafts

Press **Ctrl+Shift+P** and run **Heme US Law: Open Example**. The command opens unsaved copies of [station.uslaw](../examples/station.uslaw) and [observatory.uslaw](../examples/observatory.uslaw) and focuses the observatory draft. Keep both tabs open. In a Japanese interface, the command is **Heme US Law: 米国法典の例を開く**.

```uslaw
Title 99—Fictional observatory draft

§ 101. Public viewing
🪐 Check § 102a-2(a)(1) and 98 U.S.C. § 101.

§ 102a–2. Moon maps
(a) A second copy follows section 101 of this title.
```

### Follow a citation

Put the caret on `98 U.S.C. § 101` and run **Peek Definition**, or press **F12** to go there. Both drafts have a section 101. The title number selects **Comet log** in the station draft.

![Peek Definition on line 4 of observatory.uslaw opens section 101, Comet log, in station.uslaw.](screenshots/us-law.png)

Press **Shift+F12** on the Comet log heading to find the reference you came from.

### Look around the draft

1. In the observatory draft, hover over `§ 102a-2(a)(1)`. The preview shows **Moon maps**, although the heading spells the number with an en dash.
2. Press **Ctrl+Shift+O** to see the draft's sections in the Outline.
3. Press **Ctrl+T** and enter `comet` to find a section in the other draft.
4. Add a line starting with `See §` and press **Ctrl+Space** for section suggestions.

### See a conflict

Change `Title 98` in the station draft to `Title 99`. Both drafts now define § 101 in the same title, and each gets a linked notice in Problems. Undo the edit to clear both notices.

### Open the saved files

To work with the files on disk instead, run this command in the repository root. The caret starts on the citation to Title 98.

```sh
code --new-window examples --goto examples/observatory.uslaw:4:29 examples/station.uslaw
```

## Use your own drafts

Open a local file ending in `.uslaw`. For a `.txt` file or an unsaved tab, press **Ctrl+K M** and choose **US Code draft**. Plain text stays inactive until you select the mode.

Start each draft with a line such as `Title 99`, and keep one title per file. The title lets citations in other drafts find its sections. See [recognized forms](recognized-forms.md) for the headings and citations you can use.

The extension only synchronizes local files and unsaved tabs in this mode. A file ending in `.jplaw` belongs to [Heme JP Law](https://ameyanagi.github.io/heme-jp-law-lsp/) and stays inactive here even if you select **US Code draft**.

### Companion tabs

After a restart, VS Code can show a background tab before it loads the text. When you focus a local US Code draft, the extension asks VS Code to load the other `.uslaw` tabs in the same editor group and workspace folder. It never scans a directory, moves focus or changes a tab's language mode.

- Each editor group loads up to eight background tabs per workspace folder.
- Requests such as **Go to Definition** and **Ctrl+T** wait up to 300 ms for those tabs.
- Hidden paths within the folder, paths containing a backslash, symbolic links and files larger than 1 MiB are skipped.

Select a skipped or slow tab yourself to load it. Once loaded in US Code mode, a draft is available from every group and folder.

### Editor settings for this mode

Long lines wrap. A section number and its pinpoint count as one word, so a double-click selects `§ 102a-2(a)(1)`. VS Code's Unicode warnings allow the section sign, en and em dashes, the nonbreaking hyphen and curly quotes. Warnings for other characters stay on.

## If nothing happens

| What you see | What to check |
| --- | --- |
| **Plain Text** in the status bar | Press **Ctrl+K M** and choose **US Code draft**. |
| **Heme US Law inactive** in the language status | The filename ends in `.jplaw`. Rename the file to use it here. |
| **Heme US Law stopped** in the language status | Open **Output → Heme US Law** for the startup error. |
| A hover saying no draft of the title is open | Open that draft and start it with the title shown in the hover. |
| A hover saying no section matches | Check the number, and that the heading has a period and a caption. |
| No hover on a citation | Compare its spelling with the [recognized forms](recognized-forms.md). |
