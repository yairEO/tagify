# Proposal

## Why

Nine tests in `tests/keyboard.spec.js`, `tests/focus.spec.js` and `tests/remove-tags.spec.js` carry an expected-failure mark for a defect of the keyboard or the focus in normal mode, confirmed by the maintainer:

- a `beforeKeyDown` hook that rejects a key while the suggestions list is open leaves an unhandled promise rejection in the page;
- ArrowLeft in text typed after the tags moves the input in front of the last tag: Chromium turns the text into a tag, Firefox and WebKit put the caret at its start;
- a tag typed while the input stands between two tags is shown there, but `tagify.value` and the original field hold it last;
- with `a11y.focusableTags`, Tab never reaches the second tag, Shift+Tab never leaves the field, and Enter on a focused × removes nothing: the × hands the focus to the input as soon as it gets it;
- a click on the padding of a field that does not have the focus focuses `<tags>` itself, and the typed text goes nowhere (decision 34, #1166);
- in Firefox, the Backspace that deletes the last typed character also removes the last tag (#910).

The intended behaviour is in decision 34 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` and in rows of `scenarios.md` there (named in `design.md`); the README row of `allowCaretBetweenTags` promises that "new tags can be added between existing ones".

They are six causes, each of one to five lines of `src/`. As in `fix-event-and-api-defects`, they are planned as one change and one pull request with one commit per cause, so that each can be read and reverted on its own.

## What Changes

One commit per cause, each with the removal of its marks:

| # | Defect | Source | Marks removed |
|---|---|---|---|
| 1 | A hook that rejects a key in the open list leaves an unhandled rejection | `onKeyDown` of the list (`src/parts/suggestions.js`) catches the rejection, as `onKeydown` of the input does | 1 (2 tests) |
| 2 | ArrowLeft in typed text moves the input between the tags | `onKeydown` (`src/parts/events.js`) moves the input only while it is empty | 1 |
| 3 | A tag added between two tags is last in `tagify.value` and in the field | `addTags` (`src/tagify.js`) rebuilds the value from the tag elements when the input has a tag after it | 1 |
| 4 | With `a11y.focusableTags`, a focused × hands the focus to the input | the input is focused on the click of the × (`onClickScope`), no longer when the × gets the focus (`onFocusBlur`) | 3 |
| 5 | Firefox: the Backspace that deletes the last character also removes a tag (#910) | `onKeydown` reads the input's text when the key is pressed, not in the hook's promise callback | 1 |
| 6 | A click on the padding of an unfocused field focuses `<tags>` itself (decision 34, #1166) | `onFocusBlur` hands the focus from `<tags>` on to the input, outside select and mix mode | 1, and two passing tests change (below) |

Eight marks are removed, from nine tests (the mark of 1 is in a loop of two). No test is added.

Cause 6 changes two passing tests that pin what decision 34 calls a defect: `#1309 focusing the border of the field and leaving it adds nothing` (`tests/add-tags.spec.js`) checks first that `<tags>` keeps the focus, and the normal-mode row of `Backspace while the frame of the field has the focus never reaches the original field` (`tests/select-mode.spec.js`) expects Backspace to do nothing, where the input now has the focus and removes the last tag. Both keep their subject, though the #1309 test would then no longer catch a return of its defect (`design.md`, cause 6). A passing test changes only by the maintainer's decision, so group 6 waits for that answer (`design.md`, "Open Questions", 2) and is the last patch, which can be dropped alone.

Left out, with the reasons in `design.md`: the mark of `#1064 #949 a click beside or below the field does not focus it` (`tests/focus.spec.js`, WebKit on Windows only). WebKit itself puts the caret into Tagify's input on a click on the page beside or below the field; Tagify runs no code before that focus, and the build that shows it is not one any user runs.

**Can a correct program observe the difference?** Yes, for 2, 3, 4 and 6:

- 2: ArrowLeft no longer moves an input that holds text; the README row of `allowCaretBetweenTags` says so (in patch 02).
- 3: `tagify.value`, the original field and the `index` of `add` follow the order of the tags on screen when a tag is added between two tags.
- 4: between the press and the release of the mouse on a ×, the focus is on the ×; the input gets it back on the click, as before. With `a11y.focusableTags`, Tab and Shift+Tab stop on each ×.
- 6: a click on the padding of an unfocused field fires `focus` once and puts the focus in the input, where it used to leave it on `<tags>`; `<tags>` focused from code hands the focus on to the input too.

1 and 5 turn an unhandled rejection and a lost tag into what the tests already expect. The release-notes lines are in `design.md`, decision 5; the maintainer confirms them (task 8.2). None is a breaking change.

## Capabilities

### New Capabilities

- `keyboard-and-focus`: what the keys and the clicks of this change do to the tags, the input and the focus in normal mode.

### Modified Capabilities

None.

## Impact

- **Source**: `src/tagify.js`, `src/parts/events.js`, `src/parts/suggestions.js`; `dist/` is rebuilt at the next release as usual.
- **Tests**: 8 marks removed from `tests/keyboard.spec.js`, `tests/focus.spec.js` and `tests/remove-tags.spec.js`; with group 6, one step of a test in `tests/add-tags.spec.js` and one row of a test in `tests/select-mode.spec.js` change.
- **README**: one sentence in the row of `allowCaretBetweenTags` (patch 02).
- **Skills**: one sentence of `.agents/skills/tagify-internals/SKILL.md` (patch 06).
- **Records**: six rows (five without group 6) in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.
- **Depends on** nothing open. `fix-validation-and-paste` (its guard of `setRangeAtStartEnd`) is on `next` and is not touched. The sibling change of the suggestions list also edits `src/parts/suggestions.js`; patch 01 adds one line at the end of the list's `onKeyDown` (`design.md`, "Overlap").
