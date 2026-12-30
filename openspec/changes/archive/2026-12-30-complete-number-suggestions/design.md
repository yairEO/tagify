# Design

## Cause

`input.autocomplete.set()` (`src/tagify.js`) gives the value of the highlighted item to `input.set()`, which kept it in `state.inputText` as it was. For a number, `input.autocomplete.suggest()` then called `.toLowerCase()` on it and threw, before the list was closed. The handler of the key hides the error.

## Decision

`input.set()` keeps `""+value`, the same text that it writes into the input. Every reader of `state.inputText` expects text.

## Rejected

- Turning the value into text in `autocomplete.set()`, or in `suggest()`: `input.set()` could still keep a number for its other callers and readers.

## Recorded, not coded

- The rest of a number is not shown in grey after the typed text, as the `0` after `1` is for `'10'`: `suggest()` returns when the value is not text. It was so before, and the tag is added.
- The number `0` needs one Tab, not two: `autocomplete.set()` takes it for no suggestion, so its text is not completed, and the typed `0` becomes the tag. It was so before.

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.

## Open Questions

None.
