# Proposal

## Why

In mix mode, when an app calls `removeAllTags()` within about 10 ms after a key press, the tags go but neither `change` nor `remove` fires, and the original field holds a line break instead of an empty value (#1644). The app does not know that the field was emptied.

## What Changes

- The timer that saves the field after a key in mix mode does nothing when something else saved the field after that key. It no longer cancels the events of that call.
- The same line repairs `addTags()` and `removeTags()` called at that moment, whose `change` was lost until the blur, and `loadOriginalValues()`, which left a zero-width space and a line break in the field.

It worked when the tests "#1644 …" in `tests/mix-mode.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None. The events and the field are now what the same call gives at any other moment.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events-and-methods`: a call right after a key press in mix mode.

## Impact

- **Source**: `onMixTagsInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing; it already describes the behaviour reached.
- **Issues**: resolves #1644.
