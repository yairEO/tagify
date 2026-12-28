# Proposal

## Why

In select mode, a `beforeRemoveTag` hook may take a moment to answer, for example while it asks a server. When the user goes on to another field meanwhile, the answer pulls the focus back into Tagify, and the rest of what they type lands there (#1763).

## What Changes

- Once the hook has answered, the input takes the focus only when the user is not in another form field or editor by then.
- After a dialog that answers the hook, the focus still goes back to the input.

It works when the tests "#1763 ..." in `tests/select-mode.spec.js` pass in the three engines. The ones where the user is in another field fail without the fix; the ones about a dialog, two fields cleared in a row and the label guard what already worked. No mark is removed: none recorded this.

## Breaking changes

No event and no saved data changes. Line for the release notes: "In select mode, a slow `beforeRemoveTag` hook no longer takes the focus back from the field the user went on to."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: where the focus is after a removal.

## Impact

- **Source**: `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `focusInputOnRemove`.
- **Issues**: resolves #1763.
