# Proposal

## Why

With `keepInvalidTags` and a `tagTextProp` other than `value`, a typed tag that was refused could not be corrected. The user types the forbidden `foo`, the tag is kept and marked as refused, the user edits it to `Ann`, and `Ann` is refused too (#1709).

## What Changes

- When a refused tag has its own text as its `value`, as every typed tag has, an edit now changes both. When the new text is the text of a whitelist item, the tag gets the `value` of that item.
- As before, an edit leaves the `value` of an allowed tag alone, and that of a refused tag whose `value` did not come from its text, such as an id.

It worked when the tests "#1709 …" in `tests/edit-tags.spec.js` pass in the three engines, and those of a typed tag fail on the code before the fix.

## Breaking changes

None expected. For the release notes: with `tagTextProp`, correcting the text of a refused tag that the user typed now also changes its `value`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: which `value` a refused tag has after its text is edited.

## Impact

- **Source**: `onEditTagBlur` in `src/parts/events.js`; `replaceTag` and the list of internal properties in `src/tagify.js`.
- **Skills**: `tagify-internals`, "Edit mode".
