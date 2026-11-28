# Rebuilding The Dating Game in Canva (editable, no flattened images)

**Rule:** every page is built from native Canva elements (text boxes, shapes, lines, tables, uploaded SVG vectors). Never place a screenshot of a page. The HTML prototype is the visual reference; `export/layout-specs/<template>.json` gives exact positions (inches from the trim's top-left), fonts, point sizes, colours and strokes for every element on each of the 129 unique templates; `build/gallery.html` shows them.

## 0 · Fastest route: import the chunked PDFs (tested limits)
Canva's official PDF import keeps text as **live text boxes** and shapes/lines as elements (limits per Canva Help: 500 pages, 300 MB, ~1,400 elements and images per file; fonts may be substituted, so check). Because 208 pages exceed the element cap, `export/canva-import/` holds the book split into ~9-page files (never splitting a spread): Canva home → **Upload → Upload files**. Then fix any substituted fonts (Bodoni Moda, Cormorant Garamond, Libre Baskerville, La Belle Aurore) and merge the files into one 7 × 10 in design.

**What I tested via the Canva connector:** uploading a PDF through the API stores it only as a file asset, and the connector's AI "create design from reference" produced a generic one-page document with the right words but none of the layout. So the import must be done in the Canva app itself. After importing, use sections 1–3 below to turn imported pages into reusable components (brand kit, text styles, master pages, Bulk Create for the Profile/Date pages).

## 1 · One-time setup
1. **Custom size 7 × 10 in.** In Canva: *File → View settings → Show print bleed* (0.125 in). Pull full-bleed backgrounds (dividers) out to the bleed edge.
2. **Brand Kit:** add the six hex colours (#671D35, #B92B42, #EAB0C0, #F8EFDF, #B69860, #30232A) plus #FDF9F1 (paper) and #4F7D5C (green flag). Fonts: Cormorant Garamond, Bodoni Moda, Libre Baskerville, La Belle Aurore, Mrs Saint Delafield (all in Canva's library).
3. **Text styles** (save as brand-kit styles): Kicker, H1, H1-small, Sub, Body, Label, Prompt, Hand, Fine. Values are in `design-system/design-system.html` and `assets/fthr.css`.
4. **Upload `assets/svg/*`** (dividers art, wax seal, wheel, mirror frame, envelope, lady justice, hearts, icons). Canva keeps SVGs recolourable, so click → colour swatch to match palette.
5. **Guides:** Canva *Rulers & guides*. Add guides at 0.60 in (top), 9.34 in (bottom), and for recto 0.78 in (left, gutter) / 6.48 in (right); for verso 0.52 in / 6.22 in. Build **two master pages** (recto, verso) as pages 1 and 2 of the file and duplicate from them (running head, folio, gold 0.5 pt frame rectangle inset 0.30 in, hairline gutter shadow omitted in print).

## 2 · Component → Canva recipe
| Component (CSS class) | Build in Canva |
|---|---|
| Kicker + hairline (`.kicker`) | Text (Libre Baskerville Bold 6.8 pt, caps, spacing +240, #B92B42) + a 0.5 pt line, #B69860, group |
| Title / Sub | Bodoni Moda 29 pt #671D35 with last word italic (separate italic run); sub in Cormorant italic 12.5 pt |
| Ruled writing lines (`.lines`) | One 0.5 pt line #B69860 at 55% transparency; select, *Position → Tidy up* at 0.3125 in (22.5 pt) spacing, or duplicate with ↓ and 0.3125 in offset. Group as "Lines ×N". Never use a table for lines |
| Dot / grid area | *Elements → Grids* or a 0.25 in dot pattern shape, #B69860 |
| Field (`.field`) | Label text + 0.6 pt bottom line, grouped; use *Tables* only when ≥ 3 columns |
| Checkbox / round option | 0.15 in rounded square, 0.8 pt #671D35 stroke, fill #FDF9F1; round = circle |
| Heart rating | `assets/svg/heart-outline.svg` ×5, 0.2 in each, 0.025 in gap; users colour them in (Goodnotes: pen/stamp). Group = one rating row |
| Box / double box | Rectangle #FDF9F1, 0.75 pt #B69860; double = second rectangle inset 0.055 in |
| Field Notes (`.edu`) | Rectangle #FBEEF0, 2 pt #B69860 left bar (separate thin rectangle), label in Label style |
| Important note | #FBEEF0 rectangle, 1 pt #B92B42 outline, 0.07 in solid #B92B42 left bar |
| Table | Canva *Table*, header row fill #671D35 with Label style in #F8EFDF; body cells 0.5 pt #B69860 borders, #FDF9F1 fill; row label column fill #FBEEF0 |
| Stamp | Text (Libre Baskerville Bold caps, +220 spacing) in a 1.6 pt rectangle outline, rotate −6°, 85% opacity; second inner outline for double rule |
| Sticker | Circle #EAB0C0 (or gold / lipstick), 1.2 pt #671D35 stroke, inner 0.5 pt #B69860 circle, icon SVG + 5.8 pt label, rotate ±6° |
| Polaroid | White rectangle 0.09 in padding (0.42 in bottom) with soft shadow; inner dashed #B69860 frame as the photo placeholder: **swap by dropping an image onto a Canva frame** |
| Tape | 0.8 × 0.2 in rectangle #EAB0C0 @72%, rotate −4° |
| Sticky note | #EAB0C0 (or #FFF7E3) rectangle, shadow *Offset*, rotate −1.5° |
| Receipt / Emotional Invoice | White-cream #FFFCF3 rectangle with *zig-zag bottom*: draw a row of triangles (Elements → Shapes) in the same fill, or use a torn-paper graphic; rows = text + 1 pt dotted line + short solid line (amount) |
| Ticket stub | Rounded rectangle #F7DDE5 + two circles in page colour on the left/right edges to simulate notches |
| Wax seal | `assets/svg/wax-seal.svg` |
| Case-file folder | Tab = rounded-top rectangle gold; body = #F0E2C3 rectangle with 0.75 pt gold outline; CONFIDENTIAL stamp on top |
| Tombstone | `rect + semicircle` unioned (Canva *Shapes → Arch*), fill #FDF9F1, 1.4 pt #671D35 |
| Bingo 4×4 | 16 rounded squares, 0.8 pt #671D35 with an inner 0.4 pt #B69860 frame; or a 4×4 Table with 0.06 in spacing |
| 100 Questions | One Table per category: 3 columns (number · question · three round checkboxes); 10 rows at 0.245 in |
| Natal wheel / mirror / envelope / Lady Justice | The matching SVG from `assets/svg`, with text fields placed on top as live text boxes |
| Calendar / planner | Canva *Table* 7 × 3; header #671D35 |
| QR placeholder | Canva *Elements → QR code* once the URL is final |

## 3 · Per-template layout notes (what to build, in order)
- **Dividers (12):** full-bleed colour (see `.th-*`), 0.34 in double gold frame, roman numeral in Bodoni Moda italic 76 pt, SVG art 4.7 in, title Bodoni 35 pt, subtitle Cormorant italic 14 pt, quote with 0.5 pt rule above. Colours: Prologue cream · I merlot · II ink · III lipstick · IV blush · V merlot-deep · VI merlot · VII ink · VIII merlot · IX blush · X lipstick · Epilogue cream.
- **Opener:** title block → essay (2 text columns not needed; single 5.7 in measure) with drop cap (separate Bodoni 3-line text box) → quote band between two 0.5 pt rules → Field Notes → contents list (text + dotted leaders as a 0.5 pt dotted line).
- **Worksheets (≈110):** head block (kicker, title, sub, rules) → body of the components above. Writing zones that "grow" in the prototype should fill all remaining height; keep ≥ 1.5 lines.
- **Courtroom (spread):** double-ruled header band (two 2.5 pt merlot lines), scales icons either side of the title, six exhibit boxes each with an overlapping merlot tab label, verdict box double-ruled lipstick 1.6 pt, verdict-reached stamp.
- **Profile / Date Debrief (56 pages):** build once, *Duplicate page*, then change only the "Profile no." / "Date No." chip. In Canva use **Bulk Create** (Apps → Bulk create) with a CSV of `profile_no, date_no` to generate all 8 + 48 pages.
- **Alphabet tabs:** one text box per letter column, or Canva *Text → Vertical*, outer edge (recto right, verso left).

## 4 · Goodnotes / digital edition
- Export **PDF Standard** (not Print). Link each section tab on every page: select the tab text → *Link → Page* (Canva links to pages in the same design). The prototype’s digital PDF (`export/the-dating-game-goodnotes.pdf`) already has bookmarks and tab links; Goodnotes honours them.
- Keep every writing area on a clear background (no textures under lines) so pen strokes read; hearts are separate vectors, so stamps/coloring work.
- Page size 7 × 10 in is ratio 0.7; for iPad full-screen, offer a 7.5 × 10.7 in digital variant if desired.

## 5 · Print export
*Share → Download → PDF Print*, **Crop marks and bleed ON**, CMYK if the printer requests it (Canva Pro). Check gutter: no text within 0.78 in of the spine edge. Hardcover case-bound printers typically want 0.125 in bleed and cover/jacket files separately (not in this 208-page interior).

## 6 · What not to do
Do not import `export/*.pdf` as the master. Canva will flatten fonts/lines inconsistently. Use it only as a visual check against your rebuilt pages.
