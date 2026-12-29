# Design

## Cause

`onKeydown` in `src/parts/events.js` checks `addTagOn` for Enter, but leaves the key to the list while that is open. The list's own handler, `onKeyDown` in `src/parts/suggestions.js`, called `addTags()` for the typed text without the check.

A second path adds the text too. For 100 ms after the list closed, `state.dropdown.visible` is still set while the list no longer listens to keys, so nobody prevented Enter. The browser put a line break in the input, which `onInput()` reads as a delimiter. A quick second Enter, or Enter right after the last suggestion stopped matching, went that way.

## Decision

- The list's handler checks `addTagOn` before anything else that Enter does there. With nothing highlighted and no `'enter'`, it only closes the list. It then also leaves `state.actions.selectOption` alone: that guard makes the next blur do nothing for 100 ms, and with `addTagOn: ['blur']` a quick Tab after Enter left the text unsaved.
- `onKeydown` prevents Enter at once when `addTagOn` has no `'enter'`, so no line break is made.

The README already says what `addTagOn` does, so there was nothing to decide about the behaviour.

## Rejected

- A check only around `addTags()` in the list's handler, as the issue proposes (the first version): the quick second Enter and the quick blur above still went wrong.
- Removing the `addTags()` call from the list's handler, so that only `onKeydown` adds: with the default settings Enter in an open list would then only close it.
- Leaving the list open on that Enter: Enter closed it before, and the issue does not ask for another behaviour.

## Lines per case

Another agent outlined the smallest fix from the issue and the old code alone: the one condition around `addTags()`. This change adds 11 lines to `src/`, comments included:

- 6 in the list's handler. They replace that condition, and also cover the quick blur, after which the typed text was not saved.
- 5 in `onKeydown`, for the quick second Enter. Without them the text still becomes a tag, which is what #1801 reports.

## Recorded, not coded

- Tab in the open list with nothing highlighted leaves the field without adding the text, though `addTagOn` has `'tab'`. Older than this change, now #1814. The same happens on a quick Tab after the Enter of this change: the text stays in the input.
- The hook `suggestionClick` is no longer called for this Enter. It was called without a suggestion, and there is none to choose.
- With the template `dropdownItemNoMatch`, Enter on its highlighted item adds the typed text whatever `addTagOn` holds: that item stands for the typed text, and is chosen like a suggestion.
- A phone keyboard that sends Enter as a line break without a usable `keydown` may still add the text. Not tried, and older than this change.

## Not verified

- Desktop Safari and iOS. The tests run in Playwright's WebKit.
- Keyboards of phones.

## Open Questions

None.
