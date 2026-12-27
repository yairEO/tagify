# Proposal

## Why

With `keepInvalidTags`, a refused duplicate becomes valid when the tag it duplicates is edited or removed. Tagify then replaced its element by a new one, and what the user was doing with the old one was lost:

- the duplicate had the focus: nothing has it any more, and the next key goes nowhere (#1715);
- the user pressed its ×, which also ended the edit that made it valid: the release landed on another element, so the tag stayed and was saved (#1716).

## What Changes

- The tag keeps its element, and only what the template now gives differently is changed: attributes, and children that differ. A template that gives a valid tag another kind of element still gets a new one.

It worked when the tests "#1715 …" and "#1716 …" in `tests/validation.spec.js` pass in the three engines, and fail on the code before the fix.

## Breaking changes

None expected. The template is called as before, with the same data, and gives the same tag on screen. An app that kept a reference to the tag element, or put a listener on it, now still has the right one. For the release notes: with `keepInvalidTags`, a refused tag that becomes valid is the same element as before. A click on it that also ends the edit of the other tag now fires `click`, and with `editTags: 1` opens its edit, as a click on any tag does.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: what happens to the element of a refused tag that becomes valid.

## Impact

- **Source**: `reCheckInvalidTags`, `removeTags` and a comment in `onEditTagDone` in `src/tagify.js`; a new helper, `updateElement`, in `src/parts/helpers.js`.
- **Skills**: `tagify-internals`, "Edit mode".
