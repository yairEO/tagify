## ADDED Requirements

### Requirement: Text typed after Ctrl+B in an edit is saved
While a tag is being edited, its text SHALL be plain text, and what is typed after Ctrl+B SHALL be saved as any other text (#1717).

#### Scenario: Ctrl+B during an edit
- **WHEN** in normal or select mode the text of the tag `Ann` is clicked to edit it, Ctrl+B is pressed at its end, `x` is typed, and Enter is pressed
- **THEN** the tag is `Annx`
