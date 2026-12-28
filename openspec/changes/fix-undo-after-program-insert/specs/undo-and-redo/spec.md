## ADDED Requirements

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
