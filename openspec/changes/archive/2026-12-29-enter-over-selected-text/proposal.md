# Proposal

## Why

In mix mode, Enter with text selected kept that text, and added the line break before it (#1805). In any other text field, Enter replaces the selected text.

## What Changes

- Enter replaces the selected text and tags by a line break. Undo brings them back.
- With a `beforeRemoveTag` hook, Enter over a selection with tags asks it first, as Backspace and Delete do. When it rejects, nothing changes, and no line break is made. When it resolves after the focus or the caret moved, as with a dialog, the selection is deleted without a line break.
- A readonly tag in the selection stays, after the line break.
- Also for Delete and Backspace: when only a readonly tag is left on a line that starts after a `\n`, typed text goes on that line. Chromium lost the first letter, and WebKit put it on the line before.

It works when the tests "#1805 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.
