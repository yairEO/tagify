# Proposal

## Why

With a `suggestionClick` hook that takes a moment to answer, a suggestion picked in the input replaces a tag that the user opens for an edit before the answer. That tag is lost, and the text typed in the input may be added as a tag too (#1762).

## What Changes

- The suggestion becomes a new tag, and the edit goes on, with its focus, its caret and its list.
- The text typed in the input waits for the hook, as an edit does since #1740: when the focus leaves the input, the text is added only if the hook refuses.
- In mix mode the suggestion replaces the mention it was picked for, also when the caret is elsewhere by then. Before, it was lost when the user had gone on to another field.

It worked when the tests "#1762 …" pass in the three engines. No mark is removed: none recorded this.

## Release notes

- With a slow `suggestionClick` hook, when the user picks a suggestion with Enter and leaves the field before the hook answers, only the suggestion is added. Before, the unfinished typed text was added as a tag too.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: a suggestion picked in the input is never for a tag that is edited later.

## Impact

- **Source**: `askSuggestionClick()` and `selectOption()` in `src/parts/suggestions.js`, `onFocusBlur()` in `src/parts/events.js`, `prefixedTextToTag()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: `suggestionClick`.
- **Issues**: resolves #1762.
