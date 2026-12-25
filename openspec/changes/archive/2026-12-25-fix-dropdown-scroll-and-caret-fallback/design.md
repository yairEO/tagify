# Design

## Cause

- `onScroll` (`src/parts/suggestions.js`) divided by `scrollHeight - parentNode.clientHeight`. The parent is higher than the list by the list's borders, so the percentage passed 100.
- `getCaretGlobalPosition()` (`src/parts/helpers.js`) gave a place outside the page when it found no caret, and used the selection of the page also when it was outside the field.

## Decisions

- Measure on the list itself. The plain formula is not enough: it gives `NaN` (0/0) when a scrolled list is filtered to a few items, and from 97 to 102 at the end of a list in a zoomed page. Measured in Chromium over 10,080 combinations of zoom, screen scale and sizes, the end is up to 2.2 pixels away, so within 3 pixels counts as the end.
- When the caret is not in the field, the list is placed as with `position: 'all'` (the maintainer, 2026-12-25). #1565 asked for `bottom: -9999`, which leaves the list out of sight.
- The selection decides, not the focus: a list shown by a button still opens next to the text whose caret the browser kept in the field, as before.

## Not verified

In a shadow root, Chromium and WebKit report the host, so the list is placed at the field. `getCaretRange()` of #1614 finds the caret there.

## Evidence

Each test was seen red in Chromium on the code before the fix, and the zoomed pages also with a tolerance of 1 pixel.

## Open Questions

None.
