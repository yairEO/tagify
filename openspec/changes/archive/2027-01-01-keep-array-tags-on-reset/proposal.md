# Proposal

## Why

`<MixedTags value={['a', 'b']}>` in a form: once the user has typed, added or removed something, a form reset empties the field instead of bringing back the tags `a` and `b` (#1856). React 19 also resets a form by itself after its `action` has run.

## What Changes

- A form reset brings the tags of the array back after any change, also when the component did not render in between.

It works when the "#1856 ..." tests in `tests/react.spec.js` pass in the three engines. No mark is removed: none recorded this. A correct program sees no other difference than one more render of the wrapper, right after the first one, when it gets an array in mix mode.
