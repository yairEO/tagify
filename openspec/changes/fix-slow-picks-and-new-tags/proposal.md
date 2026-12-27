# Proposal

## Why

Three older faults, found while fixing #1726, #1727 and #1728. In each, something is saved that the user did not choose:

- With a `suggestionClick` hook that takes a moment to answer, a suggestion chosen while editing a tag becomes a new tag, and the unfinished typed text is saved in the edited one (#1740).
- In mix mode, the item of `dropdownItemNoMatch` makes a tag of the whole text of the field (#1741).
- A refused text in the tag of `addEmptyTag({ value: 'x' })` saves `x` (#1742).

## What Changes

- An edit waits for the answer of the `suggestionClick` hook. Then the suggestion replaces the tag, or, when the hook refuses, the typed text is saved, as with a fast hook.
- The "no match" item makes a tag of the typed mention.
- The tag of `addEmptyTag()` is saved only when the user confirms its text and it is allowed, also when a `value` was given.

It worked when the tests "#1740 …", "#1741 …" and "#1742 …" pass in the three engines. No mark is removed: none recorded these. The test "the list takes keys again after a suggestion was chosen with a slow click …" expected the extra tag of #1740, and now expects one tag.

## Release notes

- `addEmptyTag({ value: 'x' })`: when the user confirms the given text unchanged, the tag is now saved, and `edit:updated` fires. Before, it was shown but was not in the value. Escape removes the tag, as it does for `addEmptyTag()`. Before, it stayed on screen and was not in the value.
- While a `suggestionClick` hook has not answered, the tag that is being edited keeps its old value.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: an edit waits for the `suggestionClick` hook.
- `mix-mode`: what the "no match" item adds.
- `keyboard-and-focus`: Escape in a new tag with a given `value`.
- `validation`: when the tag of `addEmptyTag()` is saved.

## Impact

- **Source**: `askSuggestionClick()` (new) and `selectOption()` in `src/parts/suggestions.js`; `onEditTagBlur()`, `saveEditedTag()` and Escape in `src/parts/events.js`; `addEmptyTag()` and `updateValueByDOMTags()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: `addEmptyTag` and `suggestionClick`.
- **Issues**: resolves #1740, #1741 and #1742.
