# Proposal

## Why

The README says that `loadOriginalValues()` takes a `String` or an `Array`, also in mix mode. There, an array threw `text.split is not a function` after all the content was removed: the text was lost, and the field was saved as empty (#1817).

## What Changes

- In mix mode, `loadOriginalValues(['a', { value: 'b' }])` replaces the content with the tags `a` and `b`, with no text between them.
- In `<MixedTags>`, an array of objects in `value` that holds the current tags is not loaded again, also with a whitelist of objects or when it is `tagify.value`, so the text between the tags stays.

It works when the "#1817 ..." tests in `tests/mix-mode.spec.js` and `tests/react.spec.js` pass in the three engines. No mark is removed: none recorded this. A correct program sees no difference.
