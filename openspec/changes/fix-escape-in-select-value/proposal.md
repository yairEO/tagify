# Proposal

## Why

In select mode, Escape should bring back the text the value had before the user typed in it. In Chromium it saves the typed text instead, and throws an error that nothing catches (#1639).

## What Changes

- Escape drops the text typed over the selected value in Chromium too, as it does in Firefox and WebKit.
- `replaceTag()` called by an app while the user types over the value sets the new value in Chromium too. It saved the typed text and threw the same error.

No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: Escape in the text of the value.

## Impact

- **Source**: `onFocusBlur` and `onEditTagkeydown` in `src/parts/events.js`, `replaceTag` in `src/tagify.js`. `dist/` is rebuilt at the next release.
