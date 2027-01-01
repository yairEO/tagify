# Design

## Cause

After Tab, the text of the value has the focus, and the input is hidden. The key handler of the open list (`onKeyDown` in `src/parts/suggestions.js`) removes the value on Backspace, and the focused text goes with it. The ×, and Backspace on it or on an enforced value, hand the focus to the input with `focusInputOnceRemoved()`; this one did not.

## Decision

It calls `focusInputOnceRemoved()` too, in select mode. That waits for the `beforeRemoveTag` hook, and leaves the focus alone when the user is in another field by then (#1763). When the hook refuses, the input is still hidden and the focus stays in the text.

## Rejected

- Removing a call or a line: the fault is a missing call.
- `focus()` in a timer, as #1410 had it in `onWindowKeyDown`: that handler does not remove this value, and a timer does not wait for a late hook.
- Calling it in every mode: in normal mode the input has the focus already, and a late hook would take the focus back to it after the user clicked elsewhere on the page.

## Lines per case

Another agent outlined the smallest fix from the bug and the old code alone: the same call in the same place. This change adds 6 lines to `src/parts/suggestions.js` and removes 2 (one added line is the import, one a comment, two are braces), and adds `export` in `src/parts/events.js`. No extra cases.

## Recorded, not coded

- When the `beforeRemoveTag` hook refuses, Backspace still deletes one letter of the text, and leaving the field saves `appl` for `apple`. As before this change, in Chromium, Firefox and WebKit.
- A button or a link loses the focus to the input when the user went on to it before a slow `beforeRemoveTag` hook agreed, or when a listener of `remove` focused it. New for this key, and the same as for the ×: the requirement asks for it, since a button may belong to the dialog that answers the hook.
- After a click on the edge of the field and Backspace, the list now closes, because the focus leaves `<tags>`. It stayed open before. Typing or a click opens it.
- After Tab and Backspace the list is closed in Chromium and open in Firefox and WebKit, because Chromium fires `blur` while the focused text is removed. As before this change. Typing opens it.

## Not verified

- Desktop Safari. The tests run in Playwright's WebKit.

## Open Questions

None.
