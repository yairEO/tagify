# Proposal

## Why

`loadOriginalValues()` and `removeAllTags()` go wrong while a tag is being edited, for example when an app loads a new value from its server while the user types in a tag (#1626). In Chromium they throw a `NotFoundError` in normal and select mode, tags are lost, and the new value is not loaded; in mix mode `removeAllTags()` leaves the tags in `tagify.value`. In Firefox and WebKit the tags are right, but `state.editing` stays set after the edited tag is gone.

## What Changes

- `removeAllTags()` ends an edit in progress before it takes the tags away. The text typed in the tag is dropped, as Firefox and WebKit already do.
- While it takes them away, the loss of the focus that Chromium reports neither fires `change` nor adds the text that waits in the input.
- The README says for both methods what happens to an edit.

It worked when the new tests "#1626 …" in `tests/api.spec.js` pass in the three engines. No mark is removed: none recorded this.

The same holds for what goes through `removeAllTags()`: a program that writes the original field, the `value` prop of the React wrapper, and `addTags()` in select mode.

## Breaking changes

In Chromium only: `edit:beforeUpdate` and `edit:updated` no longer fire for a tag that such a call removes (Firefox and WebKit never fired them), and after `loadOriginalValues()` during an edit in mix mode the focus is no longer in the field, where the save of the edit had put it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events-and-methods`: what `removeAllTags()` and `loadOriginalValues()` do during an edit.

## Impact

- **Source**: `removeAllTags` in `src/tagify.js`, `onFocusBlur` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the rows of the two methods.
- **Issues**: resolves #1626.
