# Design

## Cause

`convertPastedTextToMixTags()` turns each whitelisted mention into the source of a tag after `validateTag()`, which does not check `maxTags`. `parseMixTags()` then compares `maxTags` only with the tags it made itself, and writes a refused one back as its source.

## Decisions

1. **`onPaste` computes the room once** and gives it to both functions: `maxTags` less the tags in the value, without those the selection covers. Without that exception, a paste over the only tag of a full field would be refused.
2. **`convertPastedTextToMixTags()` checks the limit**, because only it still has the text as it was pasted. Rejected: writing the text back in `parseMixTags()`, which knows only the whitelist item, not how the user wrote it.
3. **`parseMixTags()` gets the room too**, so that a pasted tag in its source form (`[[bb]]`) is not made in a full field either. It stays the text that was pasted.
4. **`invalid` fires after the text is in the field**, since a listener may move the caret or change the tags. It has no `tag` and no `index`, as with `createInvalidTags: false`, and `skipInvalid` silences it.

## Not verified

- Firefox and WebKit, which run only in CI.

## Decided by the maintainer

- 2026-12-25: a mention refused this way fires `invalid`, as `addTags()` does.

## Review

`/code-review` and the ponytail review, 2026-12-25, each finding rated 1 to 5 for confidence that it is real and must be fixed:

- 5, fixed: the limit of `parseMixTags()` was compared with `>=`, so `maxTags: null` loaded every saved tag as text. The comparison is `==` again, and the room is never negative.
- 4, fixed: a tag selected only in part stays in the field, but counted as replaced.
- 3, reassessed and recorded, not coded: when one paste holds a tag in its source form and also a mention, with room for only one, the mention can still show as its source, without `invalid`. Copying from Tagify gives no source form, so only text written by hand has both.
- 2, reassessed and recorded: `[[bb]]` that stays text is saved as `[[bb]]`, and is read as a tag on the next load. Any text `[[bb]]` in a mix-mode field does that, also pasted without `pasteAsTags`.

## Open Questions

None.
