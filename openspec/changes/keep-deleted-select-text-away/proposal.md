# Proposal

## Why

In select mode, text that the user typed and deleted again can come back, and the next click then saves it (#1707). With the value `Ann`: press Tab until its text has the focus, type `x`, click the text, delete the `x`, and leave the field. The value shows `Annx`, while the field holds `Ann`. After another click and leaving again, the field holds `Annx`. Escape instead of deleting the `x` does the same.

## What Changes

- When the edit of a select value ends without a change, or with Escape, the value shows its saved text again, also when text was typed before the click that started the edit.

It works when the tests "#1707 ..." in `tests/select-mode.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None. Line for the release notes: "In select mode, text that was typed over the value and then deleted, or dropped with Escape, no longer comes back."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: what the value shows after an edit that changes nothing.

## Impact

- **Source**: `editTag()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1707.
