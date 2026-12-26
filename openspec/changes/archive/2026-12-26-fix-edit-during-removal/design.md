# Design

## Cause

`removeTags()` (`src/tagify.js`) collects the tag elements, then calls the hook. The end of an edit puts another element in the place of the tag: `replaceTag()` from `onEditTagDone()` for a new text, and the clone `__originalHTML` for an unchanged one (`onEditTagBlur()`) and for Escape (`onEditTagkeydown()`, both `src/parts/events.js`). The removal then works on an element that is no longer in the page.

A refused tag has the same fault without any hook: Tagify takes it back after a second, from a timer that holds the element, and an edit cancelled before that puts another one in its place.

The same happens after the hook agreed: the element stays in the page during the hide transition (300 ms), and an edit that ends then replaces it.

## Decision

The removal wins over the edit. The user asked for it, and a tag still being edited when the hook agrees was already removed. The maintainer chose this on 2026-12-26, over removing the tag only when its text is unchanged, and over blocking the edit. In select mode it also means that a value typed over the old one goes, while one chosen from the list stays.

- `replaceTag()` and the two places that put the clone back leave `__tagifyReplacedBy` on the old element. Once the hook agrees, `removeTags()` follows it to the element that is shown, and the `remove` event carries that element and its data.
- A refused tag that an edit made valid has to leave `value` too, so the removal is no longer `silent` for it.
- A refused tag removed by a `silent` call is not followed to a valid one. That is how `postProcessNewTagNode()` takes a refused tag back, and a tag the user corrected meanwhile is no longer refused.
- A removal that is asked for after the edit, with the old element of the tag, does not follow to a valid one either: an app may keep the element that `invalid` gave it and remove it later, and the user has corrected the tag since. After an edit that changed nothing it does follow: the tag leaves `value`, so it has to leave the screen.
- A tag that is being edited when the hook agrees is removed without the transition, unless it is such a refused tag: there the end of the edit saves the correction, as before.

Rejected:

- **Finding the tag by `__tagId`**: `createTagElem()` gives each new element a new id.
- **Leaving the link in `onEditTagDone()` only**: a tag that the app replaces with the public `replaceTag()`, or that `reCheckInvalidTags()` makes valid, would still stay. In select mode a value chosen from the list is safe, because `addTags()` empties the field before `selectTag()`.
- **Blocking the edit while the hook waits**: a hook may never answer, and an edit that began before the removal needs the above anyway.

## Recorded, not coded

- An edit that starts during the hide transition would still bring the tag back, as before. A double-click on the shrinking tag starts none in the three browsers, so only a call of `editTag()` can.
- A refused tag that Tagify takes back stays when its edit is cancelled during the hide transition, as before: the clone is put back after the removal chose its element. It is not in `value`.
- When the tag is still being edited as the hook agrees, `remove` gives the data from before that edit, unless the edit began before the removal was asked for: then it gives the text typed so far.
- The `remove` event gives the index that the tag had when its removal was asked for, so `-1` for a refused tag that was corrected meanwhile.
- In select mode in Chromium, Escape after typing in the value throws in `replaceChild` and saves the typed text, with or without a hook, as before (#1639). Firefox and WebKit restore the value. While a hook waits, the removal is then lost too.
- A removal asked for with the old element of a tag is not followed in two rare cases, and the tag stays, as before: a refused tag whose first edit was cancelled and whose second one corrects it while the hook waits, and a valid tag whose refused edit was reverted by `editTags.keepInvalid: false`, which gives it a new id.

## Open Questions

None.
