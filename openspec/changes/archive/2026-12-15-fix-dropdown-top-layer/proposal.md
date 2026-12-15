# Proposal

## Why

The suggestions list cannot be used in a modal `<dialog>` (#1222), the standard way to build a modal today, and it is hard to use in several other places:

- **Covered or not clickable.** The list is an element with `position: absolute` and `z-index: 9999`, appended to `document.body`. A modal dialog and a fullscreen element are in the browser's top layer, which no z-index reaches, so the list is drawn under them; a modal dialog also makes everything outside it inert, so even a visible list could not be clicked. A panel with a higher z-index covers it as well (#963). Measured on `next`: in a modal dialog, with a fullscreen element, and in a panel with `z-index: 1000000`, no item of the list can be clicked, in Chromium, Firefox and WebKit.
- **Misplaced.** The way out that the README offers, `dropdown.appendTarget`, places the list wrong: `position()` turns the field's position on screen into a position inside the target by adding up the `offsetTop` and `offsetLeft` of every ancestor of the target, which is right only for `document.body`. Measured on `next`, with the list appended to the dialog it is 474 pixels to the right of the field and 322 below it; with `position: 'text'` 480 pixels; appended to a positioned element in a page with margins, 68 pixels too low (#893, #1185). Appended to a small element with `overflow: hidden`, it is cut off.

PR #1510 (from a fork, into `master`) adds a special case for a `<dialog>` to that sum. Of the nine cases measured with it, it fixes one (a modal dialog with the list appended to the dialog itself), and is 3 pixels off there (the dialog's border). It cannot be edited by the maintainer. This change replaces it, crediting its authors.

## What Changes

Two patches in `reference/`, one commit each:

1. **`01-top-layer.patch`**, `src/parts/dropdown.js`, `src/parts/helpers.js`, `src/tagify.css`: `render()` shows the list as a popover (`popover = 'manual'`, `showPopover()`), which puts it in the top layer: above modal dialogs, fullscreen elements, any z-index, and outside any `overflow` of its ancestors. An element in the top layer with `position: absolute` is placed against the document wherever it is in the DOM, so `position()` now uses the field's position on screen plus the page's scroll, for every target: the functions `getAncestorsOffsets` and `getAccumulatedAncestorsScrollTop` and the cases for a target other than `document.body` go. The stylesheet undoes the browser's own popover styles (inset, size, margin, padding, border, background, colour) on `.tagify__dropdown[popover]`, and drops the `z-index: 9999` of `.tagify__dropdown`, useless in the top layer. `getNodeHeight()` drops the `popover` attribute from the clone it measures, since a closed popover is not displayed. With `position: 'manual'` nothing changes but that z-index: `render()` is not called, and `position()` returns at once. 9 tests are added; the README says that the list is a popover and that it needs the Popover API.
2. **`02-default-container.patch`**, `src/parts/dropdown.js`, `src/tagify.js`, `src/parts/defaults.js`: when `appendTarget` is not set, `getAppendTarget()` returns the closest `dialog`, popover or fullscreen element that holds the field, and `document.body` when there is none. `src/tagify.js` keeps the target that was set (the merge of the settings copies objects, and a DOM node does not survive it) but no longer writes `document.body` there. 3 tests are added (one of them passes already: it guards that a target that is set is kept); the README gives the new default, and says that in a modal dialog or a fullscreen element a target must be inside it.

The 12 tests added, all in `tests/dropdown.spec.js`, describe "the list in special places". Eleven are the rows of one loop, each titled `<row>: the list is placed below the field, shown whole, and a click on an item adds it`; each asserts that the list is right below the field (below Tagify's input with `position: 'text'`), that nothing covers or cuts its items, that a click on an item adds it, and that a dialog, popover or fullscreen element the field is in is still open:

| Patch | Row, or test |
|---|---|
| 01 | `#1222 in a modal dialog, a list appended to the dialog` |
| 01 | `#1222 in a modal dialog, a list appended to an element inside it` |
| 01 | ``#1222 in a modal dialog, with `position: 'text'`, a list appended to the dialog`` |
| 01 | `#893 #1185 a list appended to a positioned element, in a page with margins` |
| 01 | `#1185 a list appended to an element inside a transformed one` |
| 01 | `#963 a list of a field in a panel with a higher z-index` |
| 01 | ``a list appended to a small element with `overflow: hidden` `` |
| 01 | `a list appended to a positioned element, in a page scrolled down` |
| 01 | ``in an open popover, a field without `appendTarget` `` |
| 02 | ``#1222 in a modal dialog, a field without `appendTarget` `` |
| 02 | ``#1108 in an element shown fullscreen, a field without `appendTarget` `` |
| 02 | test ``#1222 in a modal dialog, `appendTarget: document.body` puts the list in the body, as set`` |

No test carries a mark for these defects today, so no mark goes; the count of `test.fail(` lines in `tests/*.spec.js` stays as it is.

**Can a correct program observe the difference?** Yes. This is a **breaking change**, for v5 (the maintainer decided on 2026-12-14 that all work merged into `next` is released as v5):

- In a modal dialog, a popover or a fullscreen element, the list is no longer a child of `document.body` when `appendTarget` is not set, but of that element; it inherits that element's font and colour, as with `appendTarget` set to it today. Code or CSS that looks for `body > .tagify__dropdown` there finds nothing.
- `tagify.settings.dropdown.appendTarget` is `undefined` when it was not set, instead of `document.body`.
- The list is always drawn above the rest of the page; a page cannot cover it with its own overlay any more.
- `.tagify__dropdown` has no `z-index`. With `position: 'manual'`, the list the page places itself can be covered by a positioned element later in the page, unless the page gives it a `z-index`.
- The list carries the attribute `popover`. The new stylesheet undoes the browser's popover styles; with the new script and an older `tagify.css`, the list shows the browser's popover look (a border, padding, a background, centred on the screen).
- The suggestions list needs the Popover API (Chrome 114, Firefox 125, Safari 17); every browser of the `browserslist` in `package.json` has it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: where the list is drawn and placed, and which element it is appended to by default.

## Impact

- **Source**: `src/parts/dropdown.js`, `src/parts/helpers.js`, `src/tagify.css` (patch 01); `src/parts/dropdown.js`, `src/tagify.js`, `src/parts/defaults.js` (patch 02). 31 lines added and 47 removed in `src/`. `dist/` is rebuilt at the release as usual.
- **Tests**: `tests/dropdown.spec.js` only: 12 tests added (104 lines), none changed. The test `#1108 in an element shown fullscreen, a list appended to it is placed below the field and painted` stays as it is and still passes.
- **README**: the browser-support line (the Popover API), and the row `dropdown.appendTarget` (the default; the list as a popover; the target inside a modal dialog or fullscreen element).
- **Records**: `.agents/skills/tagify-internals/SKILL.md`, the sentence on where the list element is appended. `decisions.md` of `overhaul-test-suite` gets no row: it has no decision on the list's placement. The rows of `scenarios.md` that cover it (dropdown 6.10, 6.13, 7.5, 7.6, 8.3 to 8.5) keep passing unchanged; the note of row 8.5 (#1108), "With the default (`<body>`) the box has the same position but is not painted", describes the behaviour before patch 02, and stays as it is (the maintainer's answer of 2026-12-15).
- **Issues**: fixes #1222 and #963; #893 and #1185 are closed but were not fixed, and are named in the pull request. Replaces PR #1510. #1390 (fields in a shadow root) is not in this change (`design.md`, Non-Goals).
- **Depends on** nothing open. The open changes (`fix-keyboard-follow-ups`, `fix-mix-mode-removing`, `fix-select-mode-defects`, `fix-select-mode-delimited-option`, `fix-select-mode-follow-ups`) also touch `README.md`, `src/tagify.js`, `tests/dropdown.spec.js` or `.agents/skills/tagify-internals/SKILL.md`, but all their work is already on `origin/next`; both patches of this change apply on `origin/next`.
