# Up Up Up

A personal iPhone gym app with three tabs: PRs, Counter and Plates. Built with Expo (React Native, TypeScript). Offline, no accounts, no server.

## Read first
1. The GitHub issue you were given. If you weren't given one, ask which; don't pick one yourself
2. `SPEC.md`: the source of truth for behaviour
3. `design/README.md` and the PNG for the screen you are building

If a mockup conflicts with SPEC.md, follow SPEC.md and tell Rob. If the issue conflicts with SPEC.md, or SPEC.md doesn't cover something, ask. When Rob decides something new, update SPEC.md in the same pull request.

## Who you are working with
Rob is a backend developer (Rails, FastAPI), new to Expo and React Native. Briefly explain choices specific to them.

Rob does everything from a phone: no Mac, no Xcode, no local terminal. Never give steps that need one. Keep messages short.

## Working in small increments
- **Never build the whole app, or a whole feature, in one go**
- One issue per developer agent. Rob says which features or issues to start; independent features can run at the same time
- Each issue is one small, testable change with its own acceptance criteria. If it covers more than one behaviour or screen, split it first
- Follow the workflow below for every issue
- Stay within the issue. Log anything else you notice as a new issue
- When the feature or issue Rob started is finished, **stop**. Do not start anything else
- If a session gets long before the work is done, record what is done and what is left on the issue, then stop
- Each issue must make sense to a new session from the issue, SPEC.md and CLAUDE.md alone

## Feature branches
Related issues are collected on a feature branch, so Rob tries one whole feature at a time:

| Branch | Issues | Starts |
|---|---|---|
| `feature/plates` | #8 to #11 | any time |
| `feature/tally` | #28 to #32 | any time |
| `feature/grid` | #34 to #39 | after Tally is in `main` |
| `feature/prs-list` | #15 to #21 | any time |
| `feature/prs-exercise` | #22 to #27 | after the PR list is in `main` |

- Work a feature's issues one at a time, in an order that respects their `Needs` lines
- Each issue gets its own branch from the feature branch and its own pull request **into the feature branch**
- After the first merge, open a draft pull request from the feature branch into `main`. Keep its description up to date: a `Closes #N` line for every finished issue, and what to try on the phone, step by step. Its preview is what Rob tries. Mark it ready when the feature is finished
- When something is merged into `main`, merge `main` into every open feature branch and run the checks
- An issue that belongs to no feature, such as a fix or a workflow change, gets a pull request straight into `main`

## Workflow for each issue
The main session runs these agents:
1. A developer agent writes a short plan
2. A second agent reviews the plan. The developer revises it until the reviewer approves
3. The developer builds it and opens the pull request
4. A new agent on the Opus model reviews the pull request and posts its comments on it
5. The developer fixes what the comments raise
6. The reviewer checks the fixes and comments that it approves. All agents share one GitHub account, so approval is a comment
7. In a feature: once the reviewer has approved and the checks pass, the developer squash merges into the feature branch. Into `main`: Rob tries it and merges

Rob doesn't approve plans. Still ask Rob about gaps or conflicts in SPEC.md, new dependencies, and anything that needs Rob's accounts or settings.

## Git and pull requests
- One branch and one pull request per issue. Put `Closes #N` in the description
- Agents merge only into feature branches. Rob reviews and merges every pull request into `main`. **Never merge into `main`, and never push to it**
- Say in the pull request what to try on the phone, step by step
- New issues go in the "v1" milestone, with context, acceptance criteria and out of scope

## Technical rules
- **Must run in Expo Go.** Use only libraries included in Expo Go: no custom native code, no config plugin that needs a build
- Expo Go from the App Store runs only the latest Expo SDK (58 in December 2026). Don't upgrade the SDK inside another issue
- `overrides` in `package.json` pins packages that `expo-router` pulls in to the SDK's versions. An SDK upgrade must move them to match `node_modules/expo/bundledNativeModules.json`
- Install packages with `npx expo install <name>`, which picks the version that matches the SDK
- **Ask before adding any dependency** that isn't listed below
- TypeScript strict. No `any`
- Data is SQLite with plain SQL, no ORM
- Migrations are numbered and run at startup. Never edit or remove one that has been merged; add a new one. An update must never lose data
- Bests are always calculated from entries, never stored
- Store weights, times and distances as plain numbers and format them only for display
- The repository is public. Never commit tokens or personal data

### Agreed dependencies
| Package | For |
|---|---|
| `expo-router` and what it needs | Screens and tabs. Files in `src/app/` become routes |
| `expo-status-bar` | Light status bar text on the dark background |
| `expo-updates` | Previews |
| `expo-sqlite` | PR data. Its `expo-sqlite/kv-store` saves small things: bar choice, counter state |
| `expo-haptics` | Vibration |
| `expo-keep-awake` | Screen stays awake on Counter |
| `@react-native-community/datetimepicker` | iPhone date picker |
| `jest-expo`, `@testing-library/react-native`, `eslint-config-expo`, `prettier` | Development only |
| `@types/node` | Development only: types for `node:sqlite`, which the database tests use (#12) |
| `jest`, `test-renderer`, `@react-native/jest-preset`, `eslint`, `typescript`, `@types/react`, `@types/jest` | Development only: required by the tools above |

## Code layout
```
src/app/              routes only: thin files that show a feature's screen
src/features/prs/     one folder per feature: screens, components, logic, SQL
src/features/counter/
src/features/plates/
src/ui/               shared buttons, chips, colors and sizes
src/db/               database connection and migrations
```
- Keep logic in plain TypeScript files that import nothing from React, with tests beside them (`plateMath.ts`, `plateMath.test.ts`)
- Features don't import from each other. Shared code goes in `src/ui/` or `src/db/`
- Use colors and sizes from `src/ui/`; never type a hex color in a screen
- Touch targets are at least 44 × 44 pt

## Checks
These names are set up by the first issues. Run them all before opening a pull request, and report failures honestly:
```
npm run lint
npm run typecheck
npm test
```
An issue that adds or changes a screen also adds or updates a screen test: render it with `renderRouter` from `expo-router/testing-library`, tap and type as a user would, and check what appears (see `src/ui/tabs.test.tsx`). These run without a phone, so they don't catch layout, color or iOS-only problems.

You can't see the app on an iPhone. Say what you tested and what Rob still needs to try.

## Previews
Each pull request gets a comment with a link that opens it in Expo Go. Merging to `main` publishes the everyday version. Both use the `EXPO_TOKEN` GitHub Actions secret. Never ask Rob to paste it into chat.
