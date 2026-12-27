# Proposal

## Why

A hook written as an `async` function, today's usual way to write one, is never called. The action throws `_s.hooks.beforeRemoveTag is not a function` instead: the tag stays, the paste is lost, Enter adds no tag (#1714).

An `async` function in the `callbacks` setting has the same cause and is worse to find: it is skipped without an error. That was reported in #1446 and #1448, both closed without a fix, because the same function works with `on()`.

## What Changes

- `async` functions work as hooks and in `callbacks`.
- An `async` hook that throws rejects, so `beforeRemoveTag` keeps the tag and logs an `Error` (decided for #1563).
- The README says that a hook can be `async`, and how it rejects.

It worked when the 3 tests titled `#1714` and `#1446 #1448`, and the test of `isObject()`, pass. No mark is removed: none recorded this.

## Breaking changes

None for a correct program. For the release notes:

- An `async` function in `callbacks` is now called. An app that also added a second copy of it with `on()` runs both; the same function given twice runs once.
- An `async` function in `dropdown.sortby` or `dropdown.mapValueTo`, which was silently ignored, now breaks the list, because Tagify needs their answer at once.
- `tagify.helpers.isObject()` now says `false` for an `async` or generator function, as it did for any other function.
