# Proposal

## Why

In mix mode, some of what the user types never reaches the original field, so it is missing when the form is submitted: every text typed once the field holds `maxTags` tags, and the line break of Enter until another key is typed (#1664). And a key typed within 100 ms after `removeAllTags()` cancels its `remove`, and delays its `change` until the blur (#1665). Both are about the timer that saves a key.

## What Changes

- Text typed, deleted or pasted once `maxTags` is reached is saved as below the limit, and so is the line break of Enter.
- Text typed in a tag is saved when the edit is confirmed, and no longer while it is typed: after Escape, the field kept the text the user had dropped.
- The save of a key keeps the `change` and `remove` of a call made up to 100 ms before it.

It worked when the tests "#1664 …" and "#1665 …" in `tests/mix-mode.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None in the API. A program can observe that the field now changes, and `change` fires on the blur (at once with `onChangeAfterBlur: false`), for edits that were lost before.

Line for the release notes: "Mix mode: text typed once `maxTags` is reached, and the line break of Enter, are now saved in the original field. Text typed in a tag is saved once the edit is confirmed, not when Escape ends it."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: which keys are saved.
- `events-and-methods`: a call right before a key press in mix mode.

## Impact

- **Source**: `onKeydown`, `onMixTagsInput` and `onPaste` in `src/parts/events.js`, with a new function `saveMixKey` there; `update()` and `loadOriginalValues()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing; it already describes the behaviour reached.
- **Issues**: resolves #1664 and #1665.
