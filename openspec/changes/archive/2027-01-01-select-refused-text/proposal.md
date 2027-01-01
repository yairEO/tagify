# Proposal

## Why

With `createInvalidTags: false`, a refused value goes back to the input with the caret after it. A user who presses Enter and types the next value without looking joins the two: the field holds `red`, `red` and Enter, `blue` and Enter are typed, and Tagify saves `redblue`, a tag that nobody typed (#1843). After a typed delimiter the text was already selected (#1562).

## What Changes

- After Enter, the refused text is selected, so typing on replaces it. To correct it, press an arrow key or click first.
- The same after Tab, which adds the typed text in the same lines of code, and when Enter or Tab chose a highlighted suggestion that is refused.
- A text selected that way is still selected after the user switches to another window and back. A text that is still being typed is not selected by that.
- Not changed: after a paste, a click on a suggestion, or ArrowRight with `autoComplete.rightKey`, the caret is at the end of the refused text. When the focus leaves the field, the text stays and nothing is selected.

It works when the tests "#1843 ..." pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

Line for the release notes: "With `createInvalidTags: false`, a refused value is selected after Enter or Tab, so typing on replaces it. The caret was at its end."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: where the caret is after a refused value.
- `focus`: the same for a suggestion chosen with Enter or Tab.
- `undo-and-redo`: two scenarios typed on right after the refusal.

## Impact

- **Source**: `addTags()` in `src/tagify.js`, its calls in `src/parts/events.js` and `src/parts/suggestions.js`, and the caret in `selectOption()`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `createInvalidTags`. The skill `tagify-internals`: "Refused values".
- **Issues**: resolves #1843.
