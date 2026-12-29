# Design

## Cause

`classList.contains('bad red')` is always false, `classList.toggle('bad red')` and `classList.add('bad red')` throw, and `getTagElms('bad red')` built the selector `.tagify__tag.bad red`, which finds nothing.

## Decision

- `hasClasses(elm, classes)` tells whether an element has all the classes of a setting, and `toggleClasses(elm, classes, force)` sets or removes them. Every use of `tagNotAllowed` goes through them.
- `toggleClasses()` does nothing when the element is already as asked. After each edit Tagify removes the marks of a refusal from the new tag, and an allowed tag would lose a class of its own that a refused one has too, such as `rounded`.
- `getTagElms()` stays as it is. Its two callers that ask for refused tags filter all tags with `hasClasses()`, which needs no valid selector.

Rejected:

- `getElementsByClassName()` in `getTagElms()`, the first version. The method is public, and an app may pass it part of a selector, such as `'bad.red'` or `'bad:not(.x)'`, which would then find nothing. `/code-review` found this.
- Looking at the first class only, as `updateValueByDOMTags()` and `onMixTagsInput()` did: with `'rounded bg-red'` every tag with `rounded` counts as refused, and is not saved.
- `matches(classNames.tagNotAllowedSelector)`: it also holds the first class only, and throws on a name such as `bg-red-500/50`.

## Left alone

- The other names in `classNames`. Several of them fail in their own way with two classes; they are not about refused tags, and get an issue of their own.
- A refused tag that Tagify marks as allowed in its own element loses a class that both have. This takes `editTagToggleValidity()` called by an app: Tagify itself renders the tag anew.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
