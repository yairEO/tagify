# Proposal

## Why

In mix mode, the text of an element that the program adds with `injectAtCaret()`, such as a link, a `<strong>` or a `<span>`, is shown in the field but is missing in the original field. After a reload it is gone.

## What Changes

- The text and the tags in any element of the field are saved. The element itself is not, as before: after a reload its text is plain.
- The maintainer chose all elements, not a list of them, and all their text, also what is not shown, such as the title of an icon (2027-01-01).
- In integrated mix mode, on an element without the class `tagify`, the tags are saved as tags. They were left out.

It works when the "... added with injectAtCaret(), is saved in the field" tests in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

Line for the release notes: "In mixed-content mode, the text of every element in the field is saved, such as a link added with `injectAtCaret()`. Before, only that of `<b>`, `<i>`, `<u>`, `<div>`, `<p>` and elements with a `style` was."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: a new requirement, for the text of elements that are not tags.

## Impact

- **Source**: `getMixedTagsAsString()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `injectAtCaret`.
- **Issues**: none found.
