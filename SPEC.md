# Up Up Up: Requirements (v1)

Items marked **(proposed)** were suggested in planning but not confirmed. Check them before building.

## 1. Purpose
A personal iPhone app for the gym: track PRs, count workout rounds and reps, and do barbell math. Named after what people yell at someone mid-lift. It will grow, so new features must be easy to add.

## 2. Constraints
- Built with Expo (React Native, TypeScript), developed entirely from a phone with Claude Code
- iPhone only; data stored on the device; works offline; no accounts or server
- Must run in Expo Go until the Apple Developer membership is approved
- Out of scope: Apple Watch, Siri

## 3. Navigation and style
- Bottom tabs: **PRs**, **Counter**, **Plates**
- Dark theme, orange accent `#FF7A1A`, dark text on orange
- Large touch targets (44 pt minimum), one-thumb use, as little typing as possible

## 4. PRs tab

### 4.1 Exercise list
- "New PR" button at the top; scrollable list below
- One item per exercise (all Back Squat rep counts live in one item)
- Each item shows the name and one headline score:

| Ranked by | Headline |
|---|---|
| Weight | Heaviest at any rep count, e.g. `315 lb × 1` |
| Time, grouped by distance | Most recent PR, e.g. `500 m · 1:34` |
| Time, ungrouped | Best time, e.g. `4:32` |
| Reps, calories, distance | Highest value |

- Order: most recently updated first **(proposed)**

### 4.2 Exercise screen
- Name, then the best for each group (rep count or distance)
- Full history below, newest first, with date, score and notes
- "New PR" button with the exercise filled in
- Tap an entry to edit or delete; confirm before deleting **(proposed)**

### 4.3 New PR form
| Field | Rules |
|---|---|
| Exercise | Required, free text, suggests past names |
| Measures | Chips: Weight, Reps, Time, Calories, Distance. At least one |
| Date | Defaults to today, editable |
| Notes | Optional |

- Only the chosen measures show fields; reps default to 1
- Remember each exercise's chosen measures
- Cancel and Save; Save is disabled until there is a name and a value
- Entries that are not bests are still saved

### 4.4 Ranking
- Each exercise is ranked by **one** measure, chosen when it is created
- Weight: heavier wins. Reps, calories, distance: more wins
- Time: the user picks faster or longer
- Grouping: weight-ranked exercises group by reps; time-ranked exercises with distances group by distance; others are ungrouped
- Optional single tiebreaker, e.g. time at the same weight
- Never add different units together into one score
- Names match ignoring case and extra spaces **(proposed)**

### 4.5 New best
- Show **"HELL YEA!"** when an entry beats the best in its group
- The first entry in a new group of an existing exercise also counts

## 5. Counter tab
A switch between two modes. Each keeps its own state until reset, including after closing the app. No history, no timer. The screen stays awake.

### 5.1 Tally
- One large count and a large `+N` button
- Step chips: 1, 5, 10, 25, Custom (whole number, 1 or more); remember the last step
- Undo reverses the last tap, even if the step has changed since
- Reset needs a second tap to confirm

### 5.2 Grid (digital whiteboard)
- Exercises as columns (short editable names such as `WB`, `HPC`), rounds as rows
- Start with 2 columns, add up to 4
- Tap any cell to select it and edit
- Keypad: digits, backspace, +1, +5, Next
- After selecting a cell, the first digit replaces its value; +1 and +5 add to it
- Next moves across, then starts a new round
- Totals per round, per exercise and overall
- Reset needs a second tap to confirm

## 6. Plates tab (lb only)

### 6.1 Manual
- Plates: 55, 45, 35, 25, 15, 10, 5, 2.5
- `+` and `−` add or remove one pair (one plate per side)
- Bar: 45 or 35 lb, remembered
- Total = bar + 2 × plates on one side
- Clear returns to the empty bar

### 6.2 Target weight
- Per side = (target − bar) ÷ 2
- Fill with the largest plate that fits, from 45 down. **Never use 55s** (the gym has only two)
- If not exact, show the closest weight below and say so
- If the target is below the bar weight, say so

| Target | Bar | Per side | Result |
|---|---|---|---|
| 135 | 45 | 45 | 135 |
| 185 | 45 | 45, 25 | 185 |
| 225 | 45 | 45, 45 | 225 |
| 315 | 45 | 45, 45, 45 | 315 |
| 227 | 45 | 45, 45 | 225 (closest below) |
| 135 | 35 | 45, 5 | 135 |

### 6.3 Barbell diagram
- Plates on both ends, mirrored, heaviest nearest the middle
- Fixed-length centre shaft; plates stack outward along the sleeves
- If too wide, scale the whole diagram evenly. Never shrink only the shaft

## 7. Data (suggested shape)
- `exercises`: name, ranking measure, time direction, tiebreaker, last measures used
- `entries`: exercise, date, weight, reps, time, calories, distance, notes
- Bests are calculated from entries, not stored
- Counter state and bar choice are saved locally
- SQLite with versioned migrations; updates must never lose data

## 8. Engineering
- TypeScript strict, ESLint, Prettier, Jest
- GitHub Actions: lint, type check and tests on every pull request
- Expo Router; one folder per feature; logic separate from screens
- Unit tests for ranking, plate math and migrations
- One issue per branch and pull request; Claude never merges
- Ask before adding a dependency
- Track work in GitHub Issues with a "v1" milestone

### 8.1 Working in small increments (put these rules in CLAUDE.md)
- **Never build the whole app, or a whole feature, in one go**
- One issue per session: start a fresh session for the next one
- Each issue is one small, testable change with its own acceptance criteria. If it covers more than one behaviour or screen, split it first
- Before coding, post a short plan and wait for approval
- Stay within the issue. Log anything else you notice as a new issue
- When the pull request is open, **stop**. Do not start the next issue
- If a session gets long before the work is done, record what is done and what is left on the issue, then stop
- Each issue must make sense to a new session from the issue, SPEC.md and CLAUDE.md alone

## 9. Done means
- [ ] A PR can be added, edited and deleted, and survives restarting the app
- [ ] Each exercise ranks correctly, including faster vs. longer times
- [ ] "HELL YEA!" appears only for a new best
- [ ] Both counter modes keep their state after closing the app
- [ ] Every row in the plate table (6.2) passes as a test
- [ ] Everything works with no connection once installed

## 10. Build order
1. Project setup, tooling and CI
2. Plates (small and self-contained)
3. PRs
4. Counter

## 11. Later
Settings screen (gear, top right), rename and merge exercises, backup and restore, kg.

## 12. Open questions
1. Distance units: metres and km only, or miles too?
2. Drizzle, or plain SQL?
3. Can a weight be entered in half pounds?
4. Are the **(proposed)** items right?
