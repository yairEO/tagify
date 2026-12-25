# Design

## Cause

A key event that leaves a shadow root has the host as its `target` once it was handled. Two places in `src/parts/events.js` read `e.target` that late, to blur it:

- `onEditTagkeydown`, for Enter and Tab, in a timer.
- `onKeydown`, for Escape, after the promise of the `beforeKeyDown` hook. With the default hook the callback still runs during the event, so only a hook that answers later is affected.

`blur()` on the host takes the focus from the element inside it in Chromium and WebKit, but not in Firefox. In those two it takes the focus from whatever has it inside the host by then, also another field.

## Decisions

- Read the target before the timer or the promise, and keep the rest. The timer stays: it lets the list choose the highlighted suggestion first.
- Escape is fixed here too: it is the same cause, one word away. The issue names only the edit.
- `onInputIE` also reads the event in a timer, and is left alone: it is for Internet Explorer, which has no shadow roots.

## Relation to #1614

It is merged, and this change is based on it. It finds the caret for a paste in a shadow root; the target of a key is not part of it, and it named this defect as left open.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
