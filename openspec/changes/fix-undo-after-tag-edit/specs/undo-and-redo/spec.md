## ADDED Requirements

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
