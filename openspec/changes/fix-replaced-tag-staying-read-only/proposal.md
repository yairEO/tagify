# Proposal

## Why

A read-only tag stayed read-only after `replaceTag()` gave it `readonly: false`: striped, without a ×, and a double-click did not edit it (#1735). Since #1733, Backspace with `backspace: 'edit'` did not edit it either. A tag with `readonly: false` in the value of a mix-mode field had the same fault from the start.

## What Changes

- The `tag` template no longer gets a `readonly` that is false, whatever makes the tag, so no `readonly="false"` attribute is written. `addTags()` in normal and select mode already worked that way.

It works when the tests "#1735 ..." in `tests/readonly.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

No event and no saved data changes. Line for the release notes: "A tag with `readonly: false` is no longer shown and treated as read-only after `replaceTag()`, or in the value of a mix-mode field."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `readonly-and-disabled`: a tag whose `readonly` is false.

## Impact

- **Source**: `createTagElem()`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing to correct.
- **Issues**: resolves #1735.
