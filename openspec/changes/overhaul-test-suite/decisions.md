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
| 4 | Tab turns the typed text itself into a tag (no suggestion highlighted) | No list open: the focus stays in Tagify's input (#1475). List open with `dropdown.highlightFirst: false`: the tag is added and the focus moves to the next field | Both, as today | pinned, both cases |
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

## Anything not decided here

61 more disagreements were found when every row of `scenarios.md` was run. They are the rows of its section "Deferred: open questions". Nobody who writes tests decides them (rule 6 of `tasks.md`): they wait for task 10.1, where the maintainer decides each one, and every decision is added to this file. A thrown error is the exception: it is always a defect, and its row is in the batches already.
