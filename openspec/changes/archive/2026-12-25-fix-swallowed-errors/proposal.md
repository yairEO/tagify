# Proposal

## Why

Two errors in core paths vanish or are masked (#1563):

- `removeTags()` ends in a catch-all, meant for a `beforeRemoveTag` hook that rejects. It also swallows any error of the removal itself. With an `originalInputValueFormat` that throws, removing a tag leaves `tagify.value` and the tags on screen in disagreement, and nothing is logged.
- `trigger()` logs an error of making the event, then dispatches the missing event, which throws a second, misleading `TypeError` into the caller.

## What Changes

- `removeTags()` (`src/tagify.js`) handles a rejection of the hook only. An error of the removal rejects the promise it returns, and does not stop the rest of the removal. An `Error` of the hook is logged.
- `trigger()` (`src/parts/EventDispatcher.js`) dispatches only an event that was made.
- The README says what the promise of `removeTags()` does.

It worked when the tests titled `#1563` pass; those of a hook that rejects with no `Error` guard what worked before, and the others fail without the fix. No mark is removed: none recorded this.

## Breaking changes

A correct program can observe it. Proposed line for the release notes:

- An error thrown while tags are removed is no longer swallowed: the promise of `removeTags()` rejects with it, and an unhandled one appears in the console. The tags are removed nevertheless. A `beforeRemoveTag` hook that rejects with an `Error` still keeps the tags, and the error is logged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events-and-methods`: errors of a removal and of making an event.

## Impact

- **Source**: the two functions above. `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1563.
