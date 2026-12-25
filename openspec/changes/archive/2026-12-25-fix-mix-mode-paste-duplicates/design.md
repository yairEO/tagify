# Design

## Cause

`convertPastedTextToMixTags()` checks each mention against `value`, which still holds the selected tags and does not hold the tags of the same paste. `maxTags` is checked there and again in `parseMixTags()`, each with its own count.

## Decisions

1. **`onPaste` takes the selected tags out of `value` first.** Rejected: deleting the selection first, which is shorter, but loses the content when `validate` or `transformTag` throws.
2. **`parseMixTags()` decides, in both its modes with `value`.** With `skipDOM` it now adds each tag to `value` too, so `hasMaxTags()` and `isTagDuplicate()` see the field and the paste together. Inserting the fragment rebuilds `value` from the elements.
3. **The pasted text travels with the mention**, as `__pastedAs` in its JSON, and is taken out before the tag is made. Rejected: a second list next to the text, which has to be kept in step with the source forms in it.
4. **A repeated mention fires no `invalid`**, also in a full field, as a mention pasted twice in a row does not.

When a value is loaded, `maxTags` is compared as before, so `maxTags: null` stays "no limit" there.

## Not verified

- Nothing. Firefox and WebKit pass in the CI run of #1631.

## Review

Before the pull request opened (2026-12-25), each finding rated 1 to 5 for confidence that it is real and must be fixed. Those below 4 were reassessed in Chromium.

`/code-review`:

- 5, fixed: the text `null` as the whole value made `new Tagify()` throw.
- 5, fixed: an error thrown while the paste was read lost the selected content (decision 1).
- 4, fixed: tags in source form that differ only in case became one with `dropdown.caseSensitive: true`. On `next`, loading a value already lost one of them.
- 3, reassessed and recorded, not coded: a whitelist item whose JSON holds `[[` or `]]` is put in the field as its source, now also when the field is full. With room, `next` already breaks on it, and the field cannot save such an item.

The ponytail review, done after those fixes:

- 5, fixed: the check for a duplicate was written twice in `parseMixTags()`; the finding about `caseSensitive` above was in both copies. It is made once now.
- 2, reassessed and recorded: when `validate` or `transformTag` throws during a paste over selected tags, `value` lacks those tags until the next edit rebuilds it. The content and the original field are right.
- 1, dropped: 300 mentions in one paste, now each compared with those before it, take 0.2 s.

## Open Questions

None.
