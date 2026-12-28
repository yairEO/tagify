# Proposal

## Why

In mix mode, in Safari, the caret jumps to the end of the text when a tag is removed (#1776). The next typed text lands there: `x [[a]] z`, Backspace after the tag, and `@k` gives `x  z@k`. `removeTags()` called by a program does the same, and a selection that ends after the tag grows.

## What Changes

- After a tag is removed, the caret or the selected text stays where the user has it, in every browser.

It works when the tests "#1776 ..." in `tests/mix-mode.spec.js` pass in the three engines. They fail without the fix, in WebKit. No mark is removed: none recorded this.

## Breaking changes

Nothing that a program observes. Two rare keys act differently, see "Recorded, not coded" in `design.md`. Line for the release notes: "In mix mode in Safari, removing a tag no longer moves the caret."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: where the caret is after a removal.

## Impact

- **Source**: one line less in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing, it does not name the caret here.
- **Issues**: resolves #1776.
