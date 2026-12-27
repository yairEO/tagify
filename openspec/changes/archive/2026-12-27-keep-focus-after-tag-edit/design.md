# Design

## Cause

An edit ends in the `blur` of the tag's text. `onEditTagBlur` (nothing changed) and `onEditTagDone` (saved) then focus the tag that takes the place of the edited one (`a11y.focusableTags`), or place the caret after it, whatever ended the edit. After Enter that is right: the text that had the focus is gone. After a click on another field it cancels the click. In mix mode the caret is inside an element with `contenteditable`, so placing it moves the focus as well.

## Decisions

- **`e.relatedTarget` of that `blur` decides.** It is the element that gets the focus, and is empty after Enter, which only calls `blur()`.
- **Elements inside Tagify keep the focus too.** #1677 names a field outside. A click on Tagify's input or on another tag had the same fault, from the same line.
- **Five cases behave as before**, because the element that gets the focus is of no use to the user:
  - a part of the edited tag: it is replaced together with the tag;
  - a part of the list: saving the edit closes the list (`dropdown.closeOnSelect`);
  - the × of another tag: the click removes it with its tag;
  - `<tags>` itself in mix and select mode: only normal mode hands the focus on to the input, and there the click now reaches it;
  - the input of mix mode without a press of the mouse or a finger: this is Select All. In Chromium and WebKit it selects the whole field instead of the text of the tag (#368). With `a11y.focusableTags` the edited tag takes the focus back, so the next key reaches that tag alone and not the whole field.
- **A press counts for 100 ms.** `state.pressedAt` is cleared only by a click in the field. A right-click, or a drag that ends outside, leaves it set, and a later Select All then looked like a press (found in review). The browser moves the focus in the same task as the press, and nobody selects all within 100 ms of one.
- **In mix mode, when the focus moved on, `replaceTag()` inserts the new tag before it removes the old one.** A caret in the text of the old tag falls back to the place of the removed element: with `replaceChild` that is before the new tag. A button of the page that calls `addMixTags()`, `addTags()` or `injectAtCaret()`, and that ended the edit, would then insert before the edited tag. Placing the caret after the tag hid this. Not after Enter: the caret would already be where `placeCaretAfterNode` puts it, and Chromium then gives the input no focus. Normal mode has no caret between its tags, and select mode finds its value by the first tag, and for a moment there would be two.
- **`onInputDOMChange` places a caret only while `state.hasFocus` is set.** After Enter right before a mix-mode tag, the next replacement of that tag took this path, which took the focus back as well (found in review).
- **`onEditTagDone` gets a third argument** instead of reading a state: only the blur knows, and the other caller (a suggestion chosen during an edit) keeps its behaviour.
- **Fixing #368 here was tried and taken out.** Limiting Ctrl+A to the text of the tag needs the right key per keyboard layout and per system, and does not cover "Select all" in the context menu.

## The situations

Old and new code side by side in Chromium, Firefox and WebKit, before the five exceptions were added: the three modes; an edit that changed nothing, was saved, was refused (reverted, kept as an invalid tag, or left open), or emptied the tag; ended by a click on an `<input>`, an element with `contenteditable`, a `<button>`, a `<div>` with `tabindex`, an empty part of the page, Tagify's input, another tag, its ×, the edge of the edited tag, or by Enter or Tab. Where the focus went to another element, it stays there now. The tests cover the exceptions.

On the final code, a button that inserts after an edit, with the three methods: as before with the default settings. With `a11y.focusableTags` it used to insert before a changed tag, and now inserts after it. After an edit that changed nothing it still inserts before the tag, as before.

## Left alone

- A click on an empty part of the page, or by reading in an `<iframe>`, during an edit: the `blur` does not differ from the one after Enter, so the focus still comes back.
- A listener of `edit:beforeUpdate` or `invalid` that moves the focus, after Enter: Tagify takes it back. By reading.
- With a `suggestionClick` hook that answers late, a click on a suggestion during an edit ends the edit first, and the suggestion becomes a new tag. By reading.
- With `keepInvalidTags`, and in normal mode `a11y.focusableTags`, an edit ended by a click on a refused duplicate that the edit makes valid: that tag is replaced during the blur, so the focus is lost. By reading.
- A mix-mode tag that Enter put at the start of a line, whose edit ends with a click on another tag: `state.hasFocus` stays set, so the caret can still take the focus. The next edit of that tag is not affected. By reading.
- `state.hasFocus` is false after a click inside a shadow root. An app that then calls `replaceTag()` on such a tag, while the user types in the input, gets the caret one line up. By reading.
- A page whose own `mousedown` listeners take more than 100 ms: a click in the input of mix mode behaves as before this change.
- A click on the × in another Tagify field, during an edit: the first field takes the focus back, as before.
- Normal mode with `focusable: false` and `a11y.focusableTags`, a click on the padding during an edit: `<tags>` keeps the focus. By reading.
- #368, and #1697 (Tab after a click on the value of a select field).

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
