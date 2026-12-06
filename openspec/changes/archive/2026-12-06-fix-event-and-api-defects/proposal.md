# Proposal

## Why

Fifteen tests carry an expected-failure mark for a defect of Tagify's events or API methods, confirmed by the maintainer: one tag object given to `addTags()` throws, `setRangeAtStartEnd(true)` puts the caret after the first character, the edit events give a wrong `previousData` and fire for an edit that changed nothing, the "invalid" event of an edited tag over `maxTags` has no reason, a change made together with a load fires no `change`, a `dblclick` function in `callbacks` is never called, `dropdown:show` and `dropdown:hide` read every property of the list element (#1513), `dropdown.selectAll()` adds only `maxItems` items and the default footer of the list never appears, and `dropdown:select` gives the item of a string whitelist as a string. The intended behaviour is in decisions 9, 17, 19, 21, 28, 37 and 39 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and in rows of `scenarios.md` there (named in `design.md`).

They are ten causes, each of one to six lines. The maintainer chose on 2026-12-05 to fix them in one change and one pull request, with one commit per cause, so that each can be read and reverted on its own.

## What Changes

One commit per cause, each with the removal of its marks:

| # | Defect | Source | Marks removed |
|---|---|---|---|
| 1 | `addTags({ value: 'b' })` throws `tagsItems.forEach is not a function` (decision 9) | `normalizeTags` wraps one object in an array | 2 |
| 2 | `setRangeAtStartEnd(true, node)` puts the caret after the first character | `true` is the offset 0, not 1 | 1 |
| 3 | `previousData` of `edit:beforeUpdate` and `edit:updated` already holds the new value (decision 37) | `onEditTagDone` reads the data saved when the edit began | 1 |
| 4 | An edit confirmed without a change fires `edit:beforeUpdate` and `edit:updated` (decision 17) | `onEditTagBlur` restores the tag as Escape does | 1 (2 tests) |
| 5 | The "invalid" event of an edited tag kept over `maxTags` has `message: false` | `onEditTagBlur` passes the reason "number of tags exceeded" | 1 |
| 6 | A change in the same burst as a load fires no `change` (decision 21) | `loadOriginalValues` clears `blockChangeEvent` at its end | 2 |
| 7 | A `dblclick` function in the `callbacks` setting is never called (decision 19) | `dblclick` joins `customEventsList` | 1 |
| 8 | `dropdown:show` and `dropdown:hide` call every getter of the list element (#1513) | `EventDispatcher.trigger` reads own properties only: commit `39533fa` of `master`, brought to `next` | 1 |
| 9 | `dropdown.selectAll()` adds only `maxItems` items (decision 39), and the default footer never appears (decision 28) | `filterListItems` keeps the whole sorted list in `state.dropdown.suggestions` and returns it cut to `maxItems` | 3 |
| 10 | `dropdown:select` gives the item of a string whitelist, listed without typed text, as a string | the event gets `{ value }`, as after typing; the tag is added as before | 1 |

Fourteen marks are removed, from fifteen tests (the mark of 4 is in a loop of two). The marks of 9 include two that were not in the requested scope, the default footer's (`tests/dropdown.spec.js` and the README recipe in `tests/recipes.spec.js`): the same cause, and the maintainer chose to repair it here. The tests and their marks are listed per cause in `tasks.md`.

Three passing tests change, each by a decision of the maintainer:

- `every event name works as a \`callbacks\` function, exactly like a listener added with on()` (`tests/events.spec.js`) counts 22 event names instead of 21 (7, decision 19).
- `the templates \`dropdownHeader\` and \`dropdownFooter\` frame the items and get the listed suggestions` (`tests/dropdown.spec.js`) becomes `…and get every suggestion, also those \`maxItems\` hides`, and expects `head 3` and `foot 3` instead of 2 (9; decided 2026-12-05).
- `#572 "dropdown:select" gives the whitelist item itself, …` (`tests/events.spec.js`) becomes `#572 "dropdown:select" gives the data of the whitelist item as an object, …`, and its row of strings expects `{ value: 'aaa' }` instead of `'aaa'` (10; decided 2026-12-05). It contradicted the marked test of row "deferred 1.8" of `scenarios.md`.

**Follow-up (2026-12-06), group 13 of `tasks.md`, its own pull request:** the review of #1537 found that cause 4 counted spaces around the text as a change, so in a mix field Enter on an unchanged tag still fired both edit events. The comparison now ignores them, as the saving does. It removes no mark; it adds one row to the table test of cause 4 and one test with two cases (`design.md`, cause 4, "Follow-up").

Not in this change: the mark of decision 35 (`onChangeAfterBlur`, `tests/events.spec.js`). Its fix changes when `change` fires for every user of the default, and 12 passing tests pin a `change` while the field has the focus; the maintainer decided on 2026-12-05 that it is planned as a change of its own.

**Can a correct program observe the difference?** Yes, for 3, 4, 6, 9 and 10; the others turn a throw, a wrong caret, a missing reason, an ignored callback or a slow page into what the README says. The release-notes lines are in `design.md`, decision 6; the maintainer confirms them (task 12.2).

## Capabilities

### New Capabilities

- `events-and-methods`: what Tagify's events carry and when they fire, and what its API methods do, for the cases of this change.

### Modified Capabilities

None.

## Impact

- **Source**: `src/tagify.js`, `src/parts/events.js`, `src/parts/suggestions.js`, `src/parts/EventDispatcher.js`; with the tests and records, 44 lines added and 59 removed. `dist/` is rebuilt at the next release as usual.
- **Tests**: 14 marks removed; three assertions and two titles change as listed above; no test is added.
- **Records**: ten rows in "Fixed since" of `decisions.md`, and the two renamed titles in `written/dropdown.md` and `written/events.md`, in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`.
- **README**: unchanged. It already says what the code now does: `addTags` accepts an Object, `setRangeAtStartEnd` "places the caret at the start or the end of a node", `dblclick` is in the Events table and every event may be given in `callbacks`, `dropdown.selectAll` adds "**all** whitelist items", and its `dropdownFooter` example computes `suggestions.length - maxItems`, which needs the whole list.
- **Users**: see `design.md`, "What changes".
- **Depends on** nothing open. `fix-browser-differences` is open for two maintainer tasks and touches none of these lines.
