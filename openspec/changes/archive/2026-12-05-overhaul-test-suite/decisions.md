# Decisions on intended behaviour

Where the README, a reported issue and the code disagree, a test needs to know which is right. The maintainer decided the cases below on 2026-11-29. **These decisions override `README.md`, a row of `scenarios.md` and a scenario list in `tasks.md`** wherever they say something else (rule 5 of `tasks.md`).

"Today" is what the code does at commit `cab9bd2`; every "Today" in this file was run in the prototype, in Chromium, not only read. The last column says what happens to the test:

- **defect**: the test asserts the decided behaviour and starts with `test.fail(true, '<what happens today>')`.
- **pinned**: today's behaviour is the intended one; the test asserts it and passes.
- **no test**: the case is not supported; nothing asserts it.

## Keyboard and suggestions

| # | Situation | Today | Decided | Test |
|---|---|---|---|---|
| 1 | The user types `ap`, the list highlights `apple`, Tab is pressed | The first Tab completes the input text to `apple`; a second Tab adds the tag. `autoComplete.tabKey` changes nothing | Two Tabs is the default behaviour. `autoComplete.tabKey` selects it: `true` is two Tabs (complete, then add), `false` makes one Tab add the tag. The default value of `tabKey` therefore becomes `true` | pinned for the default; defect for `tabKey: false` (one Tab does not add) |
| 2 | `dropdown.enabled: 0`, nothing typed, the list is open, Tab is pressed | The first suggestion is copied into the input and the focus stays | The focus moves to the next field and nothing is added | defect |
| 3 | The user types `ap`, `apple` is suggested inline, ArrowRight is pressed, default settings | Nothing. It completes only with `allowCaretBetweenTags: false` | With default settings ArrowRight completes the input text when the caret is at the end and there is no tag to move past. `autoComplete.rightKey: true` adds the tag (works today) | defect |
| 4 | Tab turns the typed text itself into a tag (no suggestion highlighted) | No list open: the focus stays in Tagify's input (#1475). List open with `dropdown.highlightFirst: false`: the tag is added and the focus moves to the next field | In both cases the focus stays in Tagify's input (the maintainer, 2027-01-01, #1814; until then both as today) | pinned, both cases |
| 5 | Select mode, `enforceWhitelist: true`, typed text matches nothing, Tab is pressed | Nothing is selected and the focus stays in the field | The text is discarded, nothing is selected, and the focus moves to the next field | defect |

## Adding, validating and pasting

| # | Situation | Today | Decided | Test |
|---|---|---|---|---|
| 6 | `createInvalidTags: false`, a refused value (a duplicate) is typed and Enter is pressed | No tag is created and the typed text is cleared | No tag is created and the text stays in the input | defect |
| 7 | `pattern` given as a string, `pattern: '^a'` | Ignored: every value is accepted. A RegExp setting and the `pattern` attribute work | A string validates like the attribute | defect |
| 8 | Three lines of text are pasted into a default field | One tag that contains the line breaks | One tag per line | defect |
| 9 | `tagify.addTags({ value: 'a' })`, one object, not in an array | Throws `tagsItems.forEach is not a function` | Adds one tag | defect |
| 10 | `whitelist: [0, 1, 2]`, the suggestion `0` is clicked | `dropdown:select` fires and no tag is added. `'0'` and `{ value: 0 }` work | The number zero is chosen like any other item | defect (already in `reference/tests/dropdown.spec.js`) |
| 11 | `editTags: null`, a tag is clicked | Throws `Cannot read properties of null (reading 'clicks')` | Only `false` disables editing. `null` is not supported | no test; README correction |

## Mix mode

| # | Situation | Today | Decided | Test |
|---|---|---|---|---|
| 12 | Typing the pattern character directly after a letter, `a@`, with the default `mixTagsAllowedAfter` | The suggestions open. The setting is applied to pasted text only | The setting applies to typing too: the list opens only after a character it allows | defect |
| 13 | The caret is directly after a tag and Backspace is pressed (or directly before it and Delete) | With Backspace: the tag is removed and the textarea value is updated, and no `remove` event fires. Delete was not run | One `remove` event per removed tag | defect |

## Editing and replacing a tag

How it works today: `replaceTag()` builds a new element, swaps it in and rebuilds `tagify.value` from the DOM. It fires no edit event. `edit:beforeUpdate` and `edit:updated` are fired by `onEditTagDone`, which wraps `replaceTag()` at the end of a user's edit. `reCheckInvalidTags` and `selectTag` also call `replaceTag()`.

| # | Situation | Today | Decided | Test |
|---|---|---|---|---|
| 14 | A user edits a tag and confirms (Enter, blur, or a suggestion chosen while editing) | One `edit:beforeUpdate`, one `edit:updated`, one `change` | As today, and exactly one of each | pinned |
| 15 | `tagify.replaceTag(tagElm, tagData)` called directly | `change` fires; no edit event | As today: a direct call is silent apart from `change`. A recheck of invalid tags also fires no edit event | pinned; README correction (the Events table says `replaceTag()` fires `edit:updated`) |
| 16 | `replaceTag()` called on a tag that is being edited (after a double-click or `editTag()`) | Throws `NotFoundError: Failed to execute 'replaceChild'` | It ends the edit and leaves the new data in place, without an error | defect |
| 17 | A user starts editing a tag and confirms without changing anything | `edit:beforeUpdate` and `edit:updated` fire; `change` does not | Neither edit event fires, as with Escape | defect |
| 18 | Select mode: another option is chosen from the list | `edit:start`, `edit:beforeUpdate`, `edit:updated` and `change` fire | A selection is not an edit: no `edit:*` event fires. `dropdown:select` and `change` do | defect |

## Events

| # | Situation | Today | Decided | Test |
|---|---|---|---|---|
| 19 | A `dblclick` function in the `callbacks` setting | Never called. `tagify.on('dblclick', fn)` works | Every documented event can be given in `callbacks` | defect |
| 20 | `new Tagify()` on a field that has a value | No `change` | As today | pinned |
| 21 | A change in the same burst as a load: `addTags()` in the same tick as `new Tagify()` on a pre-filled field, or `loadOriginalValues(); addTags()` at any time | No `change` fires for it | Exactly one `change`, with the final value | defect |
| 22 | Several changes in one tick, such as `removeAllTags(); addTags(['x'])`, or `addTags(['x', 'y', 'z'])` | One `change`, with the final value | As today: one `change`, never one with an empty value in between | pinned |

About 20 to 22. `update()` delays the `change` event by 100 ms and restarts the delay on every call (commit `cff6a1b`, for #1142), which is what makes a burst fire once. The flag `state.blockChangeEvent` (commit `48c166f`, for #925) keeps a load from firing `change`; it is cleared only when the delayed update runs, so everything in the same burst as a load is swallowed with it. Experiments in the prototype, with 21 scenarios in three engines:

- Without the delay, `removeAllTags(); addTags()` fires a `change` with an empty value and then the real one, and creation fires a `change`. With 0 ms, or with the end of the current tick, instead of 100 ms, fast typing broke: a second tag came out as `ab`, or was lost. The delay stays.
- Clearing the flag at the end of `loadOriginalValues` (one line, after `lastOriginalValueReported` is set) made the swallowed cases fire exactly one `change` with the final value and changed nothing else: the load itself stays silent because `lastOriginalValueReported` already equals the field's value. The 176 tests of the prototype passed with it. One scenario, mix mode in Firefox, was unstable with and without the change and says nothing either way.

This is a suggestion for the fix, not part of this change: no file under `src/` is edited.

## Confirmed as defects without discussion

Each is a crash or a feature that does nothing. Each gets a test of the documented behaviour, marked as a defect.

| # | Defect |
|---|---|
| 23 | Persisted data (`id` setting) is saved to `localStorage` and never restored |
| 24 | `clearPersistedData()` removes nothing |
| 25 | After `destroy()`, the instance still rewrites the original field when its value is changed |
| 26 | `setReadonly(false)` throws unless a `dropdown` setting was given to the constructor (already in `reference/tests/readonly.spec.js`) |
| 27 | A select-mode field with an empty whitelist throws on a click (#1437; already in `reference/tests/select-mode.spec.js`) |
| 28 | The default footer of the suggestions ("N more items. Refine your search.") never appears, also when `maxItems` hides items |

## The code is right and the README is outdated

The tests assert today's behaviour. The README lines are corrected separately (`readme-problems.md`).

| # | Behaviour |
|---|---|
| 29 | `dropdown.highlightFirst` is `true` by default (commit `e5ffe6d`, February 2024). The README says `false` |
| 30 | `dropdown.clearOnSelect: true` clears the typed text after a selection. The README describes the opposite |
| 31 | In mix mode `enforceWhitelist: false` allows new tags and `true` forbids them. The README sentence is inverted |
| 32 | The `beforePaste` hook is called with `(event, { tagify, pastedText, clipboardData })`. The README lists three separate arguments |

## The open questions, decided on 2026-12-04

The 61 rows of "Deferred: open questions" in `scenarios.md`. Each row holds its decision in its column "Decision"; this is the summary. "Defect" means: what the row expects is right, and its test is an expected failure until Tagify is fixed.

Decided one by one:

| # | Rows | Situation | Decided |
|---|---|---|---|
| 33 | 1.14, 1.15, 2.1, 2.2 | Select mode: after a value is chosen or removed, or after Tab, the focus is on `<body>` (#1322) | Defect: the focus stays in the field, and Tab moves to the next one |
| 34 | 3.12 | A click on the padding or the edge of the field focuses `<tags>` itself (#1166) | Defect: a click anywhere in the field focuses the input |
| 35 | 3.13 | With `onChangeAfterBlur: true` (the default) the native `change` fires after every tag, and not on blur | Defect: it fires once, on blur, as the README says |
| 36 | 1.9, 3.15, 3.7 | `e.detail` of `dropdown:show`, and `e.detail.event` of `keydown`, are plain copies | As today. The README is corrected: the list element is `e.detail.tagify.DOM.dropdown` |
| 37 | 1.2 | `previousData.value` of `edit:beforeUpdate` and `edit:updated` already holds the new value | Defect: it holds the data from before the edit |
| 38 | 1.10 | `dropdown:updated` fires on every add and remove, also when the list never opened | As today. The README is corrected |
| 39 | 1.11 | `dropdown.selectAll()` adds only `maxItems` items | Defect: it adds every whitelist item |
| 40 | 2.5 | Select mode with `userInput: false`: Backspace removes the value | Defect: the keyboard cannot remove it |
| 41 | 2.6 | An emptied select field with `required` gets `tagify--invalid` and `title="empty"` | As today (commit c03e594). The README line "Does nothing more" is corrected |
| 42 | 3.3 | `mixMode.insertAfterTag` given as a Node breaks adding the tag | Defect: a Node works, as documented |
| 43 | 4.8 | `{ required: true }` in the settings does nothing without the attribute | Defect: the setting works, as the README says |
| 44 | 4.10, 4.12, 4.13 | The text of a tag with spaces wraps inside the tag | Defect of the stylesheet: the text of a tag does not wrap |
| 45 | 2.7 | For 100 ms after a selection a click on the value does not open the list | No test: a side effect of a deliberate guard |
| 46 | 4.11 | `dir="rtl"` on the field itself is not carried to the scope | Defect: it is carried over |
| 47 | 5.1 | Mix mode: `addTags()` on a field that never had the focus puts the tag on a new line | Defect: the tag is appended to the end of the text |
| 48 | 4.15 | `tagData.__isValid = false` in `transformTag` (FAQ, #474) does not refuse the tag | As today. The README recipe is replaced by the `validate` setting |

Agreed as one list:

| # | Rows | Decided |
|---|---|---|
| 49 | 1.1, 1.3, 1.4, 1.6, 1.7, 1.8, 1.12, 1.13, 2.3, 2.4, 2.8 to 2.15, 3.1, 3.2, 3.4, 3.5, 3.6, 3.8 to 3.11, 3.14, 4.1 to 4.7, 4.9, 4.14 (37 rows) | Defect, each as its row describes |
| 50 | 1.5 | As today. The README example of `delimiters` is corrected (its dot is escaped) |

Three of the rows of decision 49 lose or expose data, and were reproduced again on 2026-12-01 in Chromium, Firefox and WebKit:

- 1.12: Backspace while the frame of the field has the focus cuts the JSON of the original field, which is then reloaded as garbage tags.
- 2.10: markup in the value of a mix-mode field becomes elements, so `<img src=x onerror=…>` in the initial value, or given to `loadOriginalValues()`, runs its script. Text the user types stays text.
- 2.11: a paste into a mix-mode field with a string `pattern` and `pasteAsTags: true` freezes the page.

## What the writing of the tests found, decided on 2026-12-04

| # | Finding | Decided |
|---|---|---|
| 51 | `dropdown 3.10`: no `dropdown:scroll` fires when `scrollTop` is set to 0 on a list that is at 0 | The row was wrong. The test asserts the two events that fire (about 50 and 100) |
| 52 | `mix-mode 4.10`: in WebKit, about 1 run in 10 under load, Control+Z brings a removed tag back without its data, and `onMixTagsInput` throws | A defect, and no test: it cannot be reproduced on demand. The row stays `NOT WRITTEN` |
| 53 | fuzz: in select mode, after a value was chosen in the field, Tab into the field puts the focus in the text of the value and it is lost at once to `<body>` | Defect (the family of decision 33). A test in `select-mode.spec.js` |
| 54 | fuzz: in select mode, after a chosen value is cleared with select-all and Backspace, the list opens again and stays open with the focus on `<body>` | A defect, and no test: it depends on timing and cannot be made to happen on demand (see below) |
| 55 | A refused tag that is shown for a moment fires `add` as well as `invalid`: in normal mode when the `validate` setting refuses it (seen while the test of row 4.15 was written), and in mix mode for a duplicate and for a value outside the whitelist (rows 2.12 and 2.13, where `invalid` comes first) | As today, decided on 2026-12-04: the tag is added for a moment, so `add` is worth firing. The tests of rows 2.12 and 2.13 expect both events; their defect is only that the refused tag stays in the value of the field |

## Undo and redo, decided on 2026-12-19

From the tests of undo and redo (#1602). Tagify has no undo of its own: Control+Z and the redo keys run the browser's.

| # | Finding | Decided |
|---|---|---|
| 56 | Decision 52 again: in WebKit, about 1 run in 15, undo puts the deleted tags of a mix field back in the page but not in `tagify.value`. A mark fails the run whenever the defect does not show | A defect that shows only in some runs gets no mark: its tests are skipped in the engine where it shows, with the reason naming the decision (`UNDO_IN_WEBKIT` in `tests/mix-mode.spec.js`), and run in the others |
| 57 | Undo that brings tags back into a mix field fires no `add`; the field fires `change` on the next blur. Redo that removes them fires `remove` | As today: no `add` on undo. A page that keeps its own list reads `change` |
| 58 | Undo after Backspace removed the tag right before the caret brings nothing back, in normal and in mix mode: Tagify, not the browser, removed it. In mix mode the browser itself removes the tags of a deleted selection, and a tag next to which text was typed and erased just before: undo brings those back (corrected on 2026-12-29: the row said that undo after Backspace never brings a tag back) | As today: Tagify has no undo of its own. The tests assert that nothing changes after Tagify removed the tag |

What the writing of the test of decision 54 showed, in the words of its writer:

- fuzz: `[{"do":"choose","index":0},{"do":"backspace"}]` in select mode (decision 54): the line said that after the text of the chosen value is deleted (ControlOrMeta+a, Backspace) and the field is left with a click outside, the list fires "dropdown:show" again and stays open. The test shows that this depends on timing and cannot be made to happen on demand: without a clock the list stayed open in 5 of 9 Chromium runs, in 1 of 9 WebKit runs and in none of 9 Firefox runs; with `page.clock` paused and any pause between Backspace and the click (0 to 400 ms), "dropdown:show" fires a third time but the list closes again, in all three engines. Probable cause: Backspace calls `dropdown.show('')`, which re-renders the open list from a timer; the click's blur hides the list in between, and the timer then puts it back (as in `deferred 1.6`). No test was written

## Fixed since

Defects of this file that were fixed afterwards. Their tests lost the expected-failure mark, and the column "Today" of their rows in `scenarios.md` describes Tagify before the fix.

Closed on 2026-12-26: later fixes are recorded in their own changes in `openspec/changes/archive/`.

| Fixed on | Rows | What changed |
|---|---|---|
| 2026-12-04 | deferred 1.12 | Backspace while the frame of the field has the focus no longer reaches the original field. In normal mode it does nothing. In select mode the focused frame opens the suggestions, and Backspace then removes the value, as the `backspace` setting does in any open list with nothing typed: the row expected "unchanged" there, and its test now expects the clean removal |
| 2026-12-04 | deferred 2.10 | The text of a mix-mode value is escaped before it is written: markup stays text and nothing in it runs |
| 2026-12-04 | deferred 2.11 | A paste into a mix-mode field with a string `pattern` makes its tags instead of freezing the page |
| 2026-12-04 | edit-tags, #1367 | `replaceTag()` on a tag that is being edited leaves edit mode first (part 2 of the change `fix-browser-differences`) |
| 2026-12-05 | deferred 4.10, 4.12, 4.13 (decision 44) | The text of a tag no longer wraps (`white-space: pre` keeps its spaces), the field is at most as wide as its container, and a select-mode value shrinks to the field: a tag wider than the field, or than a `max-width` given to the tags, is one line high and cut with an ellipsis (the change `fix-tag-text-wrapping`) |
| 2026-12-05 | api (decision 9) | `addTags()` accepts one tag object that is not in an array (the change `fix-event-and-api-defects`, as are the rows below) |
| 2026-12-05 | deferred 4.2 | `setRangeAtStartEnd(true, node)` puts the caret at the start of the node, not after its first character |
| 2026-12-05 | deferred 1.2 (decision 37) | `previousData` of `edit:beforeUpdate` and `edit:updated` holds the data from before the edit |
| 2026-12-05 | edit-tags (decision 17) | An edit confirmed without a change restores the tag as Escape does and fires no edit event |
| 2026-12-05 | deferred 1.1 | The `invalid` event of an edited tag over `maxTags` has the message "number of tags exceeded" |
| 2026-12-05 | events (decision 21) | `loadOriginalValues()` clears `blockChangeEvent` at its end: a change in the same burst as a load fires one `change` |
| 2026-12-05 | events (decision 19) | `dblclick` is in `customEventsList`, so a `dblclick` function in `callbacks` is called; the list has 22 names |
| 2026-12-05 | deferred 4.1 (#1513) | Firing an event reads only the own properties of its data (commit 39533fa of `master`) |
| 2026-12-05 | deferred 1.11 (decision 39), decision 28 | `state.dropdown.suggestions` holds the whole sorted list again: `selectAll()` adds every item, the default footer appears, and custom header and footer templates get every suggestion (decided by the maintainer on 2026-12-05; the test of row dropdown 6.1 now expects the whole list) |
| 2026-12-05 | deferred 1.8, events 2.13 | `dropdown:select` gives a string item as `{ value }` also when the list was opened without typed text (decided by the maintainer on 2026-12-05; the test of row events 2.13 now expects the object) |
| 2026-12-06 | validation 1.2 (decision 7) | A `pattern` given as a string validates like the `pattern` attribute: `applySettings` compiles it with `new RegExp()`, except in mix mode, where the string is the start of a tag (the change `fix-validation-and-paste`, as are the rows below) |
| 2026-12-06 | validation 1.15 (decision 6, #1074) | With `createInvalidTags: false` a refused value stays in the input after Enter, a paste or a blur: `prepareNewTagNode` gives its text back to `addTags`, as before the refactoring of 2024 (commit 2c12c02). After the review of #1538: only what the user typed, pasted or chose goes back, as the user saw it (an internal fourth argument of `addTags`); a value from the original field, `dropdown.selectAll()` or code is dropped |
| 2026-12-06 | paste 1.3, 1.4 (decision 8, #267) | A line break in pasted text ends a tag: the paste handler cuts the text into lines, and each line is split by the delimiters |
| 2026-12-06 | deferred 1.3, 3.4 (#1131) | Text pasted into a tag being edited is saved as it shows: the text nodes of the tag are merged after the paste, so reading its text no longer joins them with the delimiter. The caret is then put after the pasted text, which used to stay selected (decided by the maintainer on 2026-12-06, with a new test) |
| 2026-12-06 | edit-tags 3.2, 3.15, keyboard 1.10, 2.9, select-mode 3.11 (#900) | Tagify no longer takes the caret or the focus from another element: the guard of `setRangeAtStartEnd` returns unless the active element of the field's root node is inside `<tags>`, where it read the selection and compared it with the input only. Firefox puts the caret at the end of an edited tag and keeps the focus where Tab, Escape or a click sent it; Chromium logs nothing when the field leaves the page in a `change` listener (the change `fix-validation-and-paste`, after the review of #1538) |
| 2026-12-06 | edit-tags (decision 17) | Spaces around the text are no change when an edit is confirmed, since the saved text is trimmed: in mix mode, Enter on an unchanged tag no longer fires the edit events (follow-up of `fix-event-and-api-defects`, from the review of #1537) |
| 2026-12-06 | edit-tags (decision 17) | In a mix field, an edit confirmed without a change by a click outside leaves the focus where the click went, as Escape does: `onEditTagDone` used to put the caret back after the tag, so text typed next went into the field. An edit with a change still puts the caret back (accepted by the maintainer on 2026-12-06, from the review of #1537) |
| 2026-12-08 | dropdown 4.5, recipes 1.1 (decision 10, #1363) | A whitelist item that is the number `0` is chosen like any other: `selectOption` tests the item with `== null` and adds it with `??` (the change `fix-dropdown-defects`, as are the rows below) |
| 2026-12-08 | deferred 1.4 (#208) | A string item of the whitelist chosen after typing, which the list holds as `{ value }`, is added as the string, so its delimiters split it as without typed text |
| 2026-12-08 | dropdown 2.8, keyboard 1.6 (decision 1) | `autoComplete.tabKey` defaults to `true` (two Tabs: complete, then add); `false` makes one Tab add the highlighted suggestion, as Enter does, and the focus stays in the field. `rightKey` no longer plays a part in what Tab does |
| 2026-12-08 | dropdown 2.9 (decision 2, #1480, #293) | Tab with nothing typed gives the key back to the browser, also while the list is open with a highlighted suggestion: the focus moves on and nothing is copied into the input |
| 2026-12-08 | dropdown 2.10, keyboard 1.14 (decision 3) | The right arrow key completes the suggested text with the default settings, when no tag follows the input and no text follows the caret; with the caret inside the text it moves the caret, also with `allowCaretBetweenTags: false` (a new test pins it) |
| 2026-12-08 | keyboard 2.14 | A `beforeKeyDown` hook that rejects a key while the list is open cancels it without an unhandled rejection: the list's `onKeyDown` catches it, as the input's handler does (the change `fix-keyboard-and-focus-defects`, as are the rows below) |
| 2026-12-08 | deferred 3.5 | ArrowLeft moves only an empty input between the tags; with typed text it moves the caret inside the text (the README row of `allowCaretBetweenTags` says so) |
| 2026-12-08 | deferred 3.6 | A tag added while the input stands between two tags is at that place in `tagify.value`, in the original field and in the `index` of `add`: `addTags` rebuilds the value from the tag elements then |
| 2026-12-08 | deferred 3.8, 3.9, 3.10 | With `a11y.focusableTags`, a focused × keeps the focus: Tab and Shift+Tab walk over every tag and ×, and Enter on a × removes its tag. The input is focused on the click of a × (`focusInputOnRemove`), no longer when the × gets the focus |
| 2026-12-08 | deferred 3.12 (decision 34, #1166) | A click on the padding or the edge of a field that does not have the focus puts the focus in its input: `<tags>` hands it on at once, in normal mode. The tests of add-tags 1.8 (#1309) and of deferred 1.12 in normal mode now expect the focus in the input, and there Backspace removes the last tag (decided by the maintainer in task 0.1 of that change) |
| 2026-12-08 | remove-tags 1.3 (#910) | Firefox: Backspace reads the input's text when the key is pressed, so the Backspace that deletes the last typed character no longer also removes a tag |
| 2026-12-12 | select-mode (#208) | In select mode, a whitelist string that holds a delimiter is chosen whole, with or without typed text: `selectOption` adds it as `{ value }`, as with `enforceWhitelist`. It used to be split, so only its last part stayed selected; after typing only since #1543. Two tests in `tests/select-mode.spec.js` pin it (the change `fix-select-mode-delimited-option`, from the review of #1543; the maintainer's answer of 2026-12-08 to question 5 of `fix-dropdown-defects` is reversed) |
| 2026-12-13 | mix-mode 1.6, 1.7, 1.8, 4.5, 4.9, deferred 2.15 | Not fixed in Tagify: no longer seen. With `@playwright/test` 1.66 (Firefox 162), Enter in mix mode makes one line break in Firefox, as in the other engines, and Backspace with `backspace: false` keeps the tag, so the five Firefox-only marks of these rows went. Older Firefox versions may still show both, and the cause may be timing in Tagify rather than in Firefox. Row deferred 2.15 passed only in Firefox, where the browser's own line break hid the defect; Enter now does nothing there either, so its mark now applies in every engine |
| 2026-12-11 | keyboard (open question 5 of `fix-keyboard-and-focus-defects`) | With `a11y.focusableTags`, Enter or Space on a focused × removes its tag and focuses the next tag, or the input, as Backspace does; the focus used to end on `<body>` (the change `fix-keyboard-follow-ups`, as are the rows below) |
| 2026-12-11 | keyboard (open question 1 of `fix-keyboard-and-focus-defects`) | ArrowRight moves only an empty input between the tags; with typed text it moves the caret inside the text (the README rows of `allowCaretBetweenTags` and `autoComplete.rightKey` say so) |
| 2026-12-11 | dropdown (open question 10 of `fix-dropdown-defects`) | Shift+Tab in the open list completes and chooses nothing, whatever `autoComplete.tabKey` says: the browser moves the focus backwards, and the blur adds the typed text as on any blur |
| 2026-12-11 | remove-tags 1.3 (#910), with the list open | Firefox: Backspace in the open list reads the input's text when the key is pressed, so the Backspace that deletes the last typed character no longer also removes a tag |
| 2026-12-11 | select mode, `backspace: "edit"` with the list open (review of #1552) | The list's Backspace edits or removes the tag before the input (`getTagElmBeforeInput`), as the input's own handler does: in an empty select field there is none, so it no longer throws `Cannot read properties of undefined (reading 'querySelector')`. With the input between two tags it no longer takes the last tag. |
| 2026-12-13 | api 1.2 (decision 25, #1068, #1546) | `destroy()` stops the interval that watches the original field: its id is kept on `listeners`, which `binding()` does not clear, instead of `listeners.main`, which it does (since 213853d). A destroyed instance no longer rewrites the field, and is no longer kept in memory, with its field and the elements around it, by that interval |
| 2026-12-13 | decision 27 (#1437) | A click in an empty select field no longer throws: it opens the list, also after Escape (the change `fix-select-mode-defects`, patch 01) |
| 2026-12-13 | deferred 1.14, 1.15, 2.1, 2.2, 2.4 (#1322, #725, #903, #1431, decisions 33 and 53) | Select mode keeps the focus in the field after a value is chosen or removed, and Tab moves to the next field: after typed text, from the edited value, and through several select fields in quick succession. A click on the value opens the list itself, which also opens it with `userInput: false` (patches 02 to 05) |
| 2026-12-13 | deferred 2.5 (decision 40) | With `userInput: false` the keyboard no longer removes a select-mode value, neither from the focused tag nor from the open list (patch 06) |
| 2026-12-13 | deferred 1.13, 2.3 (#880) | With `enforceWhitelist`, no key writes into the text of a select-mode value, and Backspace there removes the value; after a choice the tag itself has the focus (patch 07, and R.1 of its tasks) |
| 2026-12-13 | decision 18 | In select mode a choice fires `dropdown:select`, `add` and `change`, and no `edit:*` event; a click on the value fires no `edit:start`. A breaking change (patch 08) |
| 2026-12-14 | mix-mode 1.11, 1.12, 1.13, deferred 2.8 (decision 13, #422, #335, #1366) | In mix mode, a tag that the browser removes (Backspace, Delete, a deleted selection) fires `remove`, one per tag, with its `index` and `data` but no `tag`, the element being gone: `onMixTagsInput` compares the value before and after it rebuilds it from the DOM, and like `updateValueByDOMTags()` it counts neither a refused tag nor a hiding one, which would otherwise get a `remove` of their own; a tag kept by `keepInvalidTags`, which is not in the value, is noted on `beforeinput` and fires `remove` with `tag` and `index`, as its × does. The caret is saved first, so that a listener can insert at it (the change `fix-mix-mode-removing`, as are the rows below) |
| 2026-12-14 | deferred 2.9 (#1482) | Backspace with the caret between two children of the input, right after a tag, removes the tag with `removeTags()`, unless the tag is already hiding: Chromium and WebKit deleted nothing there, so a tag that starts a line could not be removed. The node before the caret is read when the key is pressed, before the `beforeKeyDown` hook answers, and the readonly check of Backspace reads the same node (it picked a tag by counting the caret's offset among all children as an index of tags, so a readonly tag at the end blocked the removal); Delete keeps the old check. The test presses Backspace 3 times, not 6 (the line break, the space, the tag), and reads the highlighted suggestion through `t.run()`, where a locator assertion crashed Firefox's page on CI |
| 2026-12-14 | deferred 2.12, 2.13 (decision 55) | A refused tag that disappears from a mix field also leaves the original field: the silent `removeTags()` of a refused tag calls `update()` in mix mode, and `change` fires. The same holds for a tag kept by `keepInvalidTags` and removed with its × |
| 2026-12-15 | none (#1567) | The data of a tag or a suggestion cannot run script: its `class`, its other properties and the reason of a refusal are escaped, and a property whose name starts with `on` or cannot be an attribute name is not written as an attribute. The `value` attribute is escaped once, so its test lost its mark (the change `fix-tag-attribute-xss`) |
| 2026-12-15 | deferred 1.6, 1.7 (#829, #262, #233) | A suggestions list closed before it was drawn stays closed: the timers of `dropdown.show()` do nothing once `dropdown.hide()` was called, and `hide()` also closes a list that is yet to be drawn. Such a list fires neither `dropdown:show` nor `dropdown:hide`. A click outside the field leaves a list that is yet to be drawn alone, since the `mouseup` of that click may have opened it. An Enter right after the last typed character used to leave the list open, which made the tests of #829 and #262 flaky on CI |
| 2026-12-15 | (no row: found in the review of #1572) | Enter or Escape right after the first typed character, before its list was drawn, does what it does once the list is drawn: the typed character binds the events of the list at once, not from the timer of `dropdown.show()`. The key was lost and the list stayed open. Mix mode and a tag being edited are unchanged |
| 2026-12-15 | (no row: decided by the maintainer on 2026-12-15) | A press on the input that gives it the focus opens the list and leaves it open, however late the mouse is released: the 500 ms after the focus, in which a click does not close the list, are counted up to the press. Released later than that, the click used to close the list it had just opened |
| 2026-12-15 | none (#1512) | Enter or Tab after Tab completed a suggestion adds that suggestion only while the input still holds the completed text. Once the text is changed, deleted or added as a tag, the key acts on what the input holds: the suggestion used to be added in its place |
| 2026-12-16 | none (#1579) | Leaving the field after Tab completed a suggestion adds that suggestion, as Enter does, while the input still holds the completed text. The blur used to add the text: the data of the item was lost when `mapValueTo` gave another text, and a value with a delimiter became several tags |
| 2026-12-16 | none (#1566) | Creating one Tagify no longer changes the settings of another: a boolean `autoComplete`, and `tagTextProp` in mix mode, used to write to the shared defaults. `data-whitelist` and `data-blacklist` are split by `delimiters` as a RegExp, trimmed when `trim` is on, and without empty items; `delimiters: null` still keeps them whole. Any value of `--tag-hide-transition` works, also `0`, which made the constructor throw (the change `fix-settings-at-construction`) |
| 2026-12-16 | validation 1.15 (decision 6, #1562) | With `createInvalidTags: false` a refused value also stays in the input when a delimiter is typed after it, selected, so that typing on replaces it, and several go back joined by one delimiter instead of the `delimiters` setting as written. `addTags()` with only white space no longer throws in mix mode, nor with `[null]` in any mode. Text pasted in the middle of typed text, or over a selection, stays in its place, and with `pasteAsTags: false` it joins the typed text instead of splitting it. Select mode still wipes a refused value (#1589) (the change `fix-adding-and-refusing-values`) |
| 2026-12-17 | mix-mode 2.6, deferred 3.1 (decision 12, #1345) | In mix mode the pattern character starts a tag, typed or pasted, only at the start of the text, after a tag or a line break, or after a character that `mixTagsAllowedAfter` matches. Of two pattern characters the last allowed one counts, and a `pattern` given as a string is matched literally when typing too (the change `fix-mix-mode-typing`, as are the rows below) |
| 2026-12-17 | deferred 2.15 | Enter makes a line break unless the list of the typed value is open, about to be drawn or loading, or turned off (`dropdown.enabled: false`, which leaves Enter to the program). `state.tag` is cleared once the caret is no longer after a pattern character, so `addTags()` no longer loses its tag then. Enter is prevented when the key is pressed, so a `beforeKeyDown` hook that answers later gets one line break, and one that rejects gets none |
| 2026-12-17 | deferred 2.14 | A list shown within 100 ms after it closed can be used, in every mode: whether to bind its events is read from `state.dropdown.query`, not from `visible` |
| 2026-12-17 | deferred 3.2 (#366) | `dropdown.includeSelectedTags` follows `duplicates` unless it is given, in normal and mix mode; select mode keeps it `true` |
| 2026-12-17 | none (#1249) | A delimiter typed after a value in mix mode puts its tag in the field, also while the list is open, and the caret stays after the delimiter. Without the setting `delimiters`, the text "null" is no longer read as one |
| 2026-12-17 | defects 23 and 24 (#885) | Persisted data is restored again (broken since 4.31.4 by the fix of #1374, which compared the stored version, a string, with a number), and `clearPersistedData()` removes it. The version is now 2: what Tagify 4 saved is removed, not restored. A field left without tags is saved empty. Where the browser refuses `localStorage`, Tagify works and remembers nothing |
| 2026-12-17 | defect 26 and decision 43 (#1454, #1221, #1443, #1498) | `setReadonly(false)` and `setDisabled(false)` no longer throw without a `dropdown` setting, and give back the `userInput` and `dropdown.enabled` the field had before it was locked; lifting one of the two locks leaves the other. A select-mode value is no longer editable after `setReadonly(true)` or `setDisabled(true)`, nor after `tagify.userInput = false`. A field with the `disabled` attribute is skipped by Tab when it is empty, and in mix mode always. The setting `required: true` gives `<tags>` the attribute, and not the original field |
| 2026-12-17 | decisions 42 and 47, row 15 of "mix-mode, batch 1" of `scenarios.md` (#709) | In mix mode `addTags()` and `addMixTags()` add at the caret of a focused field instead of throwing `IndexSizeError`; on a field without a caret they, `injectAtCaret()` and the tags given with a `prefix` go at the end of the text, before the trailing `<br>`. A Node as `mixMode.insertAfterTag` follows each tag as its own copy. Every added tag fires its own `add` with `tag`, `index` and `data` (no `detail.tags`), and `injectAtCaret()` fires none. `parseMixTags()` replaces `tagify.value`, and keeps a tag that ends the text. The field gets the no-break space after a tag given with a `prefix` at once |
| 2026-12-19 | none (#1602) | After Tagify changed its input itself (emptied it after Enter made a tag, replaced typed text with a chosen suggestion), undo does nothing until the user edits again, and redo gives back only what undo took since: they replayed the earlier typing in the wrong place (`abcabc`; `@k` typed again next to the tag). Undo of a mix-mode line break that the browser adds itself is still a mark (the change `fix-stale-undo`) |
| 2026-12-19 | validation 1.15 (decision 6, #1605) | With `createInvalidTags: false` a refused value fires `invalid`, with `data` and `message` but no `tag` and no `index`, on every path that refuses it, so an app can say why (the change `fix-refused-value-event`). #1593, about the caret after a refused value, was closed as not a bug: the missing reason was the problem |
| 2026-12-25 | validation 1.15 in select mode (#1589) | With `createInvalidTags: false` a refused value stays in the input of an empty select field, as in normal mode. While a value is selected, a refused one leaves it in place and its text is dropped, because the input is hidden then; `skipInvalid: true` leaves it in place too. The value then shows its own text again, also when the user had typed over it, and with `editTags.keepInvalid`. The maintainer decided on 2026-12-25 that the selected value is kept and the refused text dropped |
| 2026-12-25 | none | In mix mode a tag stays in the original field until the `beforeRemoveTag` hook agrees to its removal: `removeTags()` marks it `__removed` only then. The next update used to write the field without a tag that the hook kept, or had not answered for yet, while the tag was still on screen. A refused tag without `keepInvalidTags`, and one emptied while it was edited, are left out as before; a refused tag that the hook kept is written once an edit makes it valid (the change `fix-cancelled-mix-removal`) |
| 2026-12-25 | none (#1563) | An error thrown while tags are removed is no longer swallowed: the promise of `removeTags()` rejects with it, and where nothing handles the promise the browser reports it. The tags leave the value and the screen nevertheless. A `beforeRemoveTag` hook that rejects still cancels the removal; what it rejects with is logged when it is an `Error`. An event that cannot be made is logged and not dispatched, where `trigger()` threw a second, misleading error (the change `fix-swallowed-errors`) |
| 2026-12-25 | none (#1564) | The React wrapper: a template that is a React component is told by its output and called as `(tagData, tagify)`; the `settings` object is copied, not changed; `children` are the initial value when neither `value` nor `defaultValue` is given; a changed `name` renames the field; a `value` array that holds the tags already there is not loaded again; `settings.userInput` applies when the prop `userInput` is not given; effects that React runs again (StrictMode, `<Activity>`) lose nothing. In Tagify itself, `tagify.userInput = …` no longer unlocks a read-only or disabled field, and applies once it is unlocked. `tests/react.spec.js` is its first test file (the change `fix-react-wrapper`) |
| 2026-12-25 | none (#1565) | `dropdown:scroll` gives 100 at the end of the list whatever its borders (it gave more) and the scale of the screen, and 0 when the list has nothing to scroll. With `position: 'text'` and the caret not in the field, a list shown by code is placed at the field, as with `position: 'all'` (decided by the maintainer on 2026-12-25); it was out of sight, or next to the text or field that had the caret. With the caret at the start of a text the list is placed there; it was out of sight (the change `fix-dropdown-scroll-and-caret-fallback`) |
| 2026-12-25 | #1591 | Inside a shadow root in Chromium and WebKit, a paste goes to the caret: with `pasteAsTags: false` and in mix mode the text was lost, and in a tag being edited it landed in the page outside the shadow root |
| 2026-12-25 | found in the review of #1614 | In mix mode with `pasteAsTags: true`, a mention pasted before another tag no longer replaces the data of that tag, which was lost from the field. Text pasted into a tag being edited is inserted once: the event also reached the input, which pasted it again. When the focus left before `beforePaste` answered, the text goes in where it was pasted and the focus stays: the text was lost with `pasteAsTags: false` and in mix mode, or the field took the focus back |
| 2026-12-25 | none (#1620) | In Firefox, inside a shadow root, Enter and Tab end the edit of a tag and save its text, and Escape leaves the field also when the `beforeKeyDown` hook answers later. The key's target was read after the event, when it is the host of the shadow root. In Chromium and WebKit these keys no longer take the focus from another field of the same shadow root that got it meanwhile (the change `fix-shadow-root-key-target`) |
| 2026-12-25 | none (#1619) | In mix mode with `pasteAsTags: true`, pasted mentions count against `maxTags` together with the tags in the field; selected tags that the paste replaces do not count. A mention beyond the limit stays as it was pasted, where the source of its tag (`[[{…}]]`) was written, and fires `invalid` with `data` and `message`, unless `skipInvalid` is on (the change `fix-mix-mode-paste-max-tags`) |
| 2026-12-25 | none (#1629, #1630) | In mix mode with `pasteAsTags: true`, a mention repeated in one paste makes one tag when duplicates are not allowed, and the others stay as they were pasted; a mention pasted over the same selected tag becomes a tag. A mention that `maxTags` refuses because a tag in its source form (`[[bb]]`) in the same paste took the room stays as it was pasted too, and fires `invalid`. The text after a tag is kept when it holds `]]` (the change `fix-mix-mode-paste-duplicates`) |
| 2026-12-25 | none (#1625) | Inside a shadow root, with `a11y.focusableTags`, the keys on a focused tag and on its × work as in the page: they did nothing, and with the list open Backspace removed the last tag. `setReadonly(true)` ends an open edit there and saves its text. In the page too, with the list open and no hide transition, Backspace on the × of the last tag removes only that tag; it removed the one before it as well. No key on a focused tag edits or removes it in a read-only or disabled field, Enter edits only a tag that a double-click would edit, and `setReadonly(false)` on a field that is not locked no longer takes its focus (the change `fix-shadow-root-focused-tag-keys`) |
| 2026-12-25 | none (#1626) | `removeAllTags()` and `loadOriginalValues()` end an edit in progress and drop its typed text: in Chromium they threw and lost tags, in Firefox and WebKit `state.editing` stayed set (the change `fix-reload-during-edit`) |
| 2026-12-25 | none (#1624) | With `tagTextProp`, an edited text that `pattern`, the blacklist or the whitelist refuses is refused: `invalid` fires, and the tag stays in the value and in the field. It was dropped from both while the refused text stayed on screen. While a refused edit stays open, a change of another tag, or mix mode, no longer writes its text to the field, also without `tagTextProp`. A `validate` that needs the `value` no longer drops the edits it allows. In select mode text typed over the selected value and refused leaves that value in place, with or without `tagTextProp`, whatever `createInvalidTags` and `editTags.keepInvalid` say; it replaced the value (the change `fix-refused-edited-text`) |
| 2026-12-25 | none (#1627) | A tag that is edited while the `beforeRemoveTag` hook has not answered is removed once the hook agrees, whatever its new text: it stayed on screen, and after an unchanged edit it was no longer in `tagify.value`. The same for an edit still open when the hook agrees, that ends before the hide transition does. A refused tag whose edit is cancelled goes after its second; it stayed on screen (the change `fix-edit-during-removal`) |
| 2026-12-26 | none | In select mode a refused suggestion that the user picks leaves the selected value in place, with the default `createInvalidTags: true` too, and `invalid` fires (decided by the maintainer on 2026-12-26). It replaced the value, marked as refused, and was submitted (the change `keep-selected-on-refused-pick`) |
| 2026-12-26 | none (#1633) | With the list open, Backspace in a field of its own inside a tag (a custom template) acts only in that field, also when `beforeKeyDown` answers after the focus moved. It also removed the last tag, or edited it with `backspace: 'edit'`. Backspace in the text of an edited tag removes no other tag either when the edit ends before `beforeKeyDown` answers (the change `fix-backspace-in-tag-field`) |

## Anything not decided here

61 more disagreements were found when every row of `scenarios.md` was run. They are the rows of its section "Deferred: open questions", and decisions 33 to 50 above settle all of them. Nobody who writes tests decides such a disagreement (rule 6 of `tasks.md`). A thrown error is the exception: it is always a defect, and its row is in the batches already.
