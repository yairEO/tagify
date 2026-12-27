# Design

## Cause

`editTag()` (`src/tagify.js`) clones the tag element into `__originalHTML`. Escape (`onEditTagkeydown()`) and an edit without a change (`onEditTagBlur()`, both `src/parts/events.js`) put that clone back. `getSetTagData()` stores it with `extend()`, which copies what `isObject()` calls an object. `isObject()` left out only `HTMLUnknownElement`, the type of `<tag>`, so any other element became a plain object, and `replaceChild()` threw.

## Decision

`isObject()` leaves out every type whose name ends with `Element`: HTML, SVG and custom elements. By name, as before, so that it also holds for an element of another window (an iframe).

The loop in `EventDispatcher.trigger()` that put the top-level elements of an event back has nothing left to do and is deleted. Its own TODO asked for this. An element given as the data itself still has only its own properties read (#1513, which has a test).

Rejected:

- Storing `__originalHTML` without `extend()`: the next `getSetTagData()` of the same tag would copy it again.
- Leaving elements out in `extend()` only: it asks `isObject()` about both sides of the merge, so the check would be needed twice; with one of them missing, an object merged over an element would write into the element of the page. #1714 was decided the same way.
- `instanceof Element`: false for an element of another window.

## What else changes

Old and new code were run side by side in Chromium: `addTags()` with elements in three modes, elements in the data of a tag, a whitelist item and an event, and the settings `appendTarget` and `insertAfterTag`. The differences are the three under "Breaking changes" in `proposal.md`, and that a template gets the element from the data of a tag.

`applySettings()` still sets `appendTarget` and `insertAfterTag` again after the merge: a shadow root or a text node is no element, and is still copied. Its comment now says so.

## Limit

A registered custom element that gives itself a type name (`Symbol.toStringTag`) without `Element` at its end still counts as an object. With one as the outer element of the template, #1640 remains, and `detail.tag` of an event is a copy. No use of this is known, so it has no code.

## Can the tests fail?

All 4 fail on the code before the fix, the three of #1640 at the first Escape. They use a `<div>` in normal mode, a `<span>` in select mode and an unregistered `<my-tag>` in mix mode.

## Review

On the commit of the fix: `/code-review` found nothing. An agent that did not write the change did `tagify-review` and the ponytail review: nothing to fix in the code, and one comment in `applySettings()` that had become wrong (rated 3 of 5), corrected. It named the limit above (2 of 5) and `addTags()` with an element (1 of 5), both recorded without code. After the reviews only that comment changed in `src/`.

## Open Questions

None.
