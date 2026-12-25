# Proposal

## Why

Two small faults of the suggestions list, from the audit of 2026-12-14 (#1565):

- `dropdown:scroll` gives a wrong `percentage`. At the end of the list it is above 100: 102 with a border of 10px on a list of 50 items, 130 on a list of 10 items that is 200px high. The issue expected a number below 100; measured in Chromium, it is above. A listener that waits for exactly 100, the usual pattern for loading more items, never runs.
- With `dropdown.position: 'text'` and no caret in the page, the list is given `top: NaNpx`, which the browser drops, so it has no `top`, and its `left` puts it out of sight.

## What Changes

- The percentage is measured on the list alone. It is 100 at the end of the list also on a zoomed or scaled screen, and 0 when the list has nothing to scroll.
- When the caret is not in the field, the list is placed at the field, as with `position: 'all'` (decided by the maintainer on 2026-12-25). With the caret at the start of a text, it is placed there.

It worked when the new tests in `tests/dropdown.spec.js`, "#1565 …", pass. No mark is removed: none recorded this.

## Breaking changes

None: the percentage is between 0 and 100, as the README describes it. For the release notes: with `dropdown.position: 'text'` and the caret not in the field, a list shown by code now shows at the field; it was out of sight, or next to whatever had the caret.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: the percentage of `dropdown:scroll`, and the place of a list without a caret.

## Impact

- **Source**: `onScroll` in `src/parts/suggestions.js`, `getCaretGlobalPosition()` in `src/parts/helpers.js`, and `position()` in `src/parts/dropdown.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `dropdown.position`. The row of `dropdown:scroll` already describes the fixed behaviour.
- **Issues**: resolves #1565.
