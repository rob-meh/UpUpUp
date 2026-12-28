# Up Up Up: Requirements (v1)

This is the source of truth. Everything here is decided unless a section says otherwise.

## 1. Purpose
A personal iPhone app for the gym: track PRs, count workout rounds and reps, and do barbell math. Named after what people yell at someone mid-lift. It will grow, so new features must be easy to add.

## 2. Constraints
- Built with Expo (React Native, TypeScript), developed entirely from a phone with Claude Code
- iPhone only; data stored on the device; works offline; no accounts or server
- Must run in Expo Go, which previews and the everyday development version use
- The real app is installed from TestFlight (2.2)
- Out of scope: Apple Watch, Siri

### 2.1 Living with Expo Go
- The App Store version of Expo Go runs only the latest Expo SDK (58 in December 2026). When a new SDK comes out, the project must be upgraded or it stops opening
- Every pull request publishes a preview that opens in Expo Go. Merging to `main` publishes the everyday version, once the checks pass. The README has its `exp://` address, to copy into Safari
- The preview comment on a pull request has a link to the preview's page on expo.dev, a QR code, and the `exp://` address as text to copy. Pull requests from forks get no preview
- Expo Go may need a connection to open the app, so offline use can only be fully tested in a real build
- PRs logged in Expo Go are **test data**. They will not carry over to the real app

### 2.2 The real app (TestFlight)
- A GitHub Actions workflow, **TestFlight**, started by hand, builds the iOS app from `main` and uploads it to TestFlight. No step needs a computer
- Name **Up Up Up**, bundle identifier `com.partydadindustries.upupup`, icon `assets/icon.png`
- **No over-the-air updates.** A change reaches the real app only in a new build, installed from TestFlight
- A TestFlight build expires after 90 days. Run the workflow again before then, and install the new build over the old one
- **Don't delete the app:** that deletes its data, and there is no backup yet (11)
- Entries logged in Expo Go don't carry over
- The signing key is a secret in the `testflight` GitHub environment, which only `main` can use

## 3. Navigation and style
- Bottom tabs: **PRs**, **Counter**, **Plates**
- Dark theme, orange accent `#FF7A1A`, dark text on orange
- Large touch targets (44 pt minimum), one-thumb use, as little typing as possible
- Main (orange) buttons are keys in a dark frame. A key drops on touch-down, quickly and without bouncing, with a heavy vibration. Nothing vibrates on release. Sliding the finger off cancels. Disabled buttons don't move or vibrate
- The app ignores the iPhone's Reduce Motion setting: it never reads it, and everything animates the same with it on. Screen transitions that iOS changes by itself are left to iOS

## 4. PRs tab

### 4.1 Exercise list
- "New PR" button at the top; scrollable list below
- One item per exercise (all Back Squat rep counts live in one item)
- Each item shows the name and one headline score:

| Ranked by | Headline |
|---|---|
| Weight | Heaviest at any rep count, always with the reps, e.g. `315 lb × 1` |
| Time, grouped by distance | Of the current bests, the one with the latest date, e.g. `500 m · 1:34` |
| Time, ungrouped | Best time, e.g. `4:32` |
| Reps, calories, distance | Highest value |

- Order: most recently updated first. "Updated" means when an entry was last saved, not the entry's date
- Heaviest weight shared by several rep counts: show the most reps
- Grouped by distance, and several current bests share the latest date: show the one saved last

### 4.2 Exercise screen
- Name, then the best for each group (rep count or distance): every group, three to a row, lowest first
- A "Ranked by" line. Tap it to change the ranking (4.4)
- Full history below, newest first, with date, score and notes
- "New PR" button with the exercise filled in
- Tap an entry to edit it, using the New PR form filled in, with a Delete button. The exercise can't be changed
- Confirm before deleting. Deleting an exercise's last entry also removes the exercise, and the confirmation says so. This is the only way to delete an exercise in v1

### 4.3 New PR form
| Field | Rules |
|---|---|
| Exercise | Required, free text, suggests past names |
| Measures | Chips: Weight, Reps, Time, Calories, Distance. At least one |
| Ranked by | New exercises only: one line under the chips, tap to change (4.4) |
| Date | Defaults to today, editable, never in the future |
| Notes | Optional |

- Only the chosen measures show fields
- The measure the exercise is ranked by is required: its chip stays on, and Save is disabled until it is filled in
- For a new exercise, the default ranking doesn't lock its chip: it can be turned off, and the ranking follows the chips. A picked ranking locks its chip, also across name changes. To turn that chip off, pick another measure first; there is no going back to the default
- Other measures are optional; a blank one is not saved (reps are never blank while Weight is on)
- Any entry with a weight has reps, whatever the exercise is ranked by. When Weight is on, Reps is on too, filled in, starting at 1 and never blank
- The form opens with Weight and Reps on
- Turning Weight off also turns off the Reps it turned on. Reps turned on by hand stays on
- If Weight is on but left blank, the automatic 1 rep is not saved, unless the exercise is ranked by reps
- Exercise suggestions appear once you start typing, match anywhere in the name, list the most recently saved first, and show at most 4
- Remember each exercise's chosen measures. When the name is a known exercise's, typed or picked from the suggestions, its last used measures replace the ones that were on. A measure with a value already typed stays on, and can still be turned off. A measure you typed in and then turned off stays off when the name changes, unless the exercise is ranked by it. Remembered Reps with Weight counts as the Reps that Weight turned on
- Cancel and Save; Save is disabled until there is a name and the ranked measure
- Saving a new entry, wherever the form was opened from, opens the screen of the exercise it was saved to. Back from there goes to the exercise list
- When editing an entry, the chips on are the measures it has values for. Turning a chip off removes that value on Save, without confirmation
- Editing an entry doesn't change the measures remembered for the next New PR
- An entry dated after today, because the phone has since moved west, keeps its date when edited
- Entries that are not bests are still saved

Entering values:
- **Decimals:** in weight and distance a comma counts as the decimal point (`187,5` is 187.5), never as a thousands separator, so `1,000` is not accepted
- **Weight:** lb, up to one decimal place. Show whole numbers without a decimal (`315`, `187.5`). Zero is not allowed
- **Time:** type digits only and they fill in from the right: `432` → `4:32`, `10500` → `1:05:00`. Whole seconds. Zero and impossible times are not allowed: seconds over 59 (`4:75`), or minutes over 59 when there are hours (`1:75:00`)
- **Reps and calories:** whole numbers. Zero is not allowed
- **Distance:** metres, km or miles, up to two decimal places. Zero is not allowed. Show the unit that was typed. The unit starts on metres. The same length in different metric units is one distance (1 km = 1000 m); 1 mile and 1600 m are different

### 4.4 Ranking
- Each exercise is ranked by **one** measure. When it is created, the form picks a default from the chosen measures:

| Measures on | Ranked by |
|---|---|
| Weight (with anything else) | Weight |
| Time, no weight | Time, faster wins |
| Reps, calories or distance only | The first one turned on |

- Weight: heavier wins. Reps, calories, distance: more wins
- Time: faster wins unless the user picks longer
- On the New PR form, the "Ranked by" line lists the measures that are on, with both faster and longer for time. With nothing on there is no line. A pick is kept while the typed name passes through a known exercise's, which shows no line
- The ranking can be changed later from the exercise screen, but only to a measure that every entry has. Bests update straight away and no data is lost
- Grouping: weight-ranked exercises group by reps; time-ranked exercises with distances group by distance, and entries without one go in a "No distance" group; others are ungrouped
- The "No distance" group goes last
- A distance group that mixes units (1 km and 1000 m) is labelled with the best entry's unit
- Equal bests: the earliest date counts, then the earliest saved
- Never add different units together into one score
- Names match ignoring case and extra spaces. The spelling typed first is the one shown

### 4.5 New best
- Show **"HELL YEA!"** when a new entry beats the best in its group. Matching the best does not count
- The first entry in a new group of an existing exercise also counts
- Never for the first entry of a new exercise, and never for an edit
- A backdated entry counts if it beats every entry in its group, whatever their dates
- Full-screen steel diamond plate with big white-hot text, outlined in black, and a vibration. It goes away after about 2 seconds or on a tap, and lands on the exercise screen
- Taps in the first 0.5 seconds are ignored, so a double tap on Save doesn't skip it
- The text pops in
- Realistic fire blasts up from the bottom of the screen, behind the text, with embers, and flickers intensely until it goes away. It never delays a tap or the exercise screen

## 5. Counter tab
A switch between two modes. Each keeps its own state until reset, including after closing the app, and the tab reopens in the mode last used. No history, no timer. The screen stays awake only while this tab is open.

Reset needs a second tap to confirm, in both modes. After the first tap the button reads "Tap to confirm" for 3 seconds. Tapping anything else cancels it.

### 5.1 Tally
- One large count and a large `+N` button
- Step chips: 1, 5, 10, 25, Custom (whole number, 1 to 999); remember the last step
- Custom opens a number field in place of the count, with a Done button. An empty or invalid entry keeps the previous step
- The chip always reads "Custom": it does not remember the last custom number
- Undo reverses the last tap, even if the step has changed since. It can be repeated back to zero, and still works after closing the app

### 5.2 Grid (digital whiteboard)
- Exercises as columns (short editable names such as `WB`, `HPC`), rounds as rows
- Start with 2 columns, 1 round and the first cell selected. `+` adds more columns, with no limit. The minimum is 1
- New columns have a blank name with a grey hint (`Ex 1`, `Ex 2`)
- Tap a name to edit it with the phone keyboard, which starts in all caps
- Press and hold a name to remove its column, after confirming. Its numbers are dropped. If the selected cell was in it, the column that takes its place is selected, or the one before it if it was last. The phone vibrates lightly as the finger lands on a name, and heavily, like a click, as the confirm opens; with only one column there is just the first vibration
- Press and hold a round number to remove the round, after confirming. Its numbers are dropped, and later rounds move up and renumber. The selected cell stays selected; if it was in the removed round, the same column in the round that takes its place is selected, or in the one before it if it was last. Removing doesn't scroll to the selection. The phone vibrates as for a column name; the only round can't be removed, and holding it gives just the first vibration
- Up to 4 columns fit on screen. With 5 or more, columns keep the 4-column width and scroll sideways, while round numbers and round totals stay fixed. Next scrolls to the selected cell. When `+` adds a column off screen, the Grid scrolls sideways to show it; the selection doesn't change
- Tap any cell to select it and edit. Cells hold 0 to 999. A digit that would take a cell over 999 is ignored; +1 and +5 stop at 999
- An empty cell stays blank, including after erasing it, and counts as 0 in totals
- Keypad: digits, backspace, +1, +5, Next
- After selecting a cell, the first digit replaces its value; +1 and +5 add to it. A digit typed after +1, +5 or backspace is appended
- Backspace deletes the last digit, including right after selecting a cell
- Next moves across, then starts a new round
- Totals per round, per exercise and overall
- Reset clears the numbers and goes back to round 1, but keeps the columns and names

## 6. Plates tab (lb only)

### 6.1 Manual
- Plates: 55, 45, 35, 25, 15, 10, 5, 2.5
- `+` and `−` add or remove one pair (one plate per side), from 0 to 10 of each plate per side
- Bar: 45 or 35 lb, remembered
- Total = bar + 2 × plates on one side
- Clear returns to the empty bar and empties the target
- Loaded plates are not kept after closing the app

### 6.2 Target weight
- Per side = (target − bar) ÷ 2
- Fill with the largest plate that fits, from 45 down. **Never use 55s** (the gym has only two)
- If not exact, show the closest weight below and say so: "Closest below: 225 lb"
- If the target is below the bar weight, say so and show the empty bar: "Below the 45 lb bar" (naming the current bar)
- Targets go up to 1,000 lb, with up to one decimal place. Above that, show the empty bar and say "More than the bar can hold"
- A comma works as the decimal point
- Erasing the target box keeps the current plates
- VoiceOver reads the message once typing pauses, not at every keystroke

| Target | Bar | Per side | Result |
|---|---|---|---|
| 135 | 45 | 45 | 135 |
| 185 | 45 | 45, 25 | 185 |
| 225 | 45 | 45, 45 | 225 |
| 315 | 45 | 45, 45, 45 | 315 |
| 227 | 45 | 45, 45 | 225 (closest below) |
| 135 | 35 | 45, 5 | 135 |

Using both together:
- Typing a target loads the plates as you type, replacing what was there
- Deleting the target one digit at a time ends with the plates that were loaded before deleting. On the way, a number at or above the bar loads as usual (so a typo can be corrected); below the bar or empty, the heaviest load since deleting began shows, with no message
- `+` and `−` adjust that load and empty the target box
- Switching bars recalculates if there is a target. Otherwise the plates stay and the total changes

### 6.3 Barbell diagram
- Plates on both ends, mirrored, heaviest nearest the middle
- Fixed-length centre shaft; plates stack outward along the sleeves
- If too wide, scale the whole diagram evenly. Never shrink only the shaft

## 7. Data (suggested shape)
- `exercises`: name, ranking measure, time direction, last measures used
- `entries`: exercise, date, weight, reps, time, calories, distance, distance unit, notes, last saved
- Bests are calculated from entries, not stored
- Counter state and bar choice are saved locally
- SQLite with plain SQL (`expo-sqlite`, no ORM) and versioned migrations; updates must never lose data
- An older version of the app that finds a newer database carries on and leaves it untouched
- If a migration fails at startup, the app stops with an error and the data stays as it was

## 8. Engineering
- TypeScript strict, ESLint, Prettier, Jest
- GitHub Actions: lint, type check and tests on every pull request
- GitHub Actions: publish an Expo Go preview of every pull request, and of `main` on merge
- GitHub Actions: build and upload to TestFlight by hand (2.2); pull requests that could break that build compile it, unsigned
- Expo Router; one folder per feature; logic separate from screens
- Unit tests for ranking, plate math and migrations
- How work is planned, reviewed and merged, and when to ask: see [CLAUDE.md](CLAUDE.md)

## 9. Done means
- [x] A PR can be added, edited and deleted, and survives restarting the app
- [x] Each exercise ranks correctly, including faster vs. longer times
- [x] "HELL YEA!" appears only for a new best
- [x] Both counter modes keep their state after closing the app
- [x] Every row in the plate table (6.2) passes as a test
- [ ] Everything works with no connection once installed (not ticked: needs a real build to test fully, see 2.1)

## 10. Build order
1. Project setup, tooling, CI and previews
2. Plates (small and self-contained)
3. PRs
4. Counter

## 11. Later
1. Backup and restore
2. Tiebreaker for equal scores, e.g. time at the same weight
3. Settings screen (gear, top right)
4. Rename, merge and delete exercises
5. kg
