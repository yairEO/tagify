# Proposal

**Recorded after the code.** This change was written on 2026-12-25, when the two commits it describes were already in pull request #1614 with green CI. It records what was done and why; it did not guide the work.

## Why

Pasted text was lost, or damaged a tag, in four cases:

1. **Inside a shadow root, in Chromium and WebKit** (#1591), a paste did not find the caret. With `pasteAsTags: false` and in mix mode the text was lost; with `pasteAsTags: true` it went after the typed text wherever the caret was; pasted into a tag being edited, it landed in the page, outside the shadow root.
2. **In mix mode with `pasteAsTags: true`**, a mention pasted before another tag replaced that tag's data: the field was saved with the pasted value twice, and the other value was lost.
3. **In mix mode**, text pasted into a tag being edited was inserted twice.
4. **When `hooks.beforePaste` answered after the focus had moved to another text field**, the text was lost with `pasteAsTags: false` and in mix mode. When it had moved to a button, the field took the focus back.

The issue reports only `pasteAsTags: false` of case 1. Its other forms were found while fixing it, the other cases while reviewing the fix.

## What Changes

- A paste reads the caret from the shadow root the field is in, and inserts there in every mode.
- A mention pasted in mix mode becomes a tag at the caret, and the other tags keep their data.
- A paste into a tag being edited is inserted once, in every mode.
- When the focus left the field before `hooks.beforePaste` answered, the pasted text still goes in where it was pasted, and the focus stays where it is, in every mode, in or outside a shadow root.

It worked when the 34 tests added to `tests/paste.spec.js` pass in Chromium, Firefox and WebKit. No mark is removed: none recorded these defects.

## Breaking changes

A correct program can observe three of these, so they need a line in the release notes. The maintainer has not confirmed the wording:

- In mix mode, a paste into a tag being edited no longer calls `hooks.beforePaste` and no longer fires `paste`. The other modes already did neither, and the README row of `paste` says "not while editing a tag".
- In mix mode with `pasteAsTags: true`, a pasted mention now fires `input`, as pasted text without a mention does, and no longer fires a `remove` for a tag that is still there.
- When the focus moves elsewhere before `hooks.beforePaste` answers, the field no longer takes it back, and the pasted text is no longer lost with `pasteAsTags: false` or in mix mode.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `paste`: the caret inside a shadow root, the focus and the text after a late `hooks.beforePaste`, and one insertion into a tag being edited.
- `mix-mode`: pasted text and mentions go in at the caret, and the other tags are kept.

## Impact

- **Source**: `src/parts/events.js` (`onPaste`, `onEditTagPaste`), `src/parts/helpers.js` (`getCaretRange`, `placeCaretAfterNode`), `src/tagify.js` (`addTags`, `parseMixTags`). `dist/` is rebuilt at the next release as usual.
- **README**: unchanged; its row of `paste` was already right, and it describes none of the other corrected behaviours.
- **Issues**: resolves #1591.
