# Proposal

## Why

After an edit that Enter ends, a listener may move the focus to a web component outside Tagify. When its shadow root is closed, ArrowDown in the field there opens Tagify's list, and Backspace then removes Tagify's last tag (#1774).

## What Changes

- Keys pressed in a web component outside Tagify are no longer for Tagify when its shadow root is closed, or when the component has the focus itself, as they already were not for a field in an open one. A component around Tagify is the exception: ArrowDown there still opens the list.

No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: keys pressed outside the field.

## Impact

- **Source**: `onWindowKeyDown` in `src/parts/events.js`, and the new `isAround` in `src/parts/helpers.js`, which replaces `isInsideTag` there and in `src/tagify.js`. `dist/` is rebuilt at the next release.
