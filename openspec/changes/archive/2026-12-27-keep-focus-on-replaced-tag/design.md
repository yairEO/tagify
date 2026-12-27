# Design

## Cause

Both cases come from `2026-12-27-keep-focus-after-tag-edit`: `onEditTagBlur` finds that the user went on to another element, so Tagify no longer moves the focus itself.

- **A refused duplicate.** `onEditTagDone` ends with `reCheckInvalidTags()`, which replaces a refused tag that has become valid. That runs inside the `blur`, before the browser gives the clicked tag the focus, so the element that was to get it is gone.
- **`focusable: false`.** The rule "`<tags>` hands the focus on to the input in normal mode" holds only while `focusable` is on (`onFocusBlur`). That function also gives the input the focus when the focus goes from inside the field to `<tags>`, whatever `focusable` is, but it never hears of this one: the edited tag has been replaced by then.

## Decisions

- **`focusMovedOn` holds the element, no longer `true`.** `onEditTagDone` can then follow `__tagifyReplacedBy`, which `replaceTag()` already leaves on the old element, and focus the new one.
- **On to the last replacement**: a listener of `edit:updated` may have called `replaceTag()` on the clicked tag too.
- **Only for a click on the tag itself.** A first version also focused the new tag after a click on a button or a field inside it, and Backspace, meant for the field, then removed the whole tag. Now nothing has the focus, and the next key does nothing.
- **Only while nothing has the focus** (`document.activeElement == document.body`, true during the `blur` in the three engines, also in a shadow root): a listener of `edit:updated` may have focused another field, which keeps it.
- **Not in `reCheckInvalidTags()`**: it runs after every removal too, and knows nothing about where the focus is going.
- **With `focusable: false`, a click on `<tags>` does not count**, as in mix and select mode: the edited tag gets the focus, as it did before.

## Left alone

- A click on a button or a field that a custom template puts inside the refused duplicate, or on its text while a refused edit of it is open: nothing has the focus. Seen in the three engines. Before the fix for #1677, with `a11y.focusableTags`, the edited tag had it, and the next Backspace removed that tag.
- A click on the × of the refused duplicate: the tag stays, since it is replaced between the press and the release. Seen in the three engines, the same before the fix for #1677. It has its own issue.
- An edit that empties the tag, ended by a click on a refused duplicate, in normal mode: the emptied tag is removed later, and the duplicate is replaced only then, while it has the focus, which is lost. Seen in the three engines, the same before the fix for #1677. It is a fault of its own, with its own issue.

## Review

- First version: `/code-review`, `tagify-review` and the ponytail review, by agents that did not write the change. All three found that the focus was taken from a field a listener had focused.
- Second version, the whole change: `/code-review`, and `tagify-review` with the questions of the ponytail review. No fault in the code; the wording of this plan was corrected.
- After that review, the button in the tag and the listener that replaces it were run in the three engines instead of only read. `/code-review` of the code that then focused the tag after a click on a field in it found the Backspace fault.
- Seen in the three engines, in normal and mix mode, with and without `a11y.focusableTags`: the clicked duplicate has the focus once it is valid.
- `src/` as merged, the whole change: `/code-review`, and `tagify-review` with the questions of the ponytail review. No fault in the code. The test of the field pressed Backspace, which in WebKit goes back a page when nothing has the focus; it presses Delete now.

## Not verified

Safari and Firefox on a real desktop.

## Open Questions

None.
