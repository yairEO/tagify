# Proposal

## Why

In mix mode, when the user deletes, cuts or types over text that holds a readonly tag, the tag stays, but it stayed selected. The next typed character replaced it, Tagify put it back, and never got to look for the pattern: typing `@` right after such a deletion opened no list, in Firefox and WebKit (#1760). Backspace deleted nothing more there, and undo did nothing.

## What Changes

- After such a deletion the caret is right before the readonly tag. Typing `@` opens the list, Backspace goes on deleting the text before the tag, and undo takes back what was typed.
- The tag that stays is the same element as before, no longer a new one in its place.

It works when the tests "#1760 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None in the API. One visible difference: in Chromium, in a page, text typed after everything but a readonly tag was deleted now lands before that tag. It landed after it; in Firefox, WebKit and a shadow root it already landed before.

Line for the release notes: "In mix mode, after deleting text around a readonly tag, typing `@` opens the suggestions, and Backspace and undo work on."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: readonly tags in deleted text.

## Impact

- **Source**: `onMixTagsBeforeInput()` and `onMixTagsInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change, it does not describe this.
- **Issues**: resolves #1760.
