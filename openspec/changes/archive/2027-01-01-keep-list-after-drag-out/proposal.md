# Proposal

## Why

Press the mouse in the field, as to select text, and release it outside the field. In Chromium and WebKit the suggestions list closes and the field loses its focus class, although it still has the focus (pull request #1413, in normal, select and mix mode). The user sees a field that looks left, and has to click it again.

## What Changes

- Such a press leaves the list, the focus class and `state.hasFocus` as they are. The next click outside closes the list as before.

It works when the tests "#1413 ..." pass in the three engines. No mark is removed: none recorded this.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: what a press released outside the field does to the list.

## Impact

- **Source**: `onClickAnywhere()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing, it does not describe this. The skill `tagify-internals`: "Focus, blur and the list".
- **Issues**: replaces pull request #1413, made for v4. Its author found the fault.
