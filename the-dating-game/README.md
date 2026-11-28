# The Dating Game — FTHR interior prototype

*A Hopeful Romantic's Guide to Unf\*cking Your Love Life* · 208 pp · 7 × 10 in · hardcover + Goodnotes

Everything is generated from **one source of truth** (`src/book.js` + `src/content/*`), so layouts, page map, copy deck and PDFs never drift apart.

## Deliverables (in the order you asked)
| # | Deliverable | Where |
|---|---|---|
| 1 | Editorial design system (palette, type, spacing, components, rules) | `design-system/design-system.html`, `assets/fthr.css`, `assets/svg/` |
| 2 | Page-by-page map of all 208 pages | `docs/page-map.md` (+ `.json`) |
| 3 | Mockup of every unique worksheet + all 12 dividers (**129 unique templates**) | `build/gallery.html`, `previews/` |
| 4 | Sample two-page spreads, real text, writing areas | `build/sample-spreads.html`; all spreads `build/book-spreads.html` |
| 5 | Exact copy: essays, quotes, instructions, prompts, labels, fine print | `docs/copy-deck.md` (generated from the rendered pages) |
| 6 | Canva rebuild guide + per-template editable layout specs | `docs/canva-guide.md`, `export/layout-specs/*.json` |
| ✦ | **Complete 208-page proofs** | `export/the-dating-game-print-proof.pdf`, `export/the-dating-game-goodnotes.pdf` (section tabs, bookmarks, links) |

Open `build/index.html` for a hub. All 208 pages are rendered, not only templates.

## Rebuild
```
cd the-dating-game && node src/build.js && node src/qa.js && node src/export.js
```
`qa.js` reports any content overflowing a page's safe area (currently: none). Needs Node + Playwright. Fonts are bundled (SIL OFL).

## Structure notes
Every section starts on a recto. Sections open with divider → opening essay + quote + field notes + contents → exercises → closing reflection. Where page budgets are tight, structure folds rather than breaks: Section IV and VI closings are modules inside the last worksheet; VII's closing sits on the Monthly Recap; X's on the Check-In page; Prologue has no divider (4 pp), so a divider design exists in the gallery for use as endpaper/half-title.
Section VII is exactly 8 profiles + 48 date debriefs (one page each) + divider + opener + Roster + 5 trackers = 64.

## Open decisions for you
1. **Front matter** (half-title, title, copyright, contents) is not in the 208. Options: add an 8-page front-matter signature (216 pp) or fold copyright into p.1 (current).
2. **Print files** are trim-size proofs; the PDFs are ~40 MB each (unoptimised). Add 0.125 in bleed when rebuilding in Canva (see guide) or via a print-optimised export.
3. **Date-debrief density**: one page each fits all 18 fields, but writing space is compact; a spread version would cost 48 more pages.
4. **Placeholders** to fill: QR URLs (pp. 1, 208), regional hotlines (pp. 1, 95, 163, 178), ISBN/copyright.
5. **Professional review required** before print — see `docs/review-flags.md`. No research or clinical claims were invented; psychology, astrology, safety and grief pages are flagged.
