# Design references

The PNGs show the intended look. They are references only: if one conflicts with SPEC.md, follow SPEC.md.

`Up Up Up app design.html` is a double-packed bundle, so opening it as text shows nothing useful. The values you need from it are below. It is web code; never copy it into the app.

## Colors
| Use | Value |
|---|---|
| Background | `#0E0F11` |
| Card, button, input background | `#1A1C20` |
| Text | `#F5F6F7` |
| Muted text, inactive tab | `#A6ABB3` |
| Accent | `#FF7A1A` |
| Text on accent | `#0E0F11` |
| Input and chip border, Grid lines | `#6B717B` |
| Tab bar top border | `#2A2D33` |
| Barbell shaft and sleeve | `#8B919A` |
| Barbell collar | `#C3C8CF` |

## Shared sizes (pt, on a 390 × 844 screen)
| Element | Size |
|---|---|
| Screen side padding | 20 |
| Screen title | 34, weight 800 |
| Main button (New PR, Save) | 56 high, radius 14, text 18 / 700 |
| Text input | 52 high, radius 12, 1 border, 14 side padding, text 18 |
| Field label | 14, muted, 6 above the field |
| Measure chip | 44 high, radius 22, 16 side padding, text 15 / 700 |
| Tab label | 15 / 700, 48 high |
| Back and Cancel links | 17, accent, 44 high |

## Per screen
**PRs:** rows 68 high, radius 14, 18 side padding, 10 apart. Name 18 / 600, score 22 / 800.

**Exercise:** best cards three to a row, 10 apart, 14 padding, radius 14; label 14 muted, value 22 / 800. "History" 18 bold. History rows at least 60 high, radius 12, 8 apart; date 16 / 600, notes 13 muted, score 18 / 800.

**Tally:** mode switch 44 high inside a radius 14 card with 4 padding (selected part radius 11), text 16 / 700. Count 140 / 800, equal-width digits. Step chips 48 high, radius 24, 8 apart. `+N` button 180 high, text 56 / 800. Undo and Reset 56 high, 12 apart, text 18 / 800.

**Grid:** round number column 44 wide, total column 60, gaps 6. Names 17 / 800 with a 2 underline, 44 high. Cells 48 high, radius 10, text 22 / 800; selected cell has a 2 accent border. Totals 20 / 800, overall total in accent. Keys 52 high, radius 14, 8 apart, text 22 / 800; Next is two keys wide.

**Plates:** target and bar buttons 48 high, radius 12. Total 56 / 800, "lb" 22 muted. Message line 14 muted. Plate rows 56 high, radius 14, two per row, 8 apart; `+` and `−` are 44 × 44, radius 10; plate name 19 / 800, count 12 muted. Clear 48 high.

**Barbell:** area 96 high. Plates 22 wide, radius 5, 3 apart. Heights: 55 → 96, 45 → 92, 35 → 80, 25 → 68, 15 → 56, 10 → 48, 5 → 40, 2.5 → 34. Shaft 12 high, collar 8 × 34.

## Where the mockups differ from SPEC.md
- PRs list: some weights have no rep count. Always show it (`405 lb × 1`)
- Barbell: the mockup's shaft shrinks as plates are added. It must stay a fixed length
- New PR: the "Ranked by" line is missing
- Exercise: the "Ranked by" line is missing
- Grid: the mockup allows up to 4 columns. There is no limit
- Plates: the mockup allows targets up to 1,500 lb. The limit is 1,000
- Main buttons: the mockups show them flat. They are framed keys (SPEC.md section 3) with the same outer height
- Reset: both modes read "Tap to confirm" (the Grid mockup's code says "Confirm?")
- "HELL YEA!" is the one screen that isn't on the plain dark background: steel diamond plate and fire (SPEC.md 4.5). Both pictures are our own, made with a script
- There is no mockup for "HELL YEA!", editing an entry, or changing a ranking. Follow SPEC.md and match the existing screens
