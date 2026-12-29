# Design

## Cause

`classList.add()`, `remove()` and `toggle()` throw on a name with a space, and `contains()` never finds one. `closest('.' + classNames.tag)` becomes a selector for a descendant.

## Decision

- No call or line can go: each one that fails sets or reads the state it is there for. So each is swapped in place for `hasClasses()`, `toggleClasses()` (both from #1803) or `classNames.tagSelector`. This adds no lines.
- `tagHide` and `dropdownItemHidden` are swapped too, though the issue saw no difference with them. With two classes in `tagHide` a tag on its way out was no longer recognised, and the edit of another tag saved it again.
- `toggleClasses()` keeps a class that another setting which marks the element has too. Without this, correcting a refused text took `ring-2` from the tag, Tagify no longer saw that the tag was being edited, and the text typed so far was saved. This is the one extra case: 6 lines, 3 of them comments. A class that the app takes away with the public `toggleClass()` always goes, as before: the third review found that one. It reads the settings, so it is called with `.call(this, …)`, as `isNodeTag()` is.
- `toggleClasses()` returns at once when the element is already as asked, which is most calls while the user types, and reads the settings only when it removes classes. `Set.prototype.difference()` would shorten that part, but Chrome has it from 122, and Tagify supports 111. In Chromium a call that changes nothing takes 0.1 µs, as `classList.toggle()` does, and setting and removing a class 7 µs.
- `tagSelector` holds all classes of `tag`, and `getTagElms()` uses it. With the first class alone, a double click on the text of a tag found the text, not the tag, when both have the class `flex`.
- `getLastTag()` filters the tags instead of building a `:not()` selector, which cannot hold several classes.

Rejected:

- Keeping only the first class in `applySettings()`. The user's other classes would be lost.
- Noting on each element which settings are on, the first version. The reviews found that a tag made by the template, one whose attributes are rewritten and the clone that Escape brings back each needed a line of their own to keep the notes right.

A blind outline named the same swaps, about 30 lines changed and none added, and left out `tagHide`, `dropdownItemHidden` and the shared classes.

## Left alone

- The `…Selector` properties of the other settings use the first class, as before: a custom template may write only that one.
- A class name that is no valid CSS selector, such as `px-2.5` or `hover:bg-blue`, in a setting that is used in a selector (any class of `tag`, the first of the others). It also fails with one class.
- Two states of which one has no class besides those of the other, such as `'ring'` and `'ring blue'`: when the second ends, `ring` goes too. The classes alone do not tell whether the first is on. Only for `tagEditing` and `tagInvalid` is this repaired, where typed text would be saved: while the user types in a tag, it is being edited, so `onEditTagInput()` sets that state again (2 lines). What remains: `tagLoading()` ended by the app during an edit, with `'ring'` for `tagEditing` and `'ring busy'` for `tagLoading`, until the next key; and one text for both `tagInvalid` and `tagNotAllowed`, as with one class. `/code-review` found this one.
- A state that repeats a class which the app itself gave the element: it goes when the state ends. When the app takes such a class away while the state is on, the other classes of the state stay until it ends the next time.

- A web component tag that becomes allowed while it is loading, with `ring` in both `tagNotAllowed` and `tagLoading`: the other class of `tagLoading` stays on it.
- A setting whose classes all happen to be on an element through two others counts as on, and its classes stay when those end.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
