# Design

## Cause

`getAttributes()` writes every property of a tag's data as an attribute, so `readonly: false` becomes `readonly="false"`. The styles, `onDoubleClickScope()` and the handlers of Backspace look only whether the attribute is there. `prepareNewTagNode()`, behind `addTags()`, removes a false `readonly` from the data first; `replaceTag()`, the mix-mode parser and `addEmptyTag()` do not.

## Decision

`createTagElem()`, which all of them call, leaves a false `readonly` out of the copy of the data that the template gets. The tag's own data keeps it.

`prepareNewTagNode()` still removes it from the data: a test of #950 says that `addTags()` does not save it.

Rejected:

- To remove it from the data in `createTagElem()`, and nothing in `prepareNewTagNode()`: one place instead of two, but `replaceTag()` and mix mode would then save something other than what the app gave.
- To skip it in `getCustomAttributes()`: that also serves the items of the list, and a custom template that asks `'readonly' in tagData` would still see it.
- To compare the attribute with `"false"` in the styles and each handler: many places, and HTML itself counts the attribute as set whatever its value.

## Situations

Tried in Chromium before and after, in normal, select and mix mode, with `replaceTag()` giving `readonly` as `false`, `0`, `null`, `undefined`, `true` and not at all: the ×, a double-click, typing, and the field. Only `false`, `0` and `null` changed: they now act as no `readonly`. So does an empty text (by reading), as `addTags()` and `removeTags()` already took it.

## Recorded, not coded

- `aria-readonly` is written only by `addTags()`: a tag that `replaceTag()` makes read-only has the `readonly` attribute without it, as before.
- The text `"false"` counts as read-only, as it does in `addTags()`.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
