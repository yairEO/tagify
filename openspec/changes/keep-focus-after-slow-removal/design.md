# Design

## Cause

In select mode the input is `display: none` while a value is selected, so it can take the focus only once the value is removed (#1322). The four places that give it the focus after removing the value (`onWindowKeyDown()` twice, `onClickScope()`, and the `keydown` handler of an edited tag) did so in a `finally()` of the removal, without looking where the focus was by then. In the other modes the input or the next tag takes the focus at once, so a late hook changes nothing there.

## Decision

`focusInputOnceRemoved()` in `src/parts/events.js` replaces the four copies. It leaves the focus alone when it is in a form field, an `<iframe>` (some editors are one) or a `contenteditable`, also inside a web component. Tagify's own input needs no exception: whether it is given the focus again or not, it has it. Its original field does: a click on its `<label>` focuses it (a known defect), and text typed there would become a tag; the late answer moved the focus on to the input, and still does.

- `closest()` and not `matches()`: the tags of Tagify are `contenteditable="false"`, so the × of another Tagify counts too. Otherwise, with two select fields cleared one after the other, the first answer moved the focus to the first field, and the second answer left it there.
- The input of a Tagify with `userInput: false` has no `contenteditable`, so `[data-can-editable]`, which the default template writes on every input, stands for it.
- A field that cannot be seen does not count. In a dialog where the user types a word to confirm, that text box may still be the active element when the hook answers, although the dialog was just hidden; the focus would then be nowhere (seen in the three engines). In a browser without `checkVisibility()` (Chrome before 105, Firefox before 106, Safari before 17.4) the input takes the focus as before.

Rejected:

- To give the focus only when `<body>` has it: after a dialog whose button answers the hook and stays on the page, the focus would stay on that button.
- To count a button or a link as "another field": the button may be the one of such a dialog. So a user who went on to a button still loses the focus to the input, as before.
- To share the check with `isInOtherField` in `onWindowKeyDown()`: that one counts a button, and no field in a web component, for a reason of its own (a key pressed there is not for Tagify).

## Recorded, not coded

- When the text box of a dialog answers the hook, and the dialog stays visible or is still fading out, the focus stays in that box; before, it went to the input. A dialog that is removed, closed (`<dialog>`) or hidden gives it to the input, as before.
- An `<input type="reset">` or `type="image"`, or a button inside a `contenteditable` element, that answers the hook in a dialog that stays keeps the focus.
- ASSUMPTION: when Tagify is in an iframe and the user goes on to a field of the page around it, the late answer still takes the focus, as before: the iframe cannot see that. To check, try it on such a page.
- A field in a closed shadow root cannot be seen by the check, so it still loses the focus.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
