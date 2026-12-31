# Editor features

Every feature works on the US Code drafts you have open, including unsaved ones. The keys below are the VS Code defaults on Linux.

| To do this | Use |
| --- | --- |
| Go to a cited section | **F12** or **Peek Definition** |
| Find citations to a section | **Shift+F12** |
| Trace citations in both directions | **Show Call Hierarchy** |
| Find a section in any open draft | **Ctrl+T** |
| List the sections in this draft | **Ctrl+Shift+O** |
| Complete a section number | Type `§` or press **Ctrl+Space** |

## Navigation

Navigation works with the caret inside a citation or immediately after it. Drafts are often excerpts, so a citation to a missing section produces no warning. Hover over it to see which draft to open.

### Go to Definition

**F12** goes from a citation to the section heading. If several headings match, VS Code lists them all.

The server answers with a `LocationLink` for each match. It marks the full citation as the origin, the section number as the target selection and the whole section as the target range. Clients without link support receive plain locations.

### Find All References

**Shift+F12** lists the citations to a section across open drafts. References are grouped by title and number, so `§ 101` in Title 99 stays separate from `98 U.S.C. § 101`.

## Call Hierarchy

Run **Show Call Hierarchy** from a section heading or a citation with a matching heading.

- **Incoming calls** are the sections that cite this one.
- **Outgoing calls** are the sections it cites in the open drafts.

You can expand either list to follow a chain of citations from draft to draft. A citation above the first heading has no containing section, so it appears in **Shift+F12** but not in incoming calls.

After an edit, the server rejects items from the older text. Run the command again to refresh the hierarchy.

## Workspace Symbols

**Ctrl+T** searches section numbers, titles and captions in every open draft. The query can mix them, and hyphen variants match.

| Query | Finds in the example drafts |
| --- | --- |
| `comet` | § 101. Comet log |
| `102a-2` | § 102a–2. Moon maps |
| `Title 98` | Every section in the Title 98 draft |
| `99 102a-2` | § 102a–2 in Title 99 |
| `98 U.S.C. § 101` | § 101 in Title 98 |

Each result shows its title and citation, such as `Title 98 · 98 U.S.C. § 101`. VS Code filters results again by name, so the displayed name follows the dash you typed.

## Outline

The Outline and **Ctrl+Shift+O** list each section number with its caption. Citations stay out of the list, including a wrapped one that begins a line.

## Document Highlights

With the caret on a citation or heading, the editor marks the same section throughout the draft. Headings count as writes and citations as reads, so your color theme can show them differently.

A local `§ 7` in a draft without a title stays separate from `98 U.S.C. § 7`.

## Folding and Selection Ranges

Each section folds from its heading to its last line with text. Trailing blank lines stay visible.

**Expand Selection** grows from a citation to its line, its section and then the whole draft. VS Code can add its own word and bracket steps between them.

## Hover

Hover inside a citation to preview the heading and see whether it comes from this draft or another one.

- If several headings match, the hover gives the count. Use **F12** to compare them.
- If none match, it explains whether to open a draft or check the section number.

The server escapes captions before adding them to the Markdown preview. A caption containing a link or HTML appears as literal text. Clients without Markdown support receive plain text.

## Completion

Type `§`, or press **Ctrl+Space** after part of a section number. The menu offers up to 100 distinct sections from the relevant drafts. Its label details show the caption and title in clients that support them.

- After `98 U.S.C. §`, the suggestions come from open Title 98 drafts.
- After a bare `See §`, they come from this title, or from this draft if it has no title.

Completing inside a section number replaces the entire number with the heading's spelling and keeps a following pinpoint. A number with several matching headings is marked as such.

## Diagnostics

Problems reports repeated section numbers. Both messages link to a matching heading.

| Code | Severity | Meaning |
| --- | --- | --- |
| `duplicate-heading` | Warning | The number appears earlier in the same draft. |
| `ambiguous-heading` | Information | Another open draft of the same title uses the number. |

A draft shows up to 100 duplicate warnings, and the last one gives the total if there are more. Each draft gets one ambiguity notice that counts all the shared numbers. Every heading still takes part in navigation.

Diagnostics update as you type. An edit in one draft also refreshes the notices in the others.
