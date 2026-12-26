# Design

## Cause

`replaceTag()` (`src/tagify.js`) wrote the marks of a refused tag (`getInvalidTagAttrs()`) into its data, over its own `class` and `title`. Two places then threw data away to get rid of the marks:

- `reCheckInvalidTags()` replaced a tag that became valid with `{ value }`, or with a copy of the data that a refused edit had saved in `__preInvalidData` (#1624).
- `onEditTagBlur()` (`src/parts/events.js`) deleted `title` and `class` after an allowed edit, or restored them from that copy.

## Decision

**The marks go to the template only**, as `prepareNewTagNode()` already does for a new tag. The data stays clean, so a tag that becomes valid keeps its own data without the internal properties (`dataProps`), and the clean-up in `onEditTagBlur()` goes. What follows from it:

- `__preInvalidData` becomes a flag: the text of that tag was edited, so `reCheckInvalidTags()` checks it too.
- `reCheckInvalidTags()` reads the data from before the edit (`__originalData`) of a tag that is being edited, since typing writes unchecked text into its data. The edit ends when the tag becomes valid. Before, it ended too, unless the text typed so far was refused by its `value`. An edit is open while the element has the class `tagEditing`: `__originalData` can outlive it, since `replaceTag()` called without data copies it.
- `replaceTag()` marks a tag whose `__isValid` is `false` too, which it is while the edit of a refused tag is open: the class that marked it is no longer in the data.
- A tag that became valid gets `__isValid: true`, without which its next edit is refused in a field that holds `maxTags` tags.

Rejected:

- Storing the data of a refused new tag in `__preInvalidData`, as the issue suggests. That property also makes `reCheckInvalidTags()` check the text, and a test of #1624 pins that a tag refused when it was added becomes valid by its `value` alone. The stored copy is also from before `transformTag`.
- For an edit that is open when its tag could become valid, two other ways were tried. Checking the typed text too saved text nobody had confirmed. Letting the edit go on, with a new check when it ends, accepted a tag that the app had refused through `replaceTag()` as soon as the user pressed Escape, and a tag whose `__originalData` outlived its edit was never checked again. Both had more code.
- Changing only `reCheckInvalidTags()`. A tag that `replaceTag()` marked, which the README describes for a check on the server, would then stay marked as refused after it became valid.

## Situations

Old and new code compared in Chromium, in 20 situations, some of them on the first version of the fix. The data is kept, where the old code lost it, in:

- normal and mix mode, a refusal as a duplicate and for `maxTags`, two duplicates of one tag, with `transformTag`, and after a `beforeRemoveTag` hook that first refused
- a duplicate being edited when the other tag is removed, and one whose edit ended with Escape before the other tag was removed
- a tag that `replaceTag()` marked as refused, then made valid by a removal or by an edit
- an allowed edit of a valid tag, and of a duplicate
- a refused edit made again, and one opened again

In select mode only an allowed edit differs: with `keepInvalidTags` it keeps `class` and `title` too.

## Found, not changed

Removing a tag and its kept duplicate together, by code or by two quick clicks on their ×, leaves the duplicate in the field, valid (#1681). The old code does the same, with only its `value`.

In mix mode a kept refused tag is written to the original field. After a reload it is an accepted tag, since `parseMixTags()` checks no blacklist (#1682). This was already so for a tag refused when it was added; the data of a refused **edit** held the marks, which kept it marked after a reload, and no longer does. Such data saved by an earlier release still holds the marks, and nothing cleans it any more: a tag loaded from it stays out of `tagify.value`, until it is removed or the saved data is corrected.

Any re-check makes a tag valid that the app had refused through `replaceTag()`, since Tagify's own checks accept it (#1683). One more case leads there now: the user empties such a tag, and the `beforeRemoveTag` hook answers late or rejects. A `class` in the data of a refused tag that is the one of `tagEditing` makes the re-check throw; nothing in Tagify writes it there. A `validate` that returns `false` gives the title "false" after a re-check (as before).

## Not verified

Nothing.

## Review

`/code-review` ran on the first version. `tagify-review` and the ponytail review, by agents that did not write the change, ran on each of four versions, the last on the final code of `src/`. They found faults in the first three, all in what happens to an open edit or to a tag edited again later; that part was replaced by a simpler one. On the final code: nothing to fix, and the two rare cases recorded above.

## Can the tests fail?

7 of the 8 tests fail on the code before the fix. The eighth, `replaceTag()` ending an edit after typing, guards what worked: it fails when `__originalData` is read of a tag whose edit is over. Each condition of the fix, taken out in turn, makes at least one test fail.

## Open Questions

None.
