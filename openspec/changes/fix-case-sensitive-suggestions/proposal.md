# Proposal

## Why

With `dropdown.caseSensitive: true`, `aa` and `AA` are two different tags. But once the tag `aa` is in the field, the whitelist item `AA` counts as already selected (#1658): it is not suggested, and a tag `AA` that is typed, pasted, added with `addTags()` or loaded in mix mode loses the data of its item, such as an `id`. With `includeSelectedTags: true` the list marks both as selected.

## What Changes

- With `caseSensitive`, the list leaves out, or marks as selected, only the item whose case is that of a tag.
- A tag whose value differs from another tag only in case gets the data of its own item.

It worked when the tests titled `#1658` pass. No mark is removed: none recorded this.

## Breaking changes

None without `caseSensitive`. Proposed line for the release notes:

- With `dropdown.caseSensitive`, an item that differs from a tag only in case is now suggested, is no longer marked as selected, and keeps its data when it is added
