# Design

## Cause

`removeTags()` calls `reCheckInvalidTags()`. A tag that the browser deletes goes through `onMixTagsInput()`, and one that a paste replaces through `injectAtCaret()`: neither made that call.

No line can be removed to fix it: the check has to run.

## Decision

- **Call `reCheckInvalidTags()` at the three places where a tag goes without `removeTags()`**: the branch of `onMixTagsInput()` that notices a deleted tag, the method `injectAtCaret()` (a paste with the focus in the field, and `addTags()` over a selected tag), and a paste once the focus has left. In `onMixTagsInput()` it runs before `update({ withoutChangeEvent: true })`, so `change` still waits for the blur.
- **Not while a tag is edited** (`state.editing`). Typing a refused text in the first tag takes it out of `value` too, when `tagInvalid` and `tagNotAllowed` have the same classes, and nothing was deleted.
- **The open list.** `updateValueByDOMTags()`, which the check calls, drew the list again without the text being typed, so Enter made no tag. It has the same condition as `removeTags()` since #1800.
- **A refused edit that is open in another tag.** With the same classes for `tagInvalid` and `tagNotAllowed`, such a tag looks like a refused one, and the check ended its edit. In mix mode the check now leaves it alone when the tag was allowed before the edit.

A blind outline, by an agent that saw only the issue and the old code, found no line to remove either. Its smallest version, about 6 lines, calls the check from the timer of `update()`. It leaves the tag refused for 100 ms, longer while the user types on, and a form submitted in that time loses the data. It named the version chosen here as the other way.

## Rejected

- The check inside `updateValueByDOMTags()`: the check calls that method itself.
- Refusing the tag again when undo brings the first one back. It was written and worked, with 25 lines in `onMixTagsInput()` and a note on the tag element that `swapTagElm()` had to hand on. The maintainer chose to take it out (2027-01-01): the case is too rare for most of the code of the change.

## Recorded, not coded

- Undo of the deletion brings the first tag back, and both are allowed then. Both are saved as tags, and a reload shows the second as its raw code, `[[{"value":"ann"}]]`. Reported as #1858.
- The refused duplicate itself is being edited, and its refused edit is open, when the first tag is deleted: the edit ends with the data from before it, as after a click on the ×. That was decided in `keep-data-of-refused-tags`.
- `addTags()` with `ann` over the selected first `ann`: the new tag is allowed, but `invalid` fired before, since it was checked beside the one it replaces. Before this change it really was refused.
- A `tag` template that shows another text or another kind of element for a refused tag: the check changes the content of the field, so undo stops there, as after any other change by Tagify, and the deletion cannot be undone.
- A `validate` function that throws during the check: no `remove` fires for the deleted tag, and the field is saved only at the next key.
- In normal mode, with the same classes for `tagInvalid` and `tagNotAllowed`, the removal of another tag still ends an open refused edit, as before.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
