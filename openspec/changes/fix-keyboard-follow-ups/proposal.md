# Proposal

## Why

The changes `fix-dropdown-defects` (#1543) and `fix-keyboard-and-focus-defects` (#1544) left four keyboard gaps, each recorded there and decided by the maintainer as a follow-up:

- with `a11y.focusableTags`, Enter or Space on a focused × removes the tag but leaves the focus on the × that fades out, then on `<body>`, where Backspace or Delete on the same × move it to the next tag or the input (open question 5 of `fix-keyboard-and-focus-defects`; finding 1 of the review of #1544);
- ArrowRight in text typed between two tags moves the input past the next tag: Chromium turns the text into a tag, Firefox and WebKit move the input with the caret at the start of the text. ArrowLeft has had the guard since #1544 (open question 1 and cause 2 of `fix-keyboard-and-focus-defects`; finding 3 of the review of #1544);
- in the open suggestions list, Shift+Tab is handled as Tab: it completes the typed text, or with `autoComplete.tabKey: false` adds the highlighted suggestion, and the focus stays (open question 10 of `fix-dropdown-defects`, finding 4 of the review of #1543);
- the twin of #910 in the open list: in Firefox the Backspace that deletes the last typed character also removes the last tag, because the list reads the input's text inside the `beforeKeyDown` callback, after the key's own action (open question 4 of `fix-keyboard-and-focus-defects`, "Overlap").

No test carries a mark for any of them: each gets a new test, red before its fix.

They are four causes, each of one to five lines of `src/`. As in the two changes they follow, they are planned as one change and one pull request with one commit per cause, so that each can be read and reverted on its own.

## What Changes

One commit per cause, each with its new tests:

| # | Defect | Source | Tests |
|---|---|---|---|
| 1 | Enter or Space on a focused × leaves the focus on `<body>` | `onWindowKeyDown` (`src/parts/events.js`) focuses the next tag, or the input, after Enter or Space on a ×, as it does after Backspace | 2 rows of the table of keys on a focused tag change their expected focus from "not checked" to the tag `c`; 2 tests added (the × of the last tag) |
| 2 | ArrowRight in typed text moves the input past the next tag | `onKeydown` (`src/parts/events.js`) moves the input only while it is empty, as for ArrowLeft | 1 test added |
| 3 | Shift+Tab in the open list completes or chooses the suggestion | `onKeyDown` of the list (`src/parts/suggestions.js`) gives Shift+Tab back to the browser, in its early `preventDefault()` and in its `Tab` case | 3 tests added |
| 4 | Firefox: in the open list, the Backspace that deletes the last character also removes a tag | `onKeyDown` of the list reads the input's text when the key is pressed, not in the hook's promise callback | 1 test added |

No mark is removed and none is added; no assertion of an existing test changes, except the two rows of group 1, whose focus column was `null` ("not checked here; after Enter or Space on a × the focus is left on the × that fades out") and every row of that table, which now also checks that no `edit:start` fired.

**Can a correct program observe the difference?** Yes, for each:

- 1: after Enter or Space on a focused ×, the focus is on the next tag or the input instead of `<body>`.
- 2: ArrowRight no longer moves an input that holds text; the README rows of `allowCaretBetweenTags` and `autoComplete.rightKey` say so (patch 02).
- 3: Shift+Tab in an open list with typed text moves the focus backwards; the typed text is then added as a tag by the blur, as Tab does with no suggestion highlighted (decision 4). The README row of `autoComplete.tabKey` says so (patch 03). See `design.md`, "Open Questions", 1.
- 4: in Firefox, Backspace in an open list deletes the last typed character without removing a tag.

Each makes Tagify do what the two changes it follows decided; none is a breaking change. The release-notes lines are in `design.md`, decision 4; the maintainer confirms them (task 6.2).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus` (of `fix-keyboard-and-focus-defects`, not archived yet): where the focus goes after Enter or Space on a ×, and ArrowRight in typed text.
- `suggestions-list`: Shift+Tab and Backspace in the open list.

## Impact

- **Source**: `src/parts/events.js` (patches 01, 02), `src/parts/suggestions.js` (patches 03, 04); `dist/` is rebuilt at the next release as usual.
- **Tests**: `tests/keyboard.spec.js` (patches 01, 02), `tests/dropdown.spec.js` (patch 03), `tests/remove-tags.spec.js` (patch 04). No title that `openspec/changes/archive/2026-12-05-overhaul-test-suite/written/` quotes changes.
- **README**: the rows of `a11y.focusableTags` (patch 01), `allowCaretBetweenTags` and `autoComplete.rightKey` (patch 02), `autoComplete.tabKey` (patch 03).
- **Records**: four rows in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.
- **Depends on** nothing open: both changes it follows are merged into `next`. `fix-keyboard-and-focus-defects` is not archived yet; its archive pull request and this change touch different files.
