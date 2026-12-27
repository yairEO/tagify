# Design

## Cause

The `tag` template gives the text of a select-mode value `contenteditable="true"`, whatever its data says. Tab, or a click, puts the caret there. `editTag()` returns for `editable: false`, so no edit starts, but `onFocusBlur()` saves the typed text as a new value (#1711).

`contenteditable="true"` also allows formatting. `input.normalize()`, which an edit reads the text with, skips the text inside a `<b>`; `onFocusBlur()` reads `textContent`, which has it. So the edit saw no change and brought the bold text back, and the next blur saved it (#1717). During an edit the same difference dropped the bold text.

## Decision

- `editable: false`: the template writes `contenteditable='false' tabindex='0'`. `setContentEditable()`, which runs when a field is locked or unlocked, when `userInput` is set and when a value is removed, follows the same rule. The attribute is written as `'false'`, not left out, because `src/tagify.css` styles `[contenteditable]`: the value looks as before.
- That text has the focus but takes no key, so the browser would act on some: Space scrolls the page by a screen, and ArrowUp and ArrowDown, which opens the list, by a line (seen in the three engines); Home and End would go to its top or bottom, where they moved the caret before. `onWindowKeyDown()` keeps these from the browser, and Backspace, with which some browsers go back a page. Going back was not seen in Playwright's WebKit here, not even with the focus on the page itself.
- `contenteditable='plaintext-only'` for the text of a value and for a tag being edited: the browser then keeps formatting out by itself. Chrome 51, Safari 5 and Firefox 136 have it, so every browser that `browserslist` in `package.json` names does. In an older Firefox a tag could not be edited.

Rejected:

- To start the edit as soon as the user types. It would replace the comparison of the texts in `editTag()` (#1707), but apps would notice. Today, `x` typed over `{ value: '1', name: 'Ann', id: 7 }` after Tab fires `add` and `change` and saves `{ name: 'Annx', value: 'Annx' }`; typed after a click it fires `edit:beforeUpdate`, `edit:updated` and `change` and saves `{ value: '1', name: 'Annx', id: 7 }`. And it does not fix #1711, where no edit may start.
- To read `textContent` in `editTag()`: it counts the text of an icon that an app added (#1707).
- To stop Ctrl+B and formatted pastes with listeners: more code for what the attribute does, and a drop would need its own.
- To leave the text of a value with `editable: false` without `tabindex`: the input is hidden while a value is selected, so no key would reach the field.

## Situations

Old and new code side by side in the three engines, 1,080 runs each: 6 kinds of field (select mode, the same with `enforceWhitelist`, with `editable: false`, with that and `a11y.focusableTags`; normal mode; mix mode), reached with a click (select mode also with Tab), 12 ways to go on (nothing, typing, spaces, Shift+Enter, undo, redo, select all, delete all, keys in the middle, paste, inserted lines, copy and paste), and 3 ways to leave. In the 648 runs without `editable: false`, the text, the saved field and the events are the same.

With `editable: false`, the text and the field stay as they are, unless the user chooses an item from the open list, or removes the value there with Backspace.

## Recorded, not coded

- With the list open, Backspace still removes a value with `editable: false`, as it did before and as it removes such a tag in normal mode. With the list closed it does nothing.
- Page Up and Page Down on that text, and Space and ArrowDown on a focused tag itself (`a11y.focusableTags`, or after a choice with `enforceWhitelist`), scroll the page. The second is older, and the same for every tag.
- A custom template with an `<input>` as the text of the value, and `editable: false`: once the field was locked and unlocked, that input no longer gets Space, Backspace, Home and End. Tagify writes and reads this text as the content of the element, so such a template does not work today either.
- A value whose data has `readonly: true`, or any value with `editTags: false`, can still be typed over (#1722).
- A custom `tag` template that writes `contenteditable="true"` itself can still be typed in with `editable: false` (until the field is locked and unlocked), and takes bold text until its edit starts. The same template ignores `userInput: false` today.

## Not verified

- Safari and Firefox on a real desktop, and keyboards of phones. The tests ran in Playwright's builds.

## Open Questions

None.
