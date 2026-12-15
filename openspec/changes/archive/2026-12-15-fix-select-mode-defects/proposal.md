# Proposal

## Why

Select mode turns a field into a `<select>`: one value, chosen from the list. Fifteen marks record that it loses the focus, cannot be left with Tab, throws, does not open its list, or changes its value where it must not. Most of them are the #1322 family (decisions 33 and 53 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`): once a field holds a value, its input is `display: none` (`src/tagify.css`, `.tagify--select .tagify__tag + .tagify__input`), and code that moves the focus to that input, or keeps it there, leaves it on `<body>`. The others are #1437 (decision 27), decision 18 (a selection is not an edit), decision 40 (`userInput: false`) and #880.

They are eight causes, not one. Each has its own place in the code and its own patch, and the patches are independent enough to be reviewed one by one; they share a pull request because they share the tests and the area (`design.md`, "The causes").

## What Changes

| # | Patch (`reference/`) | Defect | Marks removed |
|---|---|---|---|
| 0 | `00-frame-test-waits-for-the-list.patch` | The test "Backspace while the frame of the field has the focus … in select mode" presses Backspace before the list listens, and fails now and then (once on CI in WebKit) | 0 |
| 1 | `01-empty-field-click.patch` | A click in an empty select field, within 500 ms of its focus, throws `Cannot read properties of undefined (reading 'closest')` (#1437) | 2 |
| 2 | `02-focus-after-a-choice.patch` | After a value is chosen (click or Enter) or removed with ×, the focus is on `<body>` (#1322, decisions 33 and 53); with `userInput: false` a click on the value does not open the list | 4 (5 tests) |
| 3 | `03-tab-after-typed-text.patch` | Tab after typed text selects it, but the focus drops to `<body>` (#725), or with `enforceWhitelist` stays in the input (#903) | 2 |
| 4 | `04-tab-from-the-edited-value.patch` | Tab in the value's text (after a click on it) drops the focus to `<body>` and leaves the list open (decision 33) | 1 |
| 5 | `05-tab-reaches-only-the-focused-field.patch` | Through three select fields, Tab and Shift+Tab 50 ms apart: the last Shift+Tab stays in the middle field (#1431) | 1 |
| 6 | `06-no-removal-without-user-input.patch` | With `userInput: false`, Backspace removes the value (decision 40) | 1 |
| 7 | `07-enforced-value-is-not-typed.patch` | With `enforceWhitelist`, the value's text can be typed into (also from an Android keyboard, a cut, a drop or a paste), and Backspace deletes one character instead of the value (#880) | 2 |
| 8 | `08-a-selection-is-not-an-edit.patch` | Choosing another option fires `edit:start`, `edit:beforeUpdate` and `edit:updated` (decision 18) | 2 |
| 9 | `09-remove-a-dead-statement.patch` | `input.set()` holds the statement `this.dropdown.hide.bind(this)`, which does nothing | 0 |

The 15 marks are all 14 of `tests/select-mode.spec.js` and one of `tests/focus.spec.js`; the full list, by patch, is in `tasks.md`. The marks of `tests/*.spec.js` go from 54 to 39. No assertion changes. Two tests get a wait they lacked (patches 00 and 06, `design.md`). Patch 00, which changes only a test and one line of a skill, is applied first: it fixes a flaky test that every later run of the plan contains.

Patch 08 changes `README.md` (the row of `edit:start` in the events table) and one paragraph of `tagify-internals`.

**Can a correct program observe the difference?** Yes:

- Patches 1 to 7: as fixes. The focus stays in the field or moves to the next one, as a `<select>` does; nothing throws; a value that the settings say the keyboard cannot change is not changed. One side effect of patch 3 is observable: in select mode with `addTagOnBlur: false` (or `'blur'` left out of `addTagOn`), Tab no longer selects typed text; it used to select it and lose the focus. The maintainer accepted it on 2026-12-13 (Open Questions, 3 of `design.md`); it has its release-notes line.
- Patch 8 is a **breaking change**: in select mode, choosing another option no longer fires `edit:start`, `edit:beforeUpdate` or `edit:updated`; it fires `add`, as choosing a value in an empty field always did. A page that listens to the edit events of a select field to learn its new value must listen to `add` or `change`. Confirmed by the maintainer on 2026-12-13; release-notes line in `design.md`, "Release notes".

## Capabilities

### New Capabilities

- `select-mode`: where the focus goes in select mode, what Tab, Backspace and a click do there, and which events a choice fires.

### Modified Capabilities

None.

## Impact

- **Source**: `src/parts/events.js`, `src/parts/suggestions.js`, `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **Tests**: `tests/select-mode.spec.js` (14 marks removed, two waits added; three tests added and one line added to a test, after a review of the plan on 2026-12-13: the focus after a choice with `userInput: false`, text reaching an enforced value without a key press, a paste into it, and `add` on a replaced value), `tests/focus.spec.js` (1 mark removed).
- **README**: one sentence in the row of `edit:start` (patch 08).
- **Skills**: patch 08 corrects the select-mode paragraph of `.agents/skills/tagify-internals/SKILL.md`; patch 00 removes the flaky test from `.agents/skills/tagify-ci-and-prs/SKILL.md`.
- **Records**: rows in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`; the known flaky test leaves the list in `.agents/skills/tagify-ci-and-prs/SKILL.md`.
- **Depends on** nothing open. The open changes `fix-keyboard-follow-ups` and `fix-select-mode-delimited-option` are merged into `next` and only wait for their archive; this change was built on `origin/next` `652d542`, which holds both, and its plan was rebased on `20f5f09`, which only adds `.claude/skills`.
