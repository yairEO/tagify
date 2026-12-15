# Proposal

## Why

In select mode a field holds one value. When the user chooses a whitelist string that holds a delimiter, such as `'Paris, France'` with the default delimiter `,`, Tagify splits it and selects each part in turn, so the field ends with only the last part, `France`.

Without typed text this has been so since before the change `fix-dropdown-defects`. That change (#1543, merged on 2026-12-11, not yet released) made a whitelist string chosen after typing behave like one chosen without typed text (#208). In select mode that carried the defect to the typed path: on `origin/next` before #1543, typing `Par` and choosing `Paris, France` selected `Paris, France`; now it selects `France`. The plan of #1543 recorded the select-mode case as "reasoned from the code, not measured" (its `design.md`, open question 5), and the maintainer accepted it on that basis on 2026-12-08. A deep review of the merged #1543 measured it on 2026-12-11.

No test carries a mark for it: the defect is new to the suite. This change adds two tests (one per path) and fixes both paths.

## What Changes

| # | Defect | Source | Tests |
|---|---|---|---|
| 1 | In select mode, a whitelist string with a delimiter, chosen from the list with or without typed text, selects only its last part | `selectOption` in `src/parts/suggestions.js` already adds a whitelist string whole, as `{ value }`, when `enforceWhitelist` is on; it does so in select mode too | 2 added in `tests/select-mode.spec.js`, "a whitelist item that holds a comma" |

One condition changes on one line (`src/parts/suggestions.js` line 379 on `origin/next`), and its comment on line 375. No mark is removed, and no assertion or title of an existing test changes. Normal mode keeps the behaviour of #208 (one tag per part), and mix mode is not touched.

**Can a correct program observe the difference?** Yes, and only as a fix: in select mode the chosen string becomes the value instead of its last part. For users of the last release, only the path without typed text changes, since the typed path broke only on `next`. Not a breaking change. Release-notes line in `design.md`, "Release notes".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: the requirement "A string item becomes the same tags whether or not text was typed" gains its two exceptions: `enforceWhitelist` (decided in the review of #1543 and in the code since then, but missing from the spec) and select mode (this change).

## Impact

- **Source**: `src/parts/suggestions.js`, 2 lines changed. `dist/` is rebuilt at the next release as usual.
- **Tests**: `tests/select-mode.spec.js`, one `test.describe` with two tests (20 lines added).
- **README**: no change. It does not describe how a whitelist string with a delimiter is chosen in any mode.
- **Records**: one row in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.
- **Depends on** nothing open. The change `fix-keyboard-follow-ups`, planned in parallel, edits `onKeyDown` of the same file; this change edits only `selectOption` (line 379), 185 lines below the last of those edits (line 194). Both add a row at the end of "Fixed since" in `decisions.md`: whichever is merged second has a conflict of one line there to resolve.
