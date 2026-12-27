# Design

## Cause

The `tag` template, and `setContentEditable()` when a field is locked or unlocked, make the text of a select-mode value editable unless its data has `editable: false` (#1711). Neither looks at `readonly`. A click starts no edit, because `onDoubleClickScope()` does look at it, but the caret is in the text, and `onFocusBlur()` saves what was typed as a new value.

## Decision

Both places ask one helper, `isTextLocked(tagData)`: `editable: false`, or a `readonly` that is not falsy. Everything else that #1711 added (the `tabindex`, the keys that would scroll the page) follows from the attribute that the template writes. Its reasons are in the archived change `lock-select-text-that-is-not-editable`.

With `backspace: 'edit'`, Backspace started an edit of a read-only tag, in select mode with the list open and in normal mode always. The two key handlers now skip a tag with the `readonly` attribute, as the one of mix mode and a double-click do.

`editTags: false` still lets the user type over the value (asked in #1722). There the typed text does not filter the list; it replaces the value when the field is left. The maintainer decided on 2026-12-27 to keep this. `userInput: false` stops it, and the README now says so.

Rejected:

- A guard in `editTag()`, as for `editable: false`: apps would notice. `addEmptyTag({ readonly: true })` would leave an empty tag that nobody can fill or remove, and with a template that does not write the `readonly` attribute a click would set `state.editing` without an edit.
- To read the `readonly` attribute of the tag, as `onDoubleClickScope()` does: the template has only the data.
- To use the helper in `onDoubleClickScope()` and `onWindowKeyDown()` too: they also cover a custom template that writes the attribute itself, so nothing would become shorter.
- To save nothing from the text of a locked value in `onFocusBlur()`: with a template that writes `contenteditable` itself, the typed text would stay on screen while the field holds the old value, and text typed in an edit that the app opened could be lost.

## Situations

Tried in Chromium, before and after: a value with `readonly: true`, the same with `enforceWhitelist` and with `a11y.focusableTags`, reached with a click and with Tab, then typing with the list closed, Backspace with the list open, select all and typing, and a choice from the list. After: only the choice changes the value. With `backspace: 'edit'`, Backspace and then typing, with the list open and closed, in select and normal mode: the read-only tag stays.

## Recorded, not coded

- The list still replaces a value with `readonly: true`, as before. To lock the whole field there is the `readonly` attribute of the field.
- Backspace with the list open leaves a read-only value in place, as in normal mode, where it removes one with `editable: false`.
- `tagify.editTag(tagElm)`, called by the app, still edits a read-only tag, in every mode.
- A custom `tag` template that writes `contenteditable="true"` itself can still be typed in. One that does not write the `readonly` attribute can still be edited with a click, in every mode; the README tells templates to write it.
- A custom template that shows the value another way (`Ann (admin)`): a click and leaving the field saves that text as the value. This is older, and the same for a value that is not read-only.
- After `replaceTag()` gives a read-only tag `readonly: false`, the tag keeps the attribute, so Backspace with `backspace: 'edit'` no longer edits it, as a double-click already did not (#1735).
- In select mode, `addEmptyTag({ readonly: true })` right after `removeTags()`: the removal ends later and locks the empty text, so the user cannot fill it. Seen in Chromium, where it worked before; in Firefox it did not work before either. Without the removal it can be filled.

## Not verified

- Safari and Firefox on a real desktop, and keyboards of phones. The tests ran in Playwright's builds.

## Open Questions

None.
