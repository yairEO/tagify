# Proposal

## Why

With `tagTextProp`, a tag shows one property of its data, but its tooltip shows another: `{ value: 1, name: "Ann" }` with `tagTextProp: "name"` reads "Ann" and has the tooltip "1". When a long text is cut with an ellipsis, the tooltip is where the user looks for the rest of it.

## What Changes

- The tooltip of a tag is its `title`, or else the text it shows, or else its `value`.

It works when the "with `tagTextProp`, the tooltip of a tag is its text ..." test in `tests/edit-tags.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

Line for the release notes: "With `tagTextProp`, the tooltip of a tag is the text it shows, no longer its `value`, and so is `tagData.title` in a custom `tag` template. Give the tag a `title` for another tooltip."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tag-layout`: a new requirement, for the tooltip.

## Impact

- **Source**: `createTagElem()` in `src/tagify.js` and `onEditTagInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `tagTextProp`.
- **Issues**: none found.
