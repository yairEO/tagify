# Design

## Cause

`convertPastedTextToMixTags()` checks each mention against `value`, which still holds the selected tags and does not hold the tags of the same paste. `maxTags` is checked there and again in `parseMixTags()`, each with its own count.

## Decisions

1. **`onPaste` takes the selected tags out of `value` first.** Rejected: deleting the selection first, which is shorter, but loses the content when `validate` or `transformTag` throws.
2. **`parseMixTags()` decides, in both its modes with `value`.** With `skipDOM` it now adds each tag to `value` too, so `hasMaxTags()` and `isTagDuplicate()` see the field and the paste together. Inserting the fragment rebuilds `value` from the elements.
3. **A mention goes to `parseMixTags()` as a key** between the interpolators, and its data and pasted text in a Map under that key. Rejected: writing them as JSON in the text, as the first version did, which breaks when the data holds `[[` or `]]`. Nested arrays in a whitelist item do. A `\0` stands on both sides of the interpolators, so that a `[` or `]` in the text does not join them, and is taken out again. The data is a JSON copy, so that `transformTag` cannot change the whitelist item.
4. **A repeated mention fires no `invalid`**, also in a full field, as a mention pasted twice in a row does not.

When a value is loaded, `maxTags` is compared as before, so `maxTags: null` stays "no limit" there.

## Not verified

- Nothing. Firefox and WebKit pass in the CI runs of #1631, the last commit included.

## Review

Before the pull request opened (2026-12-25), each finding rated 1 to 5 for confidence that it is real and must be fixed. Those below 4 were reassessed in Chromium.

`/code-review`:

- 5, fixed: the text `null` as the whole value made `new Tagify()` throw.
- 5, fixed: an error thrown while the paste was read lost the selected content (decision 1).
- 4, fixed: tags in source form that differ only in case became one with `dropdown.caseSensitive: true`. On `next`, loading a value already lost one of them.
- 3, recorded at first, and fixed in the second round: a whitelist item whose JSON holds `[[` or `]]` was put in the field as its source.

The ponytail review, done after those fixes:

- 5, fixed: the check for a duplicate was written twice in `parseMixTags()`; the finding about `caseSensitive` above was in both copies. It is made once now.
- 2, recorded at first, and fixed in the second round: when `validate` or `transformTag` throws during a paste, `value` differs from the field.
- 1, dropped: 300 mentions in one paste, now each compared with those before it, take 0.2 s.

Second round, on the final code (2026-12-26): `tagify-review` by an agent that did not write the change, which the first round had left out, and `/code-review` again. Each finding was tried in Chromium.

- 5, fixed, found by both: after an error in `transformTag`, `value` kept tags that never reached the field. The first round rated this 2, on the wrong belief that the next edit repairs it: it does not when the counts are equal. `onPaste` now puts `value` back.
- 5, fixed: whitelist data with nested arrays was put in the field as broken JSON (decision 3). The first round rated this 3, thinking only of values that hold `]]`.
- 5, fixed: the requirement about the text after a tag promised more than the code does. It names `]]` only now.
- 3, reassessed and recorded: `transformTag` now runs for a mention that `maxTags` refuses too, so `invalid` carries the changed data, as with `addTags()`.
- 2, reassessed and recorded: with `dropdown.caseSensitive: true`, `[[a]] [[A]]` as plain values finds the whitelist item of the first only: `filterListItems()` ignores the case when it leaves out the chosen items. On load the second was not a tag at all before; in a paste it had its data, but only text written by hand holds plain values.
- 1, dropped: with `duplicates: true`, a source form pasted twice does not lose its whitelist data.

`/code-review` once more, on those fixes:

- 5, fixed: a mention between brackets, `[@aa]`, where `mixTagsAllowedAfter` allows `[`, was lost and left the key in the field. On `next` it leaves broken JSON. A separator stands around the key now.
- 4, fixed: a `transformTag` that changes nested data of a pasted mention changed the whitelist item too. The data is a deep copy again.

`tagify-review` by another agent, on the two fixes above alone (2026-12-26):

- 4, fixed: a mention pasted without other text left an empty text node beside its tag, because the separator was taken out after the check for empty text. In Chromium, Backspace and the zero-width space before a first tag worked nevertheless, so the user saw nothing.
- 4, fixed: `MIX-MODE.md` and decision 3 did not name the separator and the copy.
- 2, reassessed and recorded: whitelist data that JSON cannot hold (a circular reference) stops the paste, also for a mention that is refused. On `next` it stops the paste of an accepted one.
- 1, dropped: a `\0` in the pasted text itself is taken out too. No text holds one.

Older, the same on `next`, and not changed here: a `[[` at the end of a text is lost on load and paste; a saved tag whose data holds nested arrays breaks on load; a pasted `@AA` becomes the item `aa` with `dropdown.caseSensitive: true`.

## Open Questions

None.
