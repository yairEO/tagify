# Proposal

## Why

The README gives `value` and `defaultValue` the type `String/Array`, also for `<MixedTags>`. On the first render an array was shown, and saved in the field, as its JSON text: `["a"]`, or `[]` for an empty one (#1836).

## What Changes

- `<MixedTags value={['a']}>` starts with the tag `a`, as a later change of `value` to that array gives it (#1817). The same for `defaultValue`, and for `<Tags>` with `settings.mode: 'mix'`.
- An empty array starts as an empty string does.
- A form reset brings the tags of the array back.

It works when the "#1836 ..." tests in `tests/react.spec.js` pass in the three engines. No mark is removed: none recorded this. An app that gives a string sees no difference.
