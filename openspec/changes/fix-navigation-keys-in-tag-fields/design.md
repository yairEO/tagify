# Design

## Cause

The list's `onKeyDown` (`src/parts/suggestions.js`) listens on `window` and prevents the navigation keys wherever the focus is inside Tagify. Since #1634 it leaves Enter, Tab and ArrowRight to a field inside a tag, but not these.

## Decisions

- **The list leaves every key but Escape to such a field**, instead of naming six more keys. Of the others it handles, Backspace already did nothing there (#1633).
- **Escape still closes the list**: the field has no use for it, and it is the only key that closes the list from there.
- **Only a form field or an editable element keeps the navigation keys.** `isFieldInTag` is true for anything focused inside a tag, a × or a button of a custom template included. Those use no arrow keys: left alone, the keys would scroll the page, so there they still move the highlight, as before. The × is reached with Shift+Tab from the input, with `a11y.focusableTags`. A first version excepted only the ×; the review found the button.

## The situations

Old and new code side by side in Chromium, Firefox and WebKit, with the list open, in normal and select mode: `<input>` of the types `number`, `text` and `range`, `<select>`, `<textarea>`, and an element with `contenteditable`. In each the key now does what the browser does with it, and the highlight stays. The one case not seen is `contenteditable` in select mode in Firefox: the check's field was gone before the first key, with the old code too. In mix mode the list closes when such a field gets the focus. It can be opened again from a `range` or a `<select>` with ArrowUp (Chromium, Firefox), and Home then acted on the list; now it acts on the field.

## Left alone

- A field inside the shadow root of a web component in a tag: the list sees only the component, which is no form field, so the navigation keys still move the highlight. By reading; #1679 is the same limit for a paste.
- ArrowDown in such a field while the list is closed opens the list in normal and select mode, besides acting on the field (`onWindowKeyDown`). By reading.
- An `<input>` that uses no arrow keys (a checkbox, `type="button"`) counts as a field: with the list open the keys now do what they do with it closed, and may scroll the page. Naming those types was not worth the code. By reading.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
