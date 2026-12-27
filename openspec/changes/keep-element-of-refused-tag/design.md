# Design

## Cause

`reCheckInvalidTags()` (`src/tagify.js`) called `replaceTag()` for a refused tag that has become valid. That takes the old element out of the page, with the focus and with the × that the mouse is pressed on. A browser fires `click` only when press and release are on the same element.

## Decisions

- **Draw the tag with its template, then change the old element to match** (`updateElement`). Taking off the class and the `title` alone would be shorter, but a custom template may show the reason, an icon or an attribute of its own for a refused tag, and these would stay on the valid tag.
- **A child that is equal (`isEqualNode`) is not touched.** With the default template a refused tag and a valid one have the same children, so nothing inside the tag changes. Taking the × out and putting it back would lose the click as well.
- **Children are matched in order, one level deep.** Compared by place, a reason or an icon that goes from before the × would shift every child after it, and the × would be replaced. For deeper levels see "Left alone".
- **Attributes are cloned.** `setAttribute` can throw on a name that the HTML parser accepts, such as `@click`.
- **Another kind of element is replaced.** The name of an element cannot be changed, and a template may give a valid tag an `<a>` and a refused one a `<span>`.
- **A tag whose own edit is open is still replaced.** The listeners of an edit are on the tag's text, and the edit has to end (`2026-12-26-keep-data-of-refused-tags`).
- **`removeTags()` looks again whether the tag is refused, also when its element is the same.** It notes "refused" before it asks the `beforeRemoveTag` hook, and then leaves `value` alone. It used to see that the tag had become valid by its new element. Without this, a tag that became valid while the hook waited left the page but stayed in `value` and in the field.
- **The code of #1710 in `onEditTagDone`, which moves the focus to the element that replaced the clicked tag, stays.** It is not needed any more for the case it was written for. Others need it: a listener of `edit:updated` that calls `replaceTag()` on the clicked tag, which has a test, a click on the padding of a refused tag whose own edit is open, and a template that gives a valid tag another kind of element.

## Compared with the code before

Old and new `src/` side by side in the three engines, in normal and mix mode, with and without `a11y.focusableTags`: the tag `a` is edited to `az`, and the edit ends with a click on the × of the duplicate, a click on the duplicate and Delete, a double-click on it and typing, or Enter; the duplicate's own refused edit is open while the first tag is removed; and `removeTags(duplicate, true)` waits for its hook while the first tag is removed. Tags, `value`, the field, the focus and the events are the same, except for the click on the ×, which now removes the tag. A click on the duplicate itself now also fires Tagify's `click` event, and with `editTags: 1` opens its edit, as a click on any tag does: before, the element was gone at the release.

## Review

- First version, `/code-review`: five faults, all fixed, each with a test. The × after a reason, `@click`, the kind of element, typed text in the `remove` event, and an edited tag that came back when `removeTags()` also got a tag that stays.
- The first review's fixes, `tagify-review` and the ponytail review: both found that the data of the `remove` event had changed for a tag that an edit emptied. It is read again only for a replaced tag, as before, and has a test. No other fault.
- The same code, `/code-review`: a template that writes the internal `__tagId` into the ×. See "Left alone".
- The next version, `/code-review` and `tagify-review` with the questions of the ponytail review: the `remove` event of a duplicate that became valid while the hook waited still had the reason of the refusal in its data. Fixed, with a check in its test.
- `src/` as merged (189d291), the whole change: `/code-review`, and `tagify-review` with the questions of the ponytail review. No fault in the code. A missing test was added.

## Left alone

- A custom template whose × moves on the page when the tag becomes valid, because a reason beside it is gone: the mouse is then released next to the ×, and the tag stays. Seen in the three engines.
- A custom template that puts the × inside another element which also shows the refusal: that element is replaced, × included. Seen in the three engines.
- A press on the × of a duplicate whose own refused edit is open: that tag is replaced, so the click is lost. Seen in the three engines; the same before this change.
- A custom template that writes `__tagId` into the ×, or into a child around it: a tag gets a new id whenever it is drawn, so that child is replaced. The README does not name this property.
- A template that gives a valid tag another kind of element: when the duplicate becomes valid because another tag is removed, it is replaced and loses the focus, as before (by reading).
- Classes that Tagify or the app puts on the element at run time (`tagLoading()`), and attributes an app adds: they go when the tag becomes valid, as they did with the old element.

## Not verified

Safari and Firefox on a real desktop.

## Open Questions

None.
