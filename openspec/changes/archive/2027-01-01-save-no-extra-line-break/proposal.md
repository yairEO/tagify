# Proposal

## Why

In mix mode the original field gets a line break at its end that the user did not type, from the first edit on: "abc" and a typed `d` are saved as `abcd` and a line break (#1471, #983). Each time the saved text is loaded and changed again, one more empty line is added. Forms see a change when nothing changed.

## What Changes

- The field holds the line breaks of the user only.
- Text that is typed and deleted again leaves the field as it was, so `change` does not fire on the blur, as in a native text field. The maintainer chose this (2027-01-01).
- After undo brought tags back, the blur still fires `change` (decision 57 of `overhaul-test-suite`, confirmed by the maintainer on 2027-01-01), now also when the last `change` had the same text.
- This replaces the choice of the change `fix-mix-mode-adding`, whose `design.md` left the line break of #983 as it was.

It works when the "#1471 ..." tests in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

Line for the release notes: "In mixed-content mode, the original field no longer ends with a line break that the user did not type, and `change` no longer fires when the text is again what it was at the last `change`, or at the start, unless undo brought tags back. A text saved by an earlier version keeps the line breaks it has."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: a new requirement, for the end of the saved text.

## Impact

- **Source**: `getMixedTagsAsString()` in `src/tagify.js`, and `onMixTagsInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change: it does not mention the line break.
- **Issues**: resolves #1471 and the line break of #983. The space after a tag in #983 is the setting `mixMode.insertAfterTag`.
