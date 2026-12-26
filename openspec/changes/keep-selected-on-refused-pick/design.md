# Design

## Cause

With `createInvalidTags: true` a refused value gets a tag element, and in select mode `addTags()` puts the first element it gets in the place of the selected one. The change for #1624 made an exception for text typed over the value, with an argument that only `onFocusBlur` passed.

## Decision

`addTags()` decides by itself, for every call that adds what the user gave (`keepInvalidInput`): while an allowed value is selected, a refused one makes no tag. The argument is gone.

A call from an app's code still replaces the value, as `createInvalidTags` says. So does a pick while the selected value is itself a refused one: there is nothing good to keep.

## Answers of the maintainer (2026-12-26)

1. The selected item is kept when the user picks a blacklisted suggestion. The other option was to leave it as it was.

## Review (2026-12-26)

`/code-review`, and an agent that did not write the change with `tagify-review` and the ponytail instructions, which ran 45 situations in Chromium on the code before and after. Fixed, with a test: when a listener of `invalid` cleared the field, the refused text was put into the input, and was selected when the focus left.

A second agent reviewed the final code with `tagify-review` and the ponytail instructions. It found that `removeTags()` called by a listener of `invalid` removed nothing, since the element is replaced after the event. The change for #1627 (`__tagifyReplacedBy`), merged meanwhile, covers it, and a test here holds it.

Known, not changed: such a listener that calls `removeTags('apple')`, by value, after the user typed to filter the list and pressed Enter removes nothing, also with `createInvalidTags: false`. And a refused value that follows an allowed one in one paste into an empty field still replaces it.

Known, not changed: when the user types to filter the list and a `suggestionClick` or `beforeKeyDown` hook answers late, the blur saves the typed text as an edit before the pick is refused, so that text stays selected. The design of `keep-select-value-on-refusal` names the same.

## Not verified

Desktop browsers: everything ran in the builds Playwright ships.

## Open Questions

None.
