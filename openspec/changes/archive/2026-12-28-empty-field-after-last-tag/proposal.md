# Proposal

## Why

In mix mode, when the only tag of a field was deleted, the field did not count as empty: the placeholder stayed hidden, and the original field held a zero-width space and a line break, which a `required` field takes for a value (#1767). In the three engines.

## What Changes

- A field that holds nothing the user can see, only the zero-width space Tagify puts before a first tag and the `<br>` it keeps at the end, is saved as an empty string and has the class `tagify--empty`.
- The same after the last text was deleted: the original field held `\n`, and is now empty.

It works when the tests "#1767 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

A program that reads the field of an emptied mix input gets `''`, no longer `'\n'`. Line for the release notes: "In mix mode, a field whose content was deleted is saved as an empty string, and shows its placeholder again."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: an emptied field.

## Impact

- **Source**: `getMixedTagsAsString()` and `postUpdate()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change, it does not describe this.
- **Issues**: resolves #1767.
