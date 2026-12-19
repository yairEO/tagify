# Proposal

## Why

With `createInvalidTags: false`, a value that fails validation creates no tag and, when the user gave it, goes back to Tagify's input. Nothing says why: a duplicate only flashes the existing tag, and a refusal by `pattern`, `validate`, `maxTags` or the whitelist shows nothing. Tagify fires no event either, so the app cannot explain the refusal. With `createInvalidTags: true` the same value fires `invalid`.

#1593 reported the caret after the returned text (typing on joined the next value to it). The maintainer closed it as not a bug on 2026-12-19: a user who pressed Enter sees that no tag was made. The missing reason is the problem, and became #1605.

## What Changes

- `prepareNewTagNode()` (`src/tagify.js`) fires `invalid` when it refuses a value with `createInvalidTags: false`, with `e.detail` holding `data` (the value as Tagify checked it) and `message` (the reason), and `tagify`, which every event gets. There is no `tag` and no `index`, since no tag element is made and the value never enters the list.
- It fires on every path that refuses the value, as in the default mode: typed, pasted, chosen, written to the field from outside, `dropdown.selectAll()`, `addTags()` from code. As for every event, nothing is heard while the constructor loads the initial value: the listeners are bound after it.
- The README rows of `invalid` and `createInvalidTags` say so.

No mark is removed: none recorded this. Five tests are added to `tests/validation.spec.js`.

## Breaking changes

A correct program can observe it: an `invalid` listener now runs with `createInvalidTags: false` too. Line for the release notes, confirmed by the maintainer on 2026-12-19:

- With `createInvalidTags: false`, a refused value now fires `invalid`. Its `e.detail` has no `tag` and no `index`, so a listener that reads `e.detail.tag` must check that it exists.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: a refused value fires `invalid` with `createInvalidTags: false`.

## Impact

- **Source**: `src/tagify.js` (`prepareNewTagNode`), one line. `dist/` is rebuilt at the next release as usual.
- **README**: the rows of the event `invalid` and the setting `createInvalidTags`.
- **Issues**: resolves #1605.
- **React wrapper** (`src/react.tagify.js`): unchanged; its `onInvalid` prop now also runs in this mode.
