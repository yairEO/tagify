# undo-and-redo Specification

## Purpose

Defines, for the cases fixed by the change `fix-stale-undo`, what the browser's undo and redo do in Tagify's input once Tagify has changed it itself. Tagify has no undo of its own (decisions 57 and 58 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`).

## Requirements

### Requirement: Undo and redo stop at Tagify's own changes
Once Tagify has changed its input itself (emptied it after adding a tag, replaced typed text with a tag), the browser's undo SHALL NOT change the input until the user edits it again, and the browser's redo SHALL only give back what undo took since that change. Undo and redo of what the user typed after it SHALL work as the browser does them.

#### Scenario: Enter made a tag
- **WHEN** `abc` is typed in a field with the tag `a`, Enter is pressed, then undo and redo
- **THEN** the tags are `a` and `abc`, and the input stays empty

#### Scenario: A suggestion became a tag in mix mode
- **WHEN** `hi ` and `@k` are typed in an empty mix field, the suggestion `kenny` is chosen, then undo and redo
- **THEN** the text is `hi ` followed by the tag `kenny`, as before the undo

#### Scenario: Typed text is undone and redone
- **WHEN** `abc` is typed in a field with the tag `a`, then undo and redo
- **THEN** the input is empty after the undo and holds `abc` after the redo
