# Design

## Cause

Chromium and WebKit fire `click` on the closest element around both the place of the press and that of the release. After a drag out of the field that element is outside `<tags>`, so `onClickAnywhere()` took it for a click outside. Firefox fires it in the field, where the press began.

## Decision

`state.pressedAt` is set by a press in the field and cleared by the click that ends it there. When a click arrives outside while it is set and the focus is in the field, the press began in the field: `onClickAnywhere()` clears it and does nothing else. Three added lines and a comment.

Each condition alone is wrong. After a right-click `pressedAt` stays set, so a click outside after an edit that changed nothing would not close the list. The focus alone is the third design below.

## Rejected

- **Removing the listener.** It is what closes a list that a script opened without the focus, and the list after an edit that changed nothing with `a11y.focusableTags`.
- **Listening to `mousedown` instead of `click`** (#1413, one word). A press on the page's scrollbar is a `mousedown` without a `click`, and in Chromium it leaves the focus in the field: dragging the scrollbar closed the list and removed the focus class, in normal and mix mode. Tried in the three engines with visible scrollbars in Chromium.
- **Ignoring the click while the field has the focus** (one condition; the blind outline chose it too). With `a11y.focusableTags`, a click outside after an edit that changed nothing gives the tag the focus back, and the list stayed open. So did it after a click on a button that prevents `mousedown`, as in an editor's toolbar.

## Limits

- After a press that ends in no click (a right-click), `pressedAt` stays set. The next click outside is then ignored if it leaves the focus in the field: one on a button that prevents `mousedown`, or one after an edit that changed nothing with `a11y.focusableTags`. A second click closes the list. Clearing it at each press on the page would take a listener on the document.

## Not verified

- A real iPhone or Android phone. A tap fires `mousedown` and `click` on the same element, so nothing should change there.

## Open Questions

None.
