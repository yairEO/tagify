# Design

## Cause

`state.hasFocus` stays set after an edit that Enter ends, so that Tab goes on from the field (#1649). `onWindowKeyDown` therefore ignores a key while another field has the focus. For a field in a closed shadow root the browser names only the web component, which is no field, so ArrowDown opened the list. The open list takes Backspace as "remove the last tag".

## Decision

A focused web component outside Tagify counts as another field, unless it is around Tagify. `getFocusedInside()` has already looked into the open shadow roots, so what is left is a component with a closed one, or one that has the focus itself: the key is for it in both cases.

A component around Tagify does not count: a box in it, such as a `<dialog>` in its closed shadow root, gets the focus when the focused element is gone, and ArrowDown there opens the list (#1649). `isAround()` goes up through shadow roots and slots, which `contains()` does not see: Tagify may be in a shadow root of its own, or in the `<slot>` of a panel that a dialog component is built from. The second review found the slot missing.

`isAround()` replaces `isInsideTag()` of #1771, which came with #1783 while this was open: that one looked only into the shadow root of the tag itself, and `isAround()` answers the same there.

Rejected:

- "A web component without a `tabindex` can't have the focus itself, so a field in it has", the first version. The review found it wrong: a scrolling component can have the focus, and so can a box in the closed shadow root of a dialog component around Tagify. ArrowDown no longer opened the list there.
- Clearing `state.hasFocus` after Enter. Tab then no longer goes on from the field (#1649).
- A guard in the list's own `onKeyDown`. The list would still open.

## Left alone

- In a component with an open shadow root, an element that is no field and has the focus (a slider made of a `<div>`): its keys still reach Tagify, as for such a `<div>` without a component.
- A field in the closed shadow root of a component that is around Tagify: it can't be told from a box there, so its keys still reach Tagify, as before: ArrowDown and then Backspace there still remove the last tag.
- A closed shadow root on an element that is no web component (a `<div>`), as before.
- A field in a closed shadow root inside a tag, as before.
- In select mode, a field in a closed shadow root still loses the focus when a slow `beforeRemoveTag` hook answers (recorded with #1763).

## Not verified

Desktop browsers: the tests ran in Playwright's builds.

## Open Questions

None.
