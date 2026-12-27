# Proposal

## Why

With `keepInvalidTags`, a tag and its kept duplicate that are removed at about the same time did not both go: the duplicate came back as a valid tag and was saved (#1681). It happened with one `removeTags()` call, and with clicks on both × when the second came before the first tag had faded out.

Two losses have the same cause and are fixed with it:

- A tag kept for `maxTags` came back in the same way.
- `removeTags(['a', 'b'])` on `a, b, a` left `b` in `tagify.value` and in the original field, though it was gone from the screen.

## What Changes

- A refused tag that is being removed is no longer checked again, so it goes.
- Tags removed by one call all leave `tagify.value` and the original field.

It worked when the tests titled `#1681` pass. No mark is removed: none recorded this.

## Breaking changes

None. An app that removed a tag and its duplicate together now gets a `remove` event for each of them.
