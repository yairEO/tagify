# Design

## Cause

Both cases come from `2026-12-27-keep-focus-after-tag-edit`: `onEditTagBlur` finds that the user went on to another element, so Tagify no longer moves the focus itself.

- **A refused duplicate.** `onEditTagDone` ends with `reCheckInvalidTags()`, which replaces a refused tag that has become valid. That runs inside the `blur`, before the browser gives the clicked tag the focus, so the element that was to get it is gone.
- **`focusable: false`.** The rule "`<tags>` hands the focus on to the input in normal mode" holds only while `focusable` is on (`onFocusBlur`).

## Decisions

- **`focusMovedOn` holds the element, no longer `true`.** `onEditTagDone` can then follow `__tagifyReplacedBy`, which `replaceTag()` already leaves on the old element, and focus the new one.
- **Only while nothing has the focus** (`document.activeElement == document.body`, true during the `blur` in the three engines, also in a shadow root): a listener of `edit:updated` may have focused another field, which keeps it.
- **Not in `reCheckInvalidTags()`**: it runs after every removal too, and knows nothing about where the focus is going.
- **With `focusable: false`, a click on `<tags>` does not count**, as in mix and select mode: the edited tag gets the focus, as it did before.

## Left alone

- A click on a button or field that a custom template puts inside the refused duplicate: it is replaced with its tag, and nothing has the focus. Before the fix for #1677 the edited tag had it. A listener of `edit:updated` that itself calls `replaceTag()` on the clicked tag, while that stays refused until the next check, ends the same way. By reading.
- An edit that empties the tag, ended by a click on a refused duplicate: the emptied tag is removed later, and the duplicate is replaced only then, while it has the focus. The same happens after any other removal, and did before the fix for #1677. By reading.

## Not verified

Safari and Firefox on a real desktop.

## Open Questions

None.
