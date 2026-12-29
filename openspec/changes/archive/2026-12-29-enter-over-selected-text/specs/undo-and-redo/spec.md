## ADDED Requirements

### Requirement: Undo brings back what Enter replaced
In mix mode, undo right after Enter over selected text SHALL bring back the text and the tags, and take the line break away, unless a readonly tag was selected (#1805).

#### Scenario: Text and a tag
- **WHEN** the field holds `one [[a]] two`, the text from after `on` to before `wo` is selected, Enter is pressed, then undo
- **THEN** the field holds `one [[a]] two` again
