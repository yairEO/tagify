# Proposal

## Why

Utility classes need several classes in one `classNames` setting: `tagEditing: 'ring-2 ring-blue-500'`. With two, most of the settings broke Tagify (#1807): `new Tagify()` threw, no edit started, or no suggestion could be chosen with the keys. #1803 repaired `tagNotAllowed` only.

## What Changes

- Every name in `classNames` may hold several classes. Tagify sets, removes and looks for all of them.
- Two states may share a class: with `tagEditing: 'ring-2 ring-blue'` and `tagInvalid: 'ring-2 ring-red'`, a refused text that is corrected takes away `ring-red` and leaves `ring-2`.

It worked when the tests "#1807 …" in `tests/templates.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `settings`: a new requirement, "A name in `classNames` may hold several classes".

## Impact

- **Source**: `toggleClasses` in `src/parts/helpers.js`, and the places that use `classList` with a setting in `src/tagify.js`, `src/parts/events.js`, `src/parts/suggestions.js` and `src/parts/dropdown.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the drag-and-drop example uses `classNames.tagSelector`, since `'.' + classNames.tag` finds no tag with two classes.
- **Issues**: resolves #1807.
