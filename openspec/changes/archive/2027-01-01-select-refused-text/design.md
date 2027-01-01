# Design

## Cause

`addTags()` puts a refused text back and the caret after it. Only the branch of `onInput()` for a typed delimiter selected the text afterwards; the places that handle Enter did not.

## Removing a line first

The call in `addTags()` that places the caret cannot just go: after a paste the caret belongs at the end. But the line of `onInput()` that selected the text goes, and `addTags()` does it for every caller.

## Decision

The maintainer decided on 2027-01-01: select the refused text after Enter. Not chosen: keep the caret at the end.

`addTags()` selects the text that goes back when its internal argument `keepInvalidInput` is `'select'` and the input has the focus. A typed delimiter, Enter, Tab and a chosen suggestion pass it, and the blur when the text was selected already. A paste and ArrowRight pass `true`, as before.

- **Tab** shares its lines with Enter in `onKeydown()`, and the focus stays in the field, so the same text would join.
- **A highlighted suggestion** that is refused (over `maxTags`, blacklisted, or a duplicate with `dropdown.includeSelectedTags`) joined the next value after Enter in the same way. The timer of `selectOption()` put the caret at the end again, and now leaves it when the input kept the focus: `addTags()` has placed it. Not after an edit or with `dropdown.clearOnSelect: false`, where `addTags()` does not place it. A click on a suggestion takes the focus from the input, so nothing is selected and the timer puts the caret at the end, as before. Where the page keeps the focus in the input during that click (it prevents `mousedown`), the text is selected.
- **The blur**: when the user switches to another window, the input stays the active element and the blur confirms the refused text again, which put the caret at its end. It now stays selected if it was. Selecting it always was tried, and a review found that a user who switches windows in the middle of a word lost that word with the next key. Where the browser does not tell the selection in a shadow root, the caret goes to the end, as before. When the focus goes to another element, nothing is selected.

The focus check is narrower than the one `onInput()` had: the input itself must have the focus, not anything in `<tags>`.

Rejected, the first version: a function `selectRefusedText()` called after each `addTags()` of a confirming key. It selected whatever the input held, also when nothing was refused. Three reviews found text that the next key then deleted: text left in the input while a tag was edited, and text typed while a slow `beforeKeyDown` hook waited after Enter in an empty field.

A blind outline by an agent that saw only the issue and the old code had the design that stayed: select inside `addTags()`.

## Recorded, not coded

- After a paste, a click on a suggestion, or ArrowRight with `autoComplete.rightKey`, typing on still joins the refused text. The specs ask for the caret at the end there.
- With `dropdown.clearOnSelect: false`, text that stays after a choice is not selected, refused or not: the setting asks to go on with it.
- A second Enter within 100 ms of a refusal in the open list deletes the refused text: the list still counts as open, nobody prevents the key, and its line break replaces the selection. Before, the line break acted as a delimiter and the text came back. Seen in the three engines. No wrong tag is saved.
- A slow `suggestionClick` hook, a click on a refused suggestion, and a listener that focuses the input from a timer of its own: the caret may be at the start of the text. By reading, not tried.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.
- A real switch of windows: the test fires the events that a browser fires then.

## Open Questions

None.
