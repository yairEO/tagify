# Proposal

## Why

A `suggestionClick` hook may take a moment to answer, and the user goes on meanwhile. Two things then go wrong:

- The user picks a suggestion in the input and clicks another field. When the hook answers, the focus jumps back to Tagify, and what the user types next lands there (#1784).
- In mix mode the user picks a suggestion for `@ban` and goes on to type `@che`. When the hook answers for `@ban`, its tag replaces `@che`, and `@ban` stays as text (#1787).

## What Changes

- The focus and the caret stay in a field that the user went on to.
- In mix mode each pick replaces the typed tag it was made for, wherever that is by then. The caret and the list stay with what the user types.
- This also holds when the user only types on after a space (`@ban and`). Before, the pick was dropped without a word.

It worked when the tests "#1784 …" and "#1787 …" pass in the three engines. No mark is removed: none recorded this.

## Release notes

- With a slow `suggestionClick` hook, in mix mode, a suggestion is added also when the user typed on after the typed tag, with a space, before the hook answered. Before, the typed tag stayed as text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: what the user went on to before the `suggestionClick` hook answers is left alone.

## Impact

- **Source**: `askSuggestionClick()` and `selectOption()` in `src/parts/suggestions.js`, `onMixTagsInput()` and `focusInputOnceRemoved()` in `src/parts/events.js`, `prefixedTextToTag()` and `handleInputChanges()` in `src/tagify.js`, and `getFocusedField()` and `isInFieldElsewhere()` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: `suggestionClick`.
- **Issues**: resolves #1784 and #1787.
