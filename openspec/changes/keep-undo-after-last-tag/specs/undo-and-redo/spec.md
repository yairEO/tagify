## ADDED Requirements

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

### Requirement: Undo gives back text that was typed and deleted again
After Tagify changed its input, undo SHALL take back every edit the user made since, also when those edits left the content as it was, but MAY stop early once an undo has brought back that content (#1731).

#### Scenario: A letter typed after a tag and deleted
- **WHEN** `Z` is typed after the last tag of a mix field, Backspace deletes it, then undo twice
- **THEN** in Chromium and Firefox `Z` is back after the first undo and gone after the second (WebKit undoes both edits in one step)
