# Proposal

## Why

In mix mode a program can keep a tag with the `beforeRemoveTag` hook, but the browser itself deletes the tag on Delete, and Tagify only noticed it afterwards. So the hook was not asked, and the tag was gone (#1766). The same in the three engines for Backspace at the start of the text after a tag (`x [[a]]| z`), for Control+Backspace there, and for a selection with tags that is deleted or cut. Only Backspace with the caret between the tag and the text asked it.

## What Changes

- With a `beforeRemoveTag` hook, each of these deletions waits for it. When it rejects, nothing is deleted, the selected text included. When it resolves, the browser deletes, and undo brings the tag back.
- For several tags in a selection the hook is asked once, with all of them.
- Without such a hook nothing changes.

It works when the tests "#1766 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

A program with a `beforeRemoveTag` hook in mix mode is now asked in more cases, and with more than one tag in the array. Line for the release notes: "In mix mode, the `beforeRemoveTag` hook is asked before Delete, Backspace or a cut removes tags, a selection with several tags included."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: a deletion waits for the hook.

## Impact

- **Source**: `onMixTagsBeforeInput()` and the new `askBeforeDeletingTags()`, `deleteMixRange()` and `noteTags()` in `src/parts/events.js`, with `keepPlaceBeforeTag()` and `deleteTextInRange()` in `src/parts/helpers.js`; `removeTags()` in `src/tagify.js` gets an internal argument for a removal that is agreed already; the warning about a failed hook moves from `removeTags()` to `warnOfHookError()` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `beforeRemoveTag`.
- **Issues**: resolves #1766.
