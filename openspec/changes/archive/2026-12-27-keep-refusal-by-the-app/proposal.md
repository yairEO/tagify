# Proposal

## Why

The README tells apps to refuse a tag after a check on a server with `replaceTag()` and `__isValid` set to the reason. With `keepInvalidTags`, that refusal was lost as soon as any tag was removed or edited: the tag became valid and was saved (#1683). A refusal written in a listener of `edit:beforeUpdate` was lost at once.

## What Changes

- A tag that the app refused stays refused, with the app's reason, until its text is edited or the app replaces it with `__isValid: true`.
- Tags that Tagify itself refused are checked again as before.

It worked when the tests titled `#1683` pass. No mark is removed: none recorded this. The `#1642` test that pinned the old behaviour now lets the app allow the tag again.

## Breaking changes

One, for the release notes: with `keepInvalidTags`, a tag refused through `replaceTag()` no longer becomes valid by itself when another tag is removed or edited. An app that wants that calls `replaceTag()` with `__isValid: true`. This also holds for a reason of Tagify that the app only rewords: use the `texts` setting for that.
