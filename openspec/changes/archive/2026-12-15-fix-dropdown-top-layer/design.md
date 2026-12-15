# Design

## Context

The maintainer asked on 2026-12-14 whether PR #1510 solves a real problem, and then for the root cause rather than the symptom, accepting deep fixes. The answers to twelve questions of that session are in "Decisions"; this change carries them out.

### Where the list is, and how it is placed, on `next`

- `render()` (`src/parts/dropdown.js`) appends `DOM.dropdown` to `getAppendTarget()` the first time the list is shown, after `position()` has set its `left` and `top`. `getAppendTarget()` returns `settings.dropdown.appendTarget`, or what it returns when it is a function; `src/tagify.js` sets that setting to `document.body` when it was not given.
- `.tagify__dropdown` (`src/tagify.css`) is `position: absolute` with `z-index: 9999`.
- `position()` reads the field's box with `getBoundingClientRect()`, which is relative to the screen, and turns it into coordinates inside the target: it subtracts `getAncestorsOffsets(appendTarget)`, the sum of `offsetTop` and `offsetLeft` of every ancestor of the target up to the root (or up to the fullscreen element, the special case of #1108), adds `getAccumulatedAncestorsScrollTop()` when the target is not `document.body`, and adds the target's own `scrollTop` (or the page's scroll for `document.body`). With `position: 'text'` it does none of the subtraction. It runs again on every scroll of the document (a capture listener) and on resize (`dropdown.events.binding` in `src/parts/suggestions.js`).

### Cause 1: the list is drawn under the top layer and outside modal dialogs

A modal dialog (`showModal()`) and a fullscreen element are in the browser's top layer, which is drawn above every z-index. The list, in `document.body`, is drawn under them. A modal dialog also makes everything outside it inert: even where the list shows, a click does not reach it. A panel with a higher z-index than 9999 covers it too (#963, where the maintainer then advised raising the list's z-index), and a target with `overflow: hidden` cuts it off.

### Cause 2: the coordinates inside the target are guessed

`offsetTop` is measured from the element's `offsetParent`, not from its parent node, so adding it for every parent node counts some distances twice and misses others. The sum also leaves out the target's own offset, the borders, and transforms. It is right when the target is `document.body` (the sum is 0) and wrong otherwise; #893 (2021) described exactly that: "This results in the position being moved too far by duplicating the parent/page offsets which are already included in the client position".

### The fix

An element shown as a popover is in the top layer: above modal dialogs, fullscreen elements and every z-index, and outside the `overflow` of its ancestors. In the top layer, an element with `position: absolute` has the initial containing block (the document) as its containing block, wherever it is in the DOM. So the list is placed with the field's box plus the page's scroll, which is what `position()` already did for `document.body`, for every target; the guessed coordinates go. That is patch 01.

A modal dialog still makes what is outside it inert, the top layer included (measured: with patch 01 alone, a list in `document.body` above a modal dialog is drawn there but takes no click; above a fullscreen element, a click lands on the fullscreen element). So the list must be in the DOM inside such an element; patch 02 makes that the default.

### The measurements

A throwaway spec ran eleven situations in Chromium, Firefox and WebKit, on `next`, with PR #1510 (plus the 3-pixel correction for the dialog's border, below), and with the fix. Its console output was read in the session and not kept; the run of task 1.2 (`next` with the tests of patch 01) reproduces the `next` column, with the larger of each pair of distances as the reported value. Distances are from the field's bottom-left corner to the list's top-left corner; `-2` is the normal value (the list overlaps the field's border by design). The three engines gave the same numbers.

| Situation | `next` | PR #1510 | This change |
|---|---|---|---|
| Modal dialog, no `appendTarget` (#1222 as reported) | placed right, covered, no click | same | right, click adds |
| Modal dialog, target = the dialog | 474, 322 off, no click | right, click adds | right, click adds |
| Modal dialog, target inside it | 19, 107 off, no click | 16, 104 off | right, click adds |
| Positioned target, page with margins (#893, #1185) | 68 too low | same | right |
| Panel with `z-index: 1000000` (#963) | covered, no click | same | right, click adds |
| Target with `overflow: hidden` | cut off, 58, 48 off | same | right, click adds |
| Target inside a transformed element with a border | 5, 3 off | same | right |
| Modal dialog, target = dialog, `position: 'text'` | 480, 317 off, no click | same | right, click adds |
| Fullscreen element, no `appendTarget` | covered, no click | same | right, click adds |
| Open popover, no `appendTarget` | covered (task 1.2) | not measured | right, click adds, popover stays open |
| Page scrolled 300 px, positioned target | 686 off (task 1.2) | not measured | right |

PR #1510 as submitted (without the border correction) left the list 3 pixels to the right and below in the dialog case it fixes: `offsetTop` and `offsetLeft` of the dialog give its border box, and an element positioned inside it starts at its padding box (the default `border: solid` of a dialog is 3 pixels).

### The browsers

`browserslist` in `package.json` (`defaults`, `not chrome < 111` and five exclusions) resolves, with browserslist and caniuse-lite 1.0.30001833 installed outside the repository, to these oldest versions: Chrome 151, Edge 156, Firefox 153, Firefox for Android 162, Safari 26.6, iOS Safari 18.5, Samsung Internet 30, Opera 141, Opera Mobile 80 and Chrome for Android 159. The Popover API arrived in Chrome 114, Firefox 125 and Safari 17. caniuse-lite has no entry for the Popover API, so the comparison was made by hand from these version numbers.

### The prototype

The fix was written in the main working tree, measured with the throwaway spec, and run with the whole suite in three engines on 2026-12-14: 3189 passed, 68 skipped, 1 failed. The failure was `#1431 Tab and Shift+Tab through three select fields focus one at a time, each with its own list` in Firefox, at the teardown of the browser context ("Tearing down \"context\" exceeded the test timeout"); run 20 times alone with the fix (`--repeat-each=20 --retries=0`), it passed 20 times. Then the two patches were made in the worktree of this change, each half (tests, then the rest) run in three engines: the tests of patch 01 fail without its source (27 of 27) and pass with it; the two new rows of patch 02 fail without its source (6 of 6) and pass with it.

### Not verified

- **Seen, not only hit-tested.** "Visible" in the measurements and the tests means that `document.elementFromPoint()` at the centre of each item returns that item. No screenshot was compared.
- **Real browsers.** Only Playwright's builds of Chromium, Firefox and WebKit on Windows ran. Not checked: desktop Safari, iOS Safari, Android, touch.
- **Scrolling.** In the top layer with `position: absolute`, the list should move with the page as the page scrolls, as it did in `document.body`, without waiting for the scroll listener. Believed from the specification (CSS Positioned Layout, the top layer), not measured frame by frame.
- **A dialog that closes while the list is open.** Not tried. The field loses the focus then, which closes the list.
- **A non-modal dialog (`show()`)** and a popover with `popover="manual"` around the field: not tried; both are matched by `getAppendTarget()` like the cases measured.
- **Frameworks.** The React wrapper was not run. `src/react.tagify.js` does not set `appendTarget` (a search for `appendTarget` in `src/` finds only `src/parts/defaults.js`, `src/parts/dropdown.js` and `src/tagify.js`).
- **The manual page `test/scroll-tracking.html`** sets `appendTarget` to a scrolling `<section>`; it was not opened.
- **The new default in a popover.** No test checks which element the list is appended to by default. The rows of a modal dialog and a fullscreen element show it through the click, which fails with the list outside them; the row of an open popover passes with patch 01 alone, with the list in `document.body`, so the popover case of the default is not asserted.

## Goals / Non-Goals

**Goals:**

- The list can be seen and used in a modal dialog, a popover and a fullscreen element without any setting.
- With any `appendTarget`, the list is placed below the field and is not covered or cut off.
- The position code has one way to compute coordinates.

**Non-Goals:**

- Fields in a shadow root (#1390): `closest()` does not cross the shadow root, and `render()` and `hide()` test `document.body.contains(dropdown)`. That needs its own decision on how Tagify treats a shadow root (#1390 proposes a setting `root`), so it is a change of its own (decision 5).
- `position: 'manual'`: the page places the list; nothing changes there but the `z-index` that decision 4 removes (decision 10).
- CSS anchor positioning, which could replace `position()` and its scroll listener: iOS Safari 18.5, within `browserslist`, does not have it.

## Decisions

All by the maintainer on 2026-12-14, in the order they were asked.

1. **The root fix, not the patch of PR #1510.** Rejected: taking PR #1510 with the border correction (fixes one of the eleven cases, and leaves #1222 as reported broken); both, the patch now and the fix later (the dialog code written, tested and reviewed twice, and then deleted).
2. **PR #1510 stays open until the new pull request exists**, then is closed with a comment that links it and thanks `@ThomasSarlin` and `@esnunes`, who are credited in the commit. Rejected: closing it now; asking its authors to retarget it to `next`. Changed by the maintainer on 2026-12-15: it was closed that day, before the new pull request, with a comment that thanks `@ThomasSarlin` and announces v5.
3. **Without `appendTarget`, the list goes into the closest `dialog`, popover or fullscreen element around the field, else `document.body`.** Rejected: keeping `document.body` and documenting the setting (the reported case stays broken by default); always next to the field (every page's list may change its font and colour, not only those in dialogs).
4. **The Popover API is required, and the old coordinate code goes, with no fallback.** Every browser of `browserslist` has it. The README says that the list needs it. `z-index: 9999` goes from `.tagify__dropdown` too (the maintainer's answer of 2026-12-15 to the first open question), also for a list that `position: 'manual'` leaves to the page.
5. **Fields in a shadow root (#1390) are not in this change.**
6. **A breaking change, released in v5**, with one line in the release notes for each thing a program can observe (below). All work merged into `next` is released as v5.
7. **An `appendTarget` that is set is kept**, also when it is outside the modal dialog the field is in; the README says that the target must be inside a modal dialog or fullscreen element. Rejected: replacing it silently by the dialog; a console warning.
8. **The tests are one loop over the situations measured**, each row asserting the place, that nothing covers or cuts the items, that a click adds the item, and that the dialog or popover stays open; titles carry the issue numbers.
9. **Two fix commits in one pull request into `next`**, each with its tests and README lines, after the commit of this plan.
10. **`position: 'manual'` is left as it is**, except for the `z-index: 9999` that decision 4 removes from `.tagify__dropdown`.
11. **The pull request says "Fixes #1222, fixes #963"** and names #893, #1185 and #1390. When it is open, the orchestrating session drafts the comment for #1222, and the maintainer approves it before it is posted (#1510 is closed already, decision 2).
12. **The README changes in two cells of the row `dropdown.appendTarget` and in the browser-support line**, with no new recipe section (a recipe would need a `README:` test of its own).

## Risks / Trade-offs

- **A page's CSS that sets `position: fixed` on `.tagify__dropdown`.** The list would then be placed against the screen with coordinates meant for the document, and be off by the page's scroll. Mitigation: none in the code; it is part of the release notes ("the list is placed against the document").
- **The browser's popover styles.** A page that loads the new script with an older `tagify.css` shows the list with the browser's popover look. Mitigation: the release ships both files; the release notes say so.
- **Inheritance.** In a dialog, popover or fullscreen element, the list inherits that element's font and colour instead of the body's. That is what `appendTarget` set to that element does today.
- **A page that drew its own overlay above the list** can no longer: the list is in the top layer, above it.

## Migration Plan

None in the code. The release notes of v5 carry the lines below.

## Release notes

For the release notes of v5 (confirmed by the maintainer on 2026-12-15, task 5.1):

- **Breaking:** the suggestions list is shown as a popover, above the rest of the page: it is no longer covered by a modal `<dialog>`, a fullscreen element, a higher `z-index`, or cut off by an `overflow` (#1222, #963). It needs the Popover API (Chrome 114, Firefox 125, Safari 17). Load the `tagify.css` of this release with it: an older one leaves the browser's popover styles on the list.
- **Breaking:** without `dropdown.appendTarget`, the list is appended to the closest `<dialog>`, popover or fullscreen element around the field, and to `document.body` only when there is none; there it inherits that element's font and colour. `tagify.settings.dropdown.appendTarget` is `undefined` when it was not set. Code or CSS that expects the list in `document.body` there must change.
- With any `dropdown.appendTarget`, the list is placed below the field (#893, #1185); before, it was off by the margins and offsets of the target's ancestors.
- **Breaking:** `.tagify__dropdown` no longer has `z-index: 9999`. The list Tagify shows needs none, being in the top layer; with `dropdown.position: 'manual'`, where the page places the list itself, a page that needs it above other positioned elements sets a `z-index` on it.

## Open Questions

None. The maintainer answered the two of this plan on 2026-12-15:

1. **`z-index: 9999` on `.tagify__dropdown`: removed.** A list in the top layer needs none. With `position: 'manual'` the page appends the list itself, `render()` does not run and the list is not a popover: it keeps `position: absolute` from `.tagify__dropdown` but no z-index, so a positioned element later in the page can cover it. The release notes say so. Patch 01 removes the line; the tests that use `position: 'manual'` (`tests/dropdown.spec.js`, `tests/keyboard.spec.js`, `tests/recipes.spec.js`) passed with it removed, in the three engines.
2. **The note of row 8.5 of `scenarios.md` (`#1108`): left as it is.** The archive records what was found then, and the test of that row is unchanged.
