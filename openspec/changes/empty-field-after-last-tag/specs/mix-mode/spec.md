## ADDED Requirements

### Requirement: A field with nothing visible left is empty
In mix mode, when everything in the field was deleted, the original field SHALL hold an empty string, and Tagify's element SHALL have the class `tagify--empty`, so that the placeholder shows after the blur (#1767).

#### Scenario: The only tag is removed
- **WHEN** the field holds only `[[a]]`, and Backspace right after it, or Delete before it, removes it
- **THEN** the original field holds an empty string, and the placeholder shows once the field loses the focus
