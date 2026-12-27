# Design

## Cause

The Escape case of `onEditTagkeydown()` (`src/parts/events.js`) removes a tag that had no value before the edit. That is meant for the tag of `addEmptyTag()`, but the check was `!!value`, which is also false for 0, for an empty text and for a missing `value`.

## Decision

`addEmptyTag()` marks the element it makes with `isNewTag`, and Escape removes only a marked one. The mark is on the element, not in the data, so it is never saved. It goes by itself with an edit that saves the tag or leaves it unchanged: `replaceTag()` makes a new element, and the clone that an unchanged edit puts back does not have it. It stays while a refused edit is open, and after a `beforeRemoveTag` hook that refuses the removal of an emptied tag: Escape then does what it did before.

During the first edit of a tag of `addEmptyTag()` nothing changes: the old check of the `value` stays for them, so `addEmptyTag({ value: 'x' })` and Escape still leave the tag.

Rejected:

- To add `|| value === 0`, as `onEditTagDone()` has: a tag with a name and no `value` would still be lost.
- To compare with the empty text, `value !== ''`: the first version of this change. `addEmptyTag()` with the value 0, `undefined` or `null` then stayed after Escape, where it went before, and #1745 was not solved: the data of such a tag looks like that of `addEmptyTag({ name: 'Ann' })`.

## Situations

Tried in Chromium with the old and the new code, with and without typing before Escape, in normal, select and mix mode. These changed, and now keep the tag:

- mix mode: `value` 0, `false`, `null`, empty or missing, with a name or, where the tag shows a text, without
- normal and select mode: `value` 0 given by `replaceTag()`; by reading, also `false` and `null`. `addTags()` and the field's own value turn it into the text "0", which always worked. In select mode a typed letter was even saved: `q0`.

The same as before: `addEmptyTag()` without data, with other data, and with the value 0, `undefined`, `null` or `x`.

## Recorded, not coded

- With `tagTextProp: 'name'`, `addEmptyTag({ name: 'Ann' })` and Enter without typing: the tag is shown but not saved, as before. Escape in a later edit removed it, and now keeps it: the user had confirmed it.

## Not verified

- By reading: an app that makes a tag itself, with `createTagElem({ value: '' })` and `editTag()`, now keeps that empty tag after Escape. No such use was found in the README, the demos or the issues.
- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
