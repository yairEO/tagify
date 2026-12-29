# Design

## Cause

`placeCaretAfterInsert()` puts the caret in the input between two of its children, the pasted text and the tag. From there Backspace in Firefox deletes the element after the caret, also in a plain `contenteditable`. And `onKeydown()` takes any caret between two children for one right after a tag, which `backspace: false` protects.

## Decision

When Backspace is pressed in the input with the caret right after a text node, `onKeydown()` first puts the caret at the end of that text: the same place for the user. This happens before the `beforeKeyDown` hook, since a late hook answers after the browser has acted.

`target.contains(nodeBeforeCaret)`, where `target` is what has the focus, is needed twice:

- A focused tag, or a field inside a tag, keeps the key. A first version asked `DOM.input.contains()`, and the key then deleted text outside the field.
- In a shadow root, Chromium and WebKit say that the caret is next to the host. The caret would leave the field for the text before the host.

## Rejected

- Placing the caret inside the pasted text in `placeCaretAfterInsert()`: the `input` event of the paste then takes a pasted `@text` for a tag being typed (found for #1797, not tried again).
- Placing it at the end of `onPaste()`, after that event, as an outline made from the issue alone proposed. About as many lines, but it leaves out text that a program inserts with `injectAtCaret()` or `addTags()`, and by reading only.

## Limits

- In a shadow root, with `backspace: false`, Chromium and WebKit still delete nothing with Backspace, anywhere in the text. That is older, and has its own issue, #1831.
- Backspace whose key the browser does not name (some phone keyboards) is not covered.
- An element that is not a tag right before the caret, such as a `<b>` that a program injected, is not covered.
- `onMixTagsInput()` places its caret in the text itself after a deletion next to readonly tags (#1760). It could now leave that to this code; not changed here.
