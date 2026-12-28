# Design

## Cause

`selectOption()` reads `state.editing` when the hook answers, not when the suggestion was picked. And nothing tells the blur of the input that a suggestion is on its way, so it adds the typed text.

## Decisions

- **`askSuggestionClick()` compares the tag that was edited at the pick with the one that is edited at the answer.** A different one is passed on as `otherEdit`: `selectOption()` then adds a new tag, and leaves the focus and the list to that edit. Not in select mode, where a suggestion always replaces the value.
- **`state.editing` stays set meanwhile.** `addTags()` reads it to leave the caret in the edited tag.
- **The input waits as an edited tag does**: `pendingPick` on `DOM.input`. `onFocusBlur()` leaves the typed text to it. Typing on withdraws that (`onInput()`), so text typed later is added at once, also when the hook never answers. With `clearOnSelect: false` that text is still there after the choice: it is added then, unless the focus goes back to the input.
- **Text typed after the pick is the user's last word** when another tag is edited by then: the suggestion is dropped, as #1740 decided for text typed in an edit. Without another edit nothing changes there.
- **The picked item is passed on when the list has changed** (`pickedData`), since an edit fills the list again. Not when it is a tag by now, which would be refused as a duplicate.
- **The same suggestion picked twice, as with a double click, is one pick** with two answers: one agreement adds it, also when an app refuses a click while an earlier one is being answered.
- **In mix mode the mention and its caret are kept from the pick**, and put back for the insertion: typing in another tag clears `state.tag`, and `state.selection` is the caret in that tag by then. They are used only while the text node of the mention is in the field and unchanged.
- **`prefixedTextToTag()` leaves the caret in a tag that is edited**, as `addTags()` does. So does now a call of `addTags()` by the app during an edit in mix mode.

Rejected: to set `state.editing` to `false` while the suggestion is added. `addTags()` then takes the caret into the input, which ends the edit. Also rejected: to drop the suggestion when a tag is edited meanwhile. The user picked it, and the hook agreed.

## Situations

A suggestion is picked for `ban` in the input, by click and by Enter. Each was run on the old and the new code in the three engines, with seven sets of settings: the defaults with `enabled: 1` and `enabled: 0`, `includeSelectedTags`, `addTagOnBlur: false`, `closeOnSelect: false`, `clearOnSelect: false`, and mix mode.

| Before the hook answers, the user… | Before | Now |
|---|---|---|
| double-clicks another tag | the suggestion replaces it, and `ban` is added | the suggestion is a new tag, the edit goes on |
| … and types in it | the suggestion is lost, `ban` is added | same as above |
| … and saves it with Enter | the suggestion is lost, `ban` is added | the suggestion is a new tag |
| … after typing on in the input (`addTagOnBlur: false`) | the suggestion is lost or replaces the tag, the text stays | nothing is added, the text stays |
| … after typing on in the input | the text is added, the suggestion replaces the tag | the text and the suggestion are added |
| clicks another field (after Enter) | `ban` and the suggestion are added | only the suggestion is |
| clicks another field, mix mode | the suggestion is lost | it replaces the mention |
| types on in the input | nothing is added, the text stays | same |
| any of these, and the hook refuses | `ban` is added when the input lost the focus | same, once the hook has answered |

## Recorded, not coded

- A hook that never answers leaves the typed text in the input, as it leaves an edit waiting (#1740).
- A late answer still moves the focus to the input when the user went on to another field. Older, opened as #1784. In mix mode a clicked suggestion was lost there before, so for that the jump is new.
- Two suggestions are picked for the same text, and the hook refuses the last one before it agrees to the first: the typed text and the first suggestion are both added. So it was.
- With `dropdown.enabled: 0`, the list of the edited tag is filtered by the text that still waits in the input. So it was with `addTagOnBlur: false`.
- A suggestion that the hook allows and `validate` or the blacklist refuses: the typed text is gone, as with a fast hook. Before, a late hook let the blur save it. So it is with `includeSelectedTags`, when the suggestion is a tag by the time the hook answers.
- With `duplicates: true`, text that Tab completed to the picked suggestion is added on blur, and the suggestion after it. So it was.
- A suggestion is picked twice, and the hook refuses the second click but never answers the first: the typed text stays in the input.
- With `duplicates: true` and `closeOnSelect: false`, a suggestion picked again after a different one is added twice.
- In mix mode, suggestions are picked for two mentions before the hook answers: the first mention stays as text. Older, opened as #1787.
- With `duplicates: true`, a suggestion picked before and after Tab completed its text is added twice.
- The user deletes the typed text after the pick: the suggestion is still added. So it was, unless another tag is edited: then it replaced that tag.
- The app calls `removeAllTags()` or `destroy()` while the text waits, and the hook then refuses: the text, which these leave in the input, is added.
- In mix mode with `createInvalidTags: false`, a refused suggestion throws: the known gap named in `tagify-internals`.
- In mix mode, a list that the app opened without a typed mention: the suggestion is added at the last caret, and the edit of the other tag ends and is saved. When the user typed in that tag first, the suggestion is dropped.

## Not verified

- Safari and Firefox on a real desktop, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
