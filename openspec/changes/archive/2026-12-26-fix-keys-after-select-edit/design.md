# Design

## Cause

`onEditTagBlur` replaces the tag inside its `blur`. `focusout` is then dispatched on an element that is no longer in the field, so `onFocusBlur` never sets `state.hasFocus` to `false`, and `onWindowKeyDown` acts on every key of the page.

## Decision

`onEditTagBlur` clears the state and closes the list before the edit ends, whatever way it ends, when the focus goes to an element outside the field and its list. The branch of the refused edit (#1637) loses its own copy. The list counts as inside: an option gets the focus while a `suggestionClick` hook waits, and the state would stay cleared after the choice, since `onFocusBlur` returns early then.

Not when `relatedTarget` is empty, as after Enter: `onWindowKeyDown` then still opens the list on ArrowDown, and makes Tab go on from the field. Without the focus state, Tab went back to the value in Chromium and Firefox, and to the first field of the page in WebKit.

So the state may stay set with the focus elsewhere: a listener focuses a field after Enter, or Tab leaves the page and comes back to its first field. `onWindowKeyDown` therefore returns while a form field, a button or an editable element outside Tagify and its list has the focus. It names them, and does not ask for "any element outside": `<body>`, a modal `<dialog>` or another box around the field gets the focus when the focused element is gone, and an option can have it too. Two earlier versions, "not `<body>`" and `tabIndex >= 0`, broke ArrowDown there.

Limits: a link, an element that is focusable by its `tabindex` alone, and a custom element whose inner field has the focus are not recognised, and a list that is already open still takes the keys when a script moves the focus from `<body>`, both as before. When Tagify itself is inside an editable element, ArrowDown after Enter no longer opens the list; nor does it when the focus falls on a focusable box with `contenteditable="false"` around the field. The class `tagify--focus` stays while the state does, until a click elsewhere or until Tagify gets and loses the focus.

Rejected: a `focusin` listener on `document`, as `onClickAnywhere` for clicks. It does not see a move inside one shadow root, and would close lists in every mode.

## The situations

Run in the three browsers, on the code before and after, in select and normal mode, with and without `a11y.focusableTags`: Tab with nothing typed, with an allowed, a refused and an emptied text; Enter with an allowed and a refused text; Enter with a listener that focuses the next field; a script that focuses it during the edit; a click on it, with and without a typed text; Tab from the last field of the page. After each: ArrowDown, ArrowDown, Enter.

## Review (2026-12-26)

Of the first version (8ad7660). `/code-review`: a list that a script left open could no longer be closed with Escape (fixed: it closes); a refused edit keeps the class when the window or an iframe takes the focus, where `relatedTarget` is empty, as an accepted edit does (kept: telling it from Enter costs Tab its place after a window switch).

`tagify-review` and the ponytail instructions, by an agent that did not write the change, in Chromium. Its findings are fixed, with a test each: ArrowDown and Tab after a pick in a modal dialog, a list that no longer took keys when the focus moved inside the field, and keys after a slow click on an option while a hook waits.

Of the second version (534e3c8), again `/code-review` and an agent that did not write the change, with both instructions. Fixed, in the one line above: a contenteditable next field was not recognised, ArrowDown was dead in a focusable box around the field, and Tab from an option went to the next option.

A third agent, on the version after that (dd11c49), with both instructions: a search field in the header of the list was taken for another field (fixed, with a test).

Seen, older, not changed: with `a11y.focusableTags`, the end of an edit gives the focus to the tag, also when the user clicked or tabbed to another field.

## Not verified

Desktop browsers: everything ran in the builds Playwright ships. Tab into the browser's own toolbar was replaced by a script that focuses the first field after Tab from the last one.

## Open Questions

None.
