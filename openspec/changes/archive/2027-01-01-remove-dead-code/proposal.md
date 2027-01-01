# Proposal

## Why

An audit of the repository found code in `src/` that never runs or whose result nobody reads (#1568). It is read again with every fix, and it suggests behaviour that does not exist: a click in Firefox seems to repair the caret, but the function returns at once.

## What Changes

- Removed: `decode()` and `lastInputValue`, its only use; `fixFirefoxLastTagNoCaret()` and its call; the removal of a `resize` listener that was never added; the first of two equal `filterListItems('')` calls in `dropdown.selectAll()`; commented-out code in `src/tagify.js` and `src/parts/events.js`.
- `appendTag()` needs no variables of its own any more.
- `isTagBlacklisted()` stops at the first match, and returns `true` or `false` instead of a number.

Nothing changes for a user of the page. It works when, without comments, the old and the new `src/` differ in these places only, and all tests pass in the three engines.

## Breaking changes

None in the documented API. Three undocumented differences: `tagify.fixFirefoxLastTagNoCaret()`, which did nothing, no longer exists; `tagify.isTagBlacklisted()` returns a boolean; and a `dropdown.sortby` function is called once by `dropdown.selectAll()`, not twice.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- **Source**: `src/tagify.js`, and `dropdown.js`, `events.js`, `helpers.js` and `suggestions.js` in `src/parts/`. `dist/` is rebuilt at the next release as usual.
- **Tests**: the test of `decode()` goes with it.
- **README**: no change, it names none of this.
- **Issues**: a part of #1568, which stays open.
