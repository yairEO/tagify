# Design

## Cause

The Escape case of `onEditTagkeydown()` (`src/parts/events.js`) removes a tag that had no value before the edit. That is meant for the tag of `addEmptyTag()`, but the check was `!!value`, which is also false for 0, for an empty text and for a missing `value`.

## Decision

`addEmptyTag()` marks the element it makes with `isNewTag`, and Escape removes only a marked one. The mark is on the element, not in the data, so it is never saved. It goes by itself when the edit ends: `replaceTag()` makes a new element, and the clone that an unchanged edit puts back does not have it.

For the tags of `addEmptyTag()` nothing changes: the old check of the `value` stays for them, so `addEmptyTag({ value: 'x' })` and Escape still leave the tag.

Rejected:

- To add `|| value === 0`, as `onEditTagDone()` has: a tag with a name and no `value` would still be lost.
- To compare with the empty text, `value !== ''`: the first version of this change. `addEmptyTag()` with the value 0, `undefined` or `null` then stayed after Escape, where it went before, and #1745 was not solved: the data of such a tag looks like that of `addEmptyTag({ name: 'Ann' })`.

## Situations

Tried in Chromium with the old and the new code, with and without typing before Escape, in normal, select and mix mode. These changed, and now keep the tag:

- mix mode: `value` 0, `false`, `null`, empty or missing, with a name or, where the tag shows a text, without
- normal and select mode: `value` 0 given by `replaceTag()`. `addTags()` and the field's own value turn it into the text "0", which always worked. In select mode a typed letter was even saved: `q0`.

The same as before: `addEmptyTag()` without data, with other data, and with the value 0, `undefined`, `null` or `x`.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
