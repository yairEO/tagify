# Design

## Cause

Outside a shadow root, the browser reports the web component in place of the field in it, both as the target of an event and as the focused element. When the component is the tag element itself, the field and the tag look the same. `isFieldInTag()` left the tag element out, and `onWindowKeyDown()` asked only whether the focused element is a tag.

A click has the same cause: `onDoubleClickScope()` looked for a field at the target of the click (#1697), which is the component.

## Decision

`isFieldInTag(node, inner)` compares the tag with the element that really has the focus (`getFocusedInside`, from #1686) in place of the one the browser reports. Its callers in the list, in `onKeydown` and in `onFocusBlur` are right with no change. `onWindowKeyDown()` asks it once, and Backspace, Delete, Enter and Tab act on the tag only when the tag itself has the focus. ArrowDown is left to a number field or a text there by the check of #1685, which now finds the field, and is prevented only on the tag itself.

`isForFieldInTag()` passes the start of the event's path as `inner`: `beforeinput` goes to the element whose step the browser is about to undo, which need not have the focus (#1672).

`onDoubleClickScope()` reads the start of the path too. One caller gives it a copy of the event without `composedPath`, so it falls back to `target`. It also still asks whether the component itself is editable: a component in an editable element of a tag passes no editability into its shadow root (seen in the three engines), and a click on its text would start an edit.

Rejected: to make `isNodeTag()` false while a field in the tag has the focus. It is a public helper, and most of its callers ask about the element, not about the focus.

## The situations

Old and new code side by side in Chromium, Firefox and WebKit, with real clicks and keys, in the three modes, with and without `a11y.focusableTags`, with the list open and closed. In the component: `<input>`, `<textarea>`, `contenteditable`, `<button>`.

| Situation | Before | After |
|---|---|---|
| Backspace, Delete in a field, normal and mix mode | the tag is removed | the field gets the key |
| Backspace on a button there, normal and mix mode | the tag is removed | nothing, as on a button in any tag |
| Enter in a field or on a button, with `a11y.focusableTags` | an edit of the tag starts | the field or button gets the key |
| Enter in a field, mix mode | a line break in the text (Chromium), or an edit | the field gets the key |
| cut and paste in a field, mix mode | goes into the text | stays in the field |
| a click on a field, select mode | the focus goes to the text of the value | the field keeps the focus, and all of the above holds |
| the tag itself has the focus: Backspace, Enter, Tab | acts on the tag | the same |
| Tab and Shift+Tab, Space, Escape in a field, normal and mix mode | | the same |

## Left alone

- A closed shadow root: no script outside can look into it. Tagify still takes the field for the tag there, and Backspace removes the tag.
- Going from the text of the edited tag to the field in the same tag: the tag is replaced, and the field loses its text. Older, seen in the three engines: #1771.
- With `dropdown.enabled: 0`, a click on a field in such a tag opens no list in normal mode, as before. On a plain field in a tag it does.
- A web component inside an `<option>` of a customizable `<select>` in a tag: a click in it now starts an edit in select mode, which it did not before. By reading.
- A click on a button in such a tag starts an edit in select mode, as on a button in any tag (#1697).
- A component whose shadow root has `delegatesFocus: true` can't have the focus itself: `focus()` on the tag, as after the removal of the tag before it, goes to its field, and the next Backspace is for that field. Before, it removed the tag. By reading.
- A click on a `<label>` in the shadow root, in select mode, starts an edit, as on one in any tag. By reading.

## Not verified

Safari and Firefox on a real desktop, and keyboards of phones. The tests ran in Playwright's builds.

## Open Questions

None.
