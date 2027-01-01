# Proposal

## Why

With a `beforeKeyDown` hook that answers late, a suggestion chosen with Enter replaced a tag that the user opened for an edit before the answer (#1860): with the tag `yak`, type `foo`, press Enter on `foo1`, double-click `yak`, and `yak` became `foo1`.

## What Changes

The suggestion becomes a new tag, and the edit of `yak` goes on, as with a late `suggestionClick` hook (#1762). In mix mode it replaces the typed tag it was chosen for. Select mode is unchanged: there a suggestion always replaces the value.

No mark is removed: none recorded this. No breaking change: with a hook that answers at once nothing differs.
