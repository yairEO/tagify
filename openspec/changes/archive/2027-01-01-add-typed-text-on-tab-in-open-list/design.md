# Design

## Cause

`onKeydown` in `src/parts/events.js` leaves Tab to the list while that is open. The list's own handler, `onKeyDown` in `src/parts/suggestions.js`, does nothing on Tab without a highlighted suggestion. So the browser moved the focus, and only the blur added the text, when `addTagOn` has `'blur'`.

## Decision

`onKeydown` no longer leaves Tab to the list when no suggestion is highlighted (`listIgnoresTab`), and handles it as with a closed list. It reads this at the key, before the `beforeKeyDown` hook, since Tab has to be prevented then. It closes the list itself: without that, the list stayed open over the empty input. It empties the input before both that and `addTags()`, as `onInput` does for a typed delimiter: a listener of `dropdown:hide` or `add` may move the focus, and the blur would add the same text again. That also fixes the same fault with a closed list, for Enter and Tab (#1853).

A highlight counts only while its element is in the list: typing on redraws the list, and `state.ddItemElm` then still points to the old element.

## Rejected

- Removing the early `return` for an open list: the check in the timer below it stops the key too, and without both, Enter would act in both handlers when the `beforeKeyDown` hook is slow.
- Adding the text in the list's handler: for 100 ms after the list closed it does not listen, while `onKeydown` still takes the list for open. A quick Tab after Escape would still leave the text behind.

## Lines per case

Another agent outlined the smallest fix from the issue and the old code alone: the same three conditions and the same `hide()`. This change adds 9 lines to `src/` and changes 3; 3 of the added ones are for the listener that moves the focus (#1853). Two cases are not in the outline, each one condition: Shift+Tab, and a chosen suggestion that waits for a slow `suggestionClick` hook. Without the second, `ban` and `banana` both became tags, where only `banana` did before.

## Recorded, not coded

- Within 100 ms after a suggestion was chosen, Tab on text typed since adds nothing (the guard `state.actions.selectOption`). The focus now stays with the text, where it used to leave without adding it.
- With `createInvalidTags: false`, a refused text goes back to the input, so Tab keeps the focus there until the text is changed or Escape leaves the field. The same as with a closed list.
- With a `beforeKeyDown` hook that answers late, text typed between Tab and the answer is lost with the input's old text. The same as with a closed list, and as Enter there.
- While a chosen suggestion waits for a `suggestionClick` hook that never answers, Tab leaves the field until the user types, and with `addTagOn: ['tab']` the text stays in the input. The same as before this change.
- While Enter or Tab adds the text, `validate`, `transformTag` and the listeners of `invalid` and `add` find the input empty; the text is in the data they get. When one of them throws, the text is lost. Both as with a typed delimiter.
- A `keydown` listener of the page that highlights a suggestion on Tab comes too late: the typed text is added.
- With a closed list, Shift+Tab adds the typed text and keeps the focus. In the open list it leaves the field, as the README says.

## Not verified

- Desktop Safari and iOS. The tests run in Playwright's WebKit.

## Open Questions

None.
