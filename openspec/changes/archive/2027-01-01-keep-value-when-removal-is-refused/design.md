# Design

## Cause

After Tab, the text of the value has the focus, and no edit has started. The key handler of the open list (`onKeyDown` in `src/parts/suggestions.js`) removes the whole value on Backspace, but does not prevent the key, so the browser deletes a letter too. Nobody notices when the value goes. When the hook refuses, the shorter text stays, and the blur saves it as typed text.

## Decision

The handler prevents the key at once, before any hook is asked, when it is about to remove the value. A call inside the hook's callback would be too late: the browser has deleted the letter by then.

Only while the text is still that of the saved value, compared as the blur does in `onFocusBlur`. After Tab and `x`, a plain `preventDefault()` would keep `applex` when the hook refuses, and leaving the field would save it. Before this change Backspace deleted the `x`, and `apple` stayed.

## Rejected

- Removing a call or a line: the fault is a missing call, and without the removal the letter still goes.
- Writing the old text back after the refusal: more code, and it would undo what the user typed while a slow hook waits.
- Not asking for the removal once the user typed in the value: without a hook, Backspace would then delete a letter where it removes the value today.

## Lines per case

Another agent outlined the smallest fix from the issue and the old code alone: the same call in the same place, without the comparison, and it named the typed letter as a case that gets worse. This change adds 6 lines: 4 for the basic fix (a comment, the condition, the call and a blank line) and 2 for the typed letter (a comment and the comparison).

## Recorded, not coded

- Backspace after Tab and `xy` deletes the `y` when the hook refuses, and leaving the field saves `applex`. As before: the user typed it.
- With `backspace: false` or `'edit'`, and with the list closed, Backspace deletes a letter, and so does Delete. The hook is not asked there: it is typing (with `enforceWhitelist` the text is locked, and both keys remove the whole value, without cutting it).
- When a `beforeKeyDown` hook refuses the key, the letter now stays as well: the key is prevented before the hook is asked, as Enter is.
- A space typed at the start or end of the value cannot be deleted with Backspace when the hook refuses, since the comparison trims, as the blur does. Nothing wrong is saved: leaving the field trims it. Without the trim, the letter would go again in a custom template with spaces or line breaks around the text.
- A custom template whose text is not the saved one still loses a letter. Leaving such a field already saves the template's text, without any key.

## Not verified

- Desktop Safari. The tests run in Playwright's WebKit.

## Open Questions

None.
