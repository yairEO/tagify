# Proposal

## Why

`fix-select-mode-defects` (#1559) was merged into `next` on 2026-12-14. A second code review of the merged branch listed eight findings. Each was turned into a test of the intended behaviour and run in the three engines against `next` (`12c7782`); six failed for the reason the review gave:

| # | Finding | Red on `next` | Before #1559 (`20f5f09`) |
|---|---|---|---|
| 1 | With `enforceWhitelist`, Backspace on the value focused after a choice removes it and the focus drops to `<body>` | yes | not reachable: the focus was already lost after the choice |
| 2 | The same Backspace, with the list still open (`dropdown.closeOnSelect: false`), removes the value twice: `beforeRemoveTag` is asked twice | yes | not reachable |
| 3 | With `addTagOn: ['tab', 'enter']`, Tab after typed text leaves it unselected | yes | red too: the text was selected and the focus lost |
| 4 | `removeAllTags()` called in the same moment as `dropdown.show()`, after the list was hidden once, no longer puts the focus back in the input | yes | passes |
| 5 | With an asynchronous `suggestionClick` hook, a click on an item leaves the focus on the item | no: passes in the three engines | |
| 6 | Without `enforceWhitelist`, after a choice the text of the value has the focus but is not in edit mode: typing does not open or filter the list | yes | red too: the focus was lost |
| 7 | With `enforceWhitelist`, Delete in the edited text of the value does nothing, while Delete on the focused tag removes it | yes | |
| 8 | The README rows of `userInput` and `enforceWhitelist` say nothing of the select-mode behaviour #1559 gave them | | |

Findings 1 and 2 follow from R.1 of `fix-select-mode-defects` (after a choice the tag itself takes the focus). Finding 4 follows from its fix of #903. Finding 5 is dropped. Findings 3 and 6 are decisions for the maintainer (`design.md`, "Open Questions"); this change only documents 3.

## What Changes

| # | Source | Test |
|---|---|---|
| 1 | `onWindowKeyDown` (`src/parts/events.js`): in select mode, the input is focused once the removal is done, as after the × (#1322) | `#880 after a choice with Enter, … removes the whole value and leaves the focus in the field` (an assertion added, the title extended) |
| 2 | the list's `onKeyDown` (`src/parts/suggestions.js`): its Backspace case leaves a focused tag to `onWindowKeyDown` | `#880 with \`dropdown.closeOnSelect: false\`, Backspace after a choice with Enter removes the value once` |
| 4 | `removeAllTags()` (`src/tagify.js`): the `isConnected` check of #903 applies in select mode only | `removeAllTags() › called in the same moment as \`dropdown.show()\`, puts the focus back in the input` (`tests/api.spec.js`) |
| 7 | `onEditTagkeydown` (`src/parts/events.js`): Delete removes an enforced value, as Backspace does | `#880 Delete in the text of the value removes the whole value, as Backspace does` |
| 3, 8 | README rows of `enforceWhitelist`, `userInput` and `addTagOn` | |

No mark is added or removed.

**Can a correct program observe the difference?** Yes: after Backspace on an enforced select value focused after a choice, the input has the focus; with the list open, `beforeRemoveTag` and `remove` happen once; Delete in an enforced value removes it; `removeAllTags()` refocuses the input in that moment, as before #1559. None is a breaking change: each restores what #1559 meant to do, or what Tagify did before it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode` (of `fix-select-mode-defects`, merged, not archived yet): Backspace and Delete on an enforced value.

## Impact

- **Source**: `src/parts/events.js`, `src/parts/suggestions.js`, `src/tagify.js`. `dist/` is rebuilt at the next release.
- **Tests**: `tests/select-mode.spec.js`, `tests/api.spec.js`. No title that `openspec/changes/archive/2026-12-05-overhaul-test-suite/written/` quotes changes.
- **README**: the rows of `enforceWhitelist`, `userInput` and `addTagOn`.
- **Depends on** nothing open.
