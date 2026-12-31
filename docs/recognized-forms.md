# Recognized forms

Heme US Law reads title headers, section headings and citations from plain text. When the source of a citation is unclear, the scanner skips it.

These rules are a drafting aid. Ambiguous prose, tables of contents, amendments, ranges and references to other authorities can be missed or misread.

## Title headers

The first nonblank line can name the title. Use one title per file.

```uslaw
Title 99—Sky maps

§ 101. Public viewing
```

`Title 99` and `TITLE 99—Sky maps` both work. The title number has one to three digits with no leading zero. A dash must separate the number from any text that follows.

Without a title header, a bare section number only resolves in the same draft. A citation that names its title still reaches another open draft.

## Section headings

A heading starts its own line, apart from indentation. Write the section sign, the number, a period, a space and a caption.

```uslaw
§ 102a–2. Moon maps
```

A number starts with a digit and can include letters and hyphenated parts, as in `102a-2`. Letters keep their case, so `102A` and `102a` name different sections.

## Citations

| Form | Examples |
| --- | --- |
| Same title | `See § 102a-2(a)(1)`, `section 101 of this title` |
| Another title | `98 U.S.C. § 101`, `98 USC 101`, `section 101 of title 98` |
| Spelling variants | `98 U. S. C. § 101`, `98 U.S. Code § 101`, `98 U.S.C. Sec. 101` |
| Source after the number | `§ 101, title 98, United States Code`, `§ 101 (title 98)`, `§ 101 [title 98]` |

A bare `§` works best after a clear lead-in such as `See`, `under` or `Check`. Unfamiliar words before the sign can suppress a genuine citation. The word `section` always needs a title after the number, including `of this title`.

### Dashes

ASCII hyphens, en dashes and nonbreaking hyphens match each other in section numbers. A citation to `§ 102a-2` finds a heading written `§ 102a–2`. A minus sign or another lookalike can prevent navigation.

### Pinpoints

A pinpoint such as `(a)(1)` is part of the citation. Navigation goes to the containing section, because the server does not index subsections.

## Lists

A title named at the start of a joined list applies to the signs that follow. Both citations here refer to title 98.

```text
98 U.S.C. § 101 et seq. and § 102
```

A title at the end of the line can also cover the list, as in `See § 101 and § 102 of title 98`. A title written before an earlier item stays with that item.

Repeat the section sign for each item. The scanner does not expand `et seq.`, ranges or items without a sign. It also does not identify an edition from a note such as `(Supp. V)`.

### Wrapped lines

A citation can wrap after a title or a list comma.

```text
98 U.S.C. § 101,
§ 102
```

Keep a trailing source on the same line as its section. A hard wrap before `of title 98` can prevent navigation. In a list spanning several lines, put the title before the first section or repeat it for each item.

After unfinished prose, a line that looks like a heading may be the end of a citation. The scanner leaves the second line here out of the Outline.

```text
The agency violated
§ 102. The court agreed.
```

Put a blank line before an independent heading to separate it from the text above.

## Sources that are skipped

The server only indexes US Code sections. It skips citations like these so that they never link to a section with the same number.

| Kind | Example |
| --- | --- |
| Appendix | `99 U.S.C. App. § 101` |
| Dated edition before the sign | `97 U.S.C. (2018) § 3` |
| Regulation | `42 C.F.R. § 101` |
| Public law | `Pub. L. 99-100, § 55` |
| Another act or code | `§ 4 of the Other Act`, `UCC § 3` |
| Conflicting titles | `97 USC section 102 of title 98` |
| Another jurisdiction | `section 10 of title 40 (California)` |

After one of these, begin a new sentence with an explicit restart such as `See § 101`, or include the title.

## Where these forms come from

- The Office of the Law Revision Counsel's [detailed guide](https://uscode.house.gov/detailed_guide.html) describes titles, sections and references to other titles.
- Its [section display](https://uscode.house.gov/us/usc/119-154/t2/s285/) shows the US heading format.
- The Supreme Court's [Lindke opinion](https://www.supremecourt.gov/opinions/23pdf/601us1r08_a8cf.pdf#page=8) uses spaced initials.
- The House [Popular Name Tool](https://uscode.house.gov/popularnames/popularnames.html) shows `et seq.` and public law citations.
- [GovInfo's CFR title 5](https://www.govinfo.gov/content/pkg/CFR-2026-title5-vol1/xhtml/CFR-2026-title5-vol1.html) shows why a title and section number alone can be ambiguous.

The extension includes no statutory text.
