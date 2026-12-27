# Design

## Cause

Both are in `src/tagify.js`. When a tag has gone, `removeNode()` in `removeTags()` calls `reCheckInvalidTags()`, which looks at every refused tag in the page, also one that is being removed itself: one still fading out, or a later one of the same call. That one is no duplicate any more, so `replaceTag()` puts a valid element in its place. The removal then finds its own element already out of the page, and stops.

`replaceTag()` also rebuilds `tagify.value` from the elements in the page (`updateValueByDOMTags()`). It skips those with the class `tagHide`, but only a tag that fades out had that class. The later tags of one call did not, so they came back into the value.

## Decision

- `reCheckInvalidTags()` skips a tag with the class `tagHide`.
- `removeTags()` gives that class to all tags it removes at once, before the first one goes.

With a custom `classNames.tagHide` of several classes the tags still go, but a duplicate comes back as before. Only the fade of a single tag throws with such a name (`classList.add`), as before; removing several at once, or without a transition, worked and still does. That is why the class is not added with `classList` here.

Rejected:

- Skipping by `__removed` in the data, which all removed tags have already. A tag that the user emptied and the `beforeRemoveTag` hook kept can hold it too: given a refused text through `editTag()`, it would then stay refused for good. It would also leave `b` in the value.
- One re-check after the last tag of a call has gone. It does not help with two clicks, and leaves the order of the events to change.

## Situations

Old and new code compared in Chromium, in 35 situations. The result differs only where a removed tag used to come back:

- one call, and a click on each ×, in normal and mix mode, for a duplicate and for a tag refused for `maxTags`
- a tag and one of its two duplicates: the other duplicate becomes valid
- a duplicate that is being edited when both are removed
- a duplicate that fades out while an edit of the other tag ends
- `a` and `b` of `a, b, a` removed together, in normal and mix mode

The same as before: the duplicate given first, a transition of 0, `removeTags(tags, true)`, a hook that answers late for the duplicate or rejects it, select mode, and a tag emptied, kept by the hook and edited again.

## Found, not changed

`removeTags(['a', 'a'])`, by text, finds the first `a` both times, so its kept duplicate is not among the removed tags and becomes valid.

## Review

`/code-review` ran on the first version, and found that `classList.add` throws on a custom `tagHide` with a space, before any tag has gone: fixed. `tagify-review` and the ponytail review, each by an agent that did not write the change, ran on the final code of `src/`: no fault in the code, and three corrections of texts.

## Not verified

Nothing.

## Can the tests fail?

All 3 fail on the code before the fix. Without the skip in `reCheckInvalidTags()` the first two fail. Without the class, the first and the third fail.

## Open Questions

None.
