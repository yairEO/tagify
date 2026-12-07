# Proposal

## Why

Six tests carry an expected-failure mark for a defect of the suggestions list, confirmed by the maintainer: the suggestion `0` of a whitelist of numbers adds no tag (#1363, twice), a string item that holds a comma becomes one tag when it is chosen after typing (#208), `autoComplete.tabKey: false` changes nothing, Tab with nothing typed copies the first suggestion into the input instead of leaving the field (#1480, #293), and the right arrow key does not complete the suggested text with the default settings. The intended behaviour is in decisions 1, 2, 3 and 10 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and in the rows of `scenarios.md` there that `design.md` names.

They are five causes, each of 2 to 10 lines of source. As in `fix-event-and-api-defects`, they are planned as one change and one pull request with one commit per cause, so that each can be read and reverted on its own.

## What Changes

One commit per cause, each with the removal of its marks:

| # | Defect | Source | Marks removed |
|---|---|---|---|
| 1 | The suggestion `0` of a whitelist of numbers fires `dropdown:select` and adds no tag (decision 10, #1363) | `selectOption` tests the item with `== null` instead of `!`, and adds it with `??` instead of `\|\|` | 2 |
| 2 | A string item with a comma, chosen after typing, becomes one tag (#208) | `selectOption` adds a string item of the whitelist as the string, which the delimiters split, as it already does without typed text | 1 |
| 3 | `autoComplete.tabKey: false` is ignored: the first Tab always completes (decision 1) | the Tab case of the list's `onKeyDown` reads `tabKey`; with `false` it goes on to the Enter case. The default of `tabKey` becomes `true`, which is today's behaviour | 1 |
| 4 | Tab with nothing typed copies the first suggestion into the input and keeps the focus (decision 2, #1480, #293) | the Tab case completes or chooses only when text was typed | 1 |
| 5 | The right arrow key completes the suggested text only with `allowCaretBetweenTags: false` (decision 3) | the ArrowRight case gives the key back only when a tag follows the input or text follows the caret | 1 |

Six marks are removed, from six tests; in three tables the last failing row goes, and with it the column of the reason and the `test.fail` line (as `39f25ef` did). One test is added: "the right arrow key › with the caret inside the typed text, moves the caret and completes nothing" (`tests/dropdown.spec.js`), which pins the half of decision 3 that cause 5 could break. No assertion changes and no title changes.

Left out:

- The two marks of a list closed before it was drawn (rows deferred 1.6 and 1.7, `tests/dropdown.spec.js`, "a list closed before it was drawn"). The fix built for them (`hide()` also closing a list that `show()` has not drawn yet) made a passing test fail in WebKit, 40 runs of 40: "#1383 a click on the padding of an unfocused field shows the list". WebKit's focus sequence for that click hides the list before it is drawn, and the list appeared only because of the defect. Repairing both reaches into the focus handling (`onFocusBlur`), which the change for the keys and the focus is planning; see `design.md`, "Left out". The marks stay.
- The dead assignment in `filterListItems` (`this.state.dropdown.suggestions = exactMatchesList.concat(list)`, overwritten two lines later), left for this change by the review of #1537. No patch here touches `filterListItems`.

**Can a correct program observe the difference?** Yes, for 2, 3 and 5; 1 and 4 turn a choice that did nothing, and a Tab that kept the focus, into what the decisions say. Cause 3 is breaking: the default of `autoComplete.tabKey` changes from `false` to `true`, and a page that sets `tabKey: false` gets one Tab that adds the tag. The release-notes lines are in `design.md`, decision 4; the maintainer confirms them (task 7.2).

## Capabilities

### New Capabilities

- `suggestions-list`: how a suggestion is chosen with the mouse, Tab and the right arrow key in normal mode, for the cases of this change.

### Modified Capabilities

None.

## Impact

- **Source**: `src/parts/suggestions.js` and `src/parts/defaults.js`: 29 lines added and 12 removed; with the tests and the README, 56 added and 37 removed in 6 files. `dist/` is rebuilt at the next release as usual.
- **Tests**: 6 marks removed from `tests/dropdown.spec.js`, `tests/recipes.spec.js` and `tests/add-tags.spec.js`; one test added in `tests/dropdown.spec.js`.
- **README**: two rows of the Settings table. `autoComplete.tabKey`: the default becomes `true`, and the text says what `true` and `false` do (cause 3). `autoComplete.rightKey`: the right arrow key completes when the caret is at the end of the typed text (cause 5).
- **Records**: five rows in "Fixed since" of `decisions.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`.
- **Users**: see `design.md`, "What changes".
- **Depends on** nothing open. The change for the keys and the focus, planned at the same time, may also edit the list's `onKeyDown` in `src/parts/suggestions.js` (the rejection of `beforeKeyDown`); causes 3, 4 and 5 change the early `preventDefault()` of that function and its `ArrowRight` and `Tab` cases. Whichever is merged second is rebased on the other (`design.md`, "Risks").
