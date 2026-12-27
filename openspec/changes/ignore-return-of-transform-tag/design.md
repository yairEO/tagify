# Design

## Cause

`selectOption()` used `transformTag(data) || data` for a suggestion picked during an edit. A returned text, number or promise took the place of the data. `onEditTagDone()` then got an object without a `value`, and removed the tag as an empty one.

## Decision

Call `transformTag` and ignore what it returns, as the three other callers do: `prepareNewTagNode()` and `parseMixTags()` in `src/tagify.js`, and `onEditTagBlur()` in `src/parts/events.js`. `normalizeTags()` gives it a copy of the whitelist item, as before. Only an item with the `value` 0 is handed over itself, and nested data is shared.

Rejected: to use the returned value only when it is an object with a `value`. A function that returns a new object would go on working for a suggestion picked during an edit, and nowhere else.

## Situations

Old and new code in Chromium, Firefox and WebKit, with a whitelist of strings and of objects, with a click and with Enter. The function changes the data to upper case, except in the last row.

| `transformTag` returns | Before, normal and mix mode | Now |
|---|---|---|
| nothing, or the data itself | the tag is `BANANA` | same |
| a text, a number, a promise, an empty object | the tag is deleted | the tag is `BANANA` |
| a new object, with the data left as it was | the tag is `BANANA` | the tag is `banana`, as for an added or typed tag |

In select mode a picked suggestion goes through `addTags()`, which ignored the returned value already.

## Recorded, not coded

- The issue says that in mix mode only Firefox had the fault. All three engines had it.
- Choosing the item of `dropdownItemNoMatch` during an edit deletes the tag too, also without a `transformTag`. Another cause: that item has no data. Opened as #1726.
- Two older faults of a suggestion picked during an edit, found by the reviews: a comma in it cuts it off when nothing was typed (#1727), and it is saved without validation (#1728).
- An `async` function that changes the data after its first `await` is too late, as everywhere else.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
