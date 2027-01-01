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

### Requirement: Undo works at the end of a mix field
In mix mode, undo and redo of text that the user typed at the end of the field, after a tag included, SHALL change only that text, and SHALL add no line break in the page or in the original field (#1731).

#### Scenario: Text after the last tag
- **WHEN** the field is `hello ` and the tag `kenny`, ` world` is typed at the end, then undo and redo
- **THEN** the field is as before the typing after the undo, and has ` world` right after the tag again after the redo

#### Scenario: Everything typed over
- **WHEN** a field with text and tags is selected as a whole, `Q` is typed over it, then undo
- **THEN** the text and the tags are back, with their data

#### Scenario: Enter after a change further up
- **WHEN** a letter is typed in the middle of the text, Enter is pressed at the end, then undo
- **THEN** nothing changes, since Tagify makes the new line

### Requirement: Undo brings back what Enter replaced
In mix mode, undo right after Enter over selected text SHALL bring back the text and the tags, and take the line break away, unless a readonly tag was selected (#1805).

#### Scenario: Text and a tag
- **WHEN** the field holds `one [[a]] two`, the text from after `on` to before `wo` is selected, Enter is pressed, then undo
- **THEN** the field holds `one [[a]] two` again

### Requirement: Undo gives back text that was typed and deleted again
After Tagify changed its input, undo SHALL take back every edit the user made since, also when those edits left the content as it was, but MAY stop early once an undo has brought back that content (#1731).

#### Scenario: A letter typed after a tag and deleted
- **WHEN** `Z` is typed after the last tag of a mix field, Backspace deletes it, then undo twice
- **THEN** in Chromium and Firefox `Z` is back after the first undo and gone after the second (WebKit undoes both edits in one step)

### Requirement: Undo takes back the first text of an empty mix field
In mix mode, undo SHALL take back the first text typed in a field that was empty when Tagify was created, and redo SHALL give it back in the same place, without a line break before it (#1739).

#### Scenario: The first text
- **WHEN** `Z` is typed in an empty mix field, then undo and redo
- **THEN** the field is empty after the undo, and holds `Z` on its first line after the redo

#### Scenario: Delete in an empty field
- **WHEN** Delete is pressed in an empty mix field with a placeholder
- **THEN** nothing is added to the field, and the placeholder stays

### Requirement: Undo stops at an edit that changed a tag
In mix mode, once an edit has changed a tag, undo and redo SHALL change nothing from before the end of that edit, and SHALL work for text typed after it. A tag that the user opened and left without a change SHALL NOT keep undo from taking back text typed before (#1764).

#### Scenario: The edit changed the tag
- **WHEN** ` hi @k` is typed after `hello`, the suggestion `kenny` is chosen and edited to `kennyx`, then undo and redo several times
- **THEN** the field is still `hello hi ` followed by the tag `kennyx`, and so is the original field

#### Scenario: Text typed after the edit
- **WHEN** `Z` is typed after that tag, then undo
- **THEN** only `Z` is gone

#### Scenario: The tag was opened and left unchanged
- **WHEN** ` abc` is typed after a loaded tag, the tag is double-clicked, Enter is pressed, then undo twice
- **THEN** only ` abc` is gone

### Requirement: Undo takes back text that a program inserted, and stops at Tagify's change before it
In mix mode, when a program inserts text with `document.execCommand('insertText')` after Tagify changed the field, undo SHALL take back that text and nothing from before Tagify's change, and redo SHALL give back only that text (#1781).

#### Scenario: Text inserted after a chosen suggestion
- **WHEN** ` hi @k` is typed after `hello`, the suggestion `kenny` is chosen, a program inserts `E` at the caret, then undo several times
- **THEN** the field is `hello hi ` followed by the tag `kenny`, and redo never brings back `@k`

#### Scenario: One undo and one redo
- **WHEN** a program adds a tag and inserts `E` after it in one go, then undo and redo
- **THEN** `E` is gone after the undo and back after the redo

#### Scenario: Text inserted after a tag was removed
- **WHEN** ` abc` is typed after a loaded tag, the tag is removed with its ×, a program inserts `E`, then undo and redo several times
- **THEN** ` abc` is in the field once, and the tag stays away

### Requirement: Undo stops at a refused text that was put back
With `createInvalidTags: false`, once a refused text has gone back to the input, undo SHALL leave that text there, and redo SHALL give back only what was added after it, by the user or by a program (#1792). In WebKit, typing after an undo that was stopped there MAY still bring the text back twice (#1789).

#### Scenario: Typing on after a refusal
- **WHEN** `abc` is typed, Enter is pressed, `abc` is refused and stays in the input, End is pressed, `E` is typed, then undo and redo
- **THEN** the input holds `abc` after the undo, and `abcE` after the redo

#### Scenario: Undo right after the refusal
- **WHEN** `abc` is typed, Enter is pressed, `abc` is refused and stays in the input, then undo, and `E` is typed
- **THEN** the input holds `E`: the text is still selected after the undo

#### Scenario: Undo more often than there is something to undo
- **WHEN** the same is done, then undo twice and redo
- **THEN** the input holds `abc`
