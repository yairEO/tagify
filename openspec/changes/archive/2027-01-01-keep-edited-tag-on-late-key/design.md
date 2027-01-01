# Design

## Cause

`askSuggestionClick()` in `src/parts/suggestions.js` takes the tag that is edited when it is called for the one the suggestion was chosen for. For Enter it is called only once `beforeKeyDown` has answered, and by then the user may have opened another tag.

## Decision

`onKeyDown` of the list reads the edited tag at the key. When another tag is edited by the time the hook answers, it tells `askSuggestionClick()` that the suggestion is for no edit. The code of #1762 then does the rest: a new tag, and the edit goes on. Five lines of code are replaced by five, plus one line of documentation.

Nothing could be removed instead: the tag edited at the key has to reach `askSuggestionClick()`.

## Rejected

- Passing the edit as it was at the key. Enter itself ends an edit before a late hook answers, so a suggestion chosen for a tag or a select-mode value was dropped.
- Calling `askSuggestionClick()` at the key, before `beforeKeyDown` has agreed: the hook `suggestionClick` would be asked for a key that may be cancelled.

## Blind outline

Another agent outlined the fix from the issue and the old code alone: the same parameter, with `isInTag` instead of a new variable, so one line less. It left out a suggestion chosen during the edit of one tag when another is edited by the answer: that other tag was still replaced.

## Recorded, not coded

Both were there before, both are older bugs with issues of their own:

- In normal mode the typed text `foo` becomes a tag too, when the focus leaves the input before `beforeKeyDown` answers, with or without an edit: #1861.
- In mix mode, when the user types in the other tag before the answer, the typed tag `@foo1` stays text, and the suggestion is added elsewhere: #1862. The other tag is no longer replaced.

## Not verified

- Desktop Safari and iOS. The tests run in Playwright's WebKit.

## Open Questions

None.
