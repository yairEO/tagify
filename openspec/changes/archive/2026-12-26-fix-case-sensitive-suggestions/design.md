# Design

## Cause

`isTagDuplicate(value, caseSensitive)` ignores case unless its second argument is `true`. Three calls left the argument out: two in `filterListItems()` (`src/parts/suggestions.js`), one without typed text and one with it, and one in the `dropdownItem` template (`src/parts/templates.js`). `normalizeTags()` finds the item of a text through `filterListItems()`, so an item left out there also loses its data.

## Decision

**The three calls pass `dropdown.caseSensitive`**, as `validateTag()` does. Rejected: making the setting the default of the argument. `isTagDuplicate()` is a public method, and a test pins that it ignores case unless asked.

## Situations

Old and new code were compared in Chromium in 576 cases: the three modes, `caseSensitive`, `fuzzySearch`, `includeSelectedTags`, `enforceWhitelist` and `duplicates` on and off, a whitelist of objects and of strings, and a field loaded with `aa`, `AA` or `b`. Each compared the list with and without a text, its marks, and the tags after `AA` was added.

- Without `caseSensitive`, nothing differs.
- With it, normal and mix mode list the item of the other case, and its tag has the `id` of its item, where the items are objects. Select mode, which always lists every item, only changes its marks.

## Limits, as before

- A custom `dropdownItem` template that calls `isTagDuplicate(item.value)` itself still ignores case, until it passes `true`.
- Pasted mentions in mix mode are matched to the whitelist elsewhere, and are #1648.

- `caseSensitive` with `fuzzySearch` left on, which the README rules out, in mix mode: `show()` (`src/parts/dropdown.js`) compares the typed text with the first item without the setting. With the whitelist item `AA`, typing `@Aa` and Enter makes the tag `AA`. This was so in a field without tags; while the tag `aa` was there, `AA` was left out and the tag was `Aa`, and now it is `AA` there too. With `fuzzySearch: false` the tag is `Aa` in both. Passing the setting in that call is not enough: with `aa` and `AA` in the whitelist, a typed `AA` would be offered without its data, before the real item. A separate matter.

## Not verified

Nothing.

## Review

On the final code of `src/` (2026-12-26). `tagify-review` and the ponytail review, by an agent that did not write the change: nothing to fix in the code, two sentences of this plan too broad, corrected. `/code-review`: one finding, the last of the limits above, confirmed in Chromium on the old and the new code and recorded.

## Can the tests fail?

Each of the three arguments was taken out in turn: the first `#1658` test fails without either one in `filterListItems()`, the second without the one in the template.

## Open Questions

None.
