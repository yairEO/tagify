# Design

## Cause

With `dropdown.enabled: 0`, `onFocusBlur()` opens the list whenever the input gets the focus. A removal gives it the focus: at the press on the × and again at the click (`onFocusBlur()`, `onClickScope()`), after the `beforeRemoveTag` hook in select mode (`focusInputOnceRemoved()`), and after a key on a focused tag or × (`onWindowKeyDown()`, twice). The `dropdown.show()` in the × branch of `onClickScope()` that the issue names, from reading, is neither in the tag `v4.39.0` nor in `next`.

## Removing a line first

Without the focus at the press, the list opens at the click instead. Without both, the input does not get the focus, which `focusInputOnRemove` promises. So no line can simply go.

## Decision

`focusAfterRemoval()` gives the focus in all five places, and sets `state.isListKeptClosed` while it does. `focus()` fires `focusin` before it returns, so the guard covers that one focus and no other. `onFocusBlur()` reads it twice:

- it does not open the list;
- unless the list is open, it sets `state.hasFocus` to `true` and not to the time. Within 500 ms of that time a click on the input counts, in normal mode, as the click that gave the focus, and opens nothing. Whether the list is open is read from `dropdown.query`: `dropdown.visible` stays set for 100 ms after a key closed the list. `editTag()` sets `true` too.

Rejected:

- To look at `e.relatedTarget` for a ×: in select mode the × may be gone by then, a custom × may not take the focus, and with `a11y.focusableTags` Tab from a × to the input would no longer open the list.
- To close the list after the focus: `dropdown:show` and `dropdown:hide` could fire, and a list that was open would close.
- The option `dropdown.openOnTagRemove` that the issue suggests: nothing asks for the old behaviour, and an app can call `tagify.dropdown.show()` on `remove`.

A blind outline by an agent that saw only the issue and the old code came to the same guard and helper. It left out the click within 500 ms (one line here) and the keys in normal mode (no line more: the two calls go through the helper).

## Recorded, not coded

- In select mode, while the list is open, a click on the × does not reach the × (seen in the three engines, the same before): nothing changes there.
- Tab from a × to the input (`a11y.focusableTags`) opens the list, as any Tab into the field.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
