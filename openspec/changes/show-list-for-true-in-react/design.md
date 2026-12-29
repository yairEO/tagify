# Design

## Cause

The effect of `showDropdown` in `src/react.tagify.js` calls `dropdown.show(true)`. `show()` takes its argument as the text to filter by, so it looked for "true".

## Decision

`true` becomes `undefined`, with which `show()` takes the text typed in the field, as it does when the program calls `dropdown.show()`. One line changes, none is added. A blind outline by another agent chose the same line.

## Rejected

- Removing the argument: a string would no longer filter the list, which the README documents.
- `''` in place of `undefined`: it would list suggestions that do not match the typed text.
- Treating `true` in `dropdown.show()` itself: the README documents a String there, and only the component passes a boolean.

## Recorded, not coded

- `showDropdown` on the first render does nothing, for `true` and for a string, as before.
- When the user closes the list while the prop stays `true`, it opens again only after the prop has changed.
- In mix mode the whole list opens, also while a tag such as `@ab` is being typed: `show()` without text does the same there.
- As before, the field gets the look of a focused field also when no list can open, such as in a disabled field.

## Not verified

- Desktop Safari and iOS. The tests run in Playwright's WebKit.

## Open Questions

None.
