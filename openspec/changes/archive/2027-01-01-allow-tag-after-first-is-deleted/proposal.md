# Proposal

## Why

In mix mode with `keepInvalidTags: true`, a second `ann` is kept as a refused tag ("already exists"). When the user deleted the first `ann` with Backspace, the second stayed refused, although it was the only one left. Since #1682 a refused tag is saved as plain text, so its other data, such as an `id`, was lost (#1842). The same for a tag that `maxTags` had refused.

## What Changes

- When the browser deletes a tag (Backspace, Delete, a cut, typing over a selection), or a paste or `addTags()` replaces a selected one, the kept refused tags are checked again, as after a click on the × of a tag.
- When undo brings the deleted tag back, both are allowed. That is left out, see `design.md`.
- The open list of a tag that is being typed stays as it is during such a check.

It works when the tests "#1842 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: a new requirement, for a refused tag whose reason the user deletes.

## Impact

- **Source**: `onMixTagsInput()` and `onPaste()` in `src/parts/events.js`; `injectAtCaret()`, `updateValueByDOMTags()` and `reCheckInvalidTags()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change. It already says that a refused tag is saved as text.
- **Issues**: resolves #1842.
