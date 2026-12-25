# Design

## Cause

`convertPastedTextToMixTags()` turns each whitelisted mention into the source of a tag after `validateTag()`, which does not check `maxTags`. `parseMixTags()` then compares `maxTags` only with the tags it made itself, and writes a refused one back as its source.

## Decisions

1. **`onPaste` computes the room once** and gives it to both functions: `maxTags` less the tags in the value, without those the selection covers. Without that exception, a paste over the only tag of a full field would be refused.
2. **`convertPastedTextToMixTags()` checks the limit**, because only it still has the text as it was pasted. Rejected: writing the text back in `parseMixTags()`, which knows only the whitelist item, not how the user wrote it.
3. **`parseMixTags()` gets the room too**, so that a pasted tag in its source form (`[[bb]]`) is not made in a full field either. It stays the text that was pasted.
4. **`invalid` fires after the text is in the field**, since a listener may move the caret or change the tags. It has no `tag` and no `index`, as with `createInvalidTags: false`, and `skipInvalid` silences it.

## Not verified

- Nothing. Firefox and WebKit pass in the CI run of #1621.

## Decided by the maintainer

- 2026-12-25: a mention refused this way fires `invalid`, as `addTags()` does.

## Review

`/code-review`, before the pull request opened (2026-12-25), each finding rated 1 to 5 for confidence that it is real and must be fixed:

- 5, fixed: the limit of `parseMixTags()` was compared with `>=`, so `maxTags: null` loaded every saved tag as text. The comparison is `==` again, and the room is never negative.
- 4, fixed: a tag selected only in part stays in the field, but counted as replaced.
- 3, reassessed and recorded, not coded: when one paste holds a tag in its source form and also a mention, with room for only one, the mention can still show as its source, without `invalid`. Copying from Tagify gives no source form, so only text written by hand has both.
- 2, reassessed and recorded: `[[bb]]` that stays text is saved as `[[bb]]`, and is read as a tag on the next load. Any text `[[bb]]` in a mix-mode field does that, also pasted without `pasteAsTags`.

The ponytail review, run only after the pull request was open (2026-12-25), with each case tried in Chromium. It changed no code:

- 5, fixed: this section said that the ponytail review was done before the pull request, which was not so.
- 3, reassessed and still recorded, not coded: the source form next to a mention, above. Confirmed: with room for one, `[[bb]] @cc` makes `bb` a tag and saves `cc` as its source. The other order, `@cc [[bb]]`, is right. Copying a field that holds a tag gave plain text, `x aa y`, so it takes hand-written text; no text is lost.
- 1, dropped: the check for a tag selected in part looked like a guard for a case nobody can reach. Dragging the mouse from the text into a tag reaches it.
- Older, not of this change, the same on `next`: with `duplicates: false`, `@aa @aa` in one paste makes two tags `aa`; and `@aa` pasted over the selected tag `aa` stays text, since the replaced tag still counts as a duplicate.

## Open Questions

None.
