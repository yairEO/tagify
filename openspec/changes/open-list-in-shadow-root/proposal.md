# Proposal

## Why

In mix mode, with the field in a shadow root, typing `@` opened no list in Chromium and WebKit, and a typed `@text` never became a tag: neither from the list, nor with a delimiter (#1780). Firefox works.

## What Changes

- In a shadow root, the typed pattern is found, the list opens next to the caret, and the chosen suggestion takes the place of the typed text, as in a page.
- `addTags()`, `addMixTags()` and `injectAtCaret()` put a tag at the caret there. It could go to the end of the text.
- In a shadow root, in every mode and engine, a click in the field no longer counts as a click outside it. It closed the open list, and the list then ignored the keys.
- Also in a page, with `dropdown.enabled: false`: `addTags()` for a value typed after the field got the focus again puts the tag in its place. The tag was only in `tagify.value`, not in the field.
- In Firefox, also in a page: after Escape closed the list of one value, the list also stayed closed for another value that starts with the same letter, when its text came at once and not key by key. Now it stays closed only for that one value, as in Chromium.

It works when the tests of the group "#1780 in a shadow root" and three tests of the group "a value that is no longer typed" (two on `addTags()`, one on "another value that starts with the same letter"), in `tests/mix-mode.spec.js`, pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.
