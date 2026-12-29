## ADDED Requirements

### Requirement: Saved tags are restored only on creation
After Tagify was created, a field that the page empties SHALL lose its tags and SHALL be saved as empty, whether Tagify notices the empty field itself or `loadOriginalValues()` is called without an argument. The saved tags SHALL not come back (#1819).

#### Scenario: A form reset
- **WHEN** a field with an `id`, created empty, gets the tags `a` and `b`, and its form is reset
- **THEN** the field has no tag, its value is empty, and the saved value is empty

#### Scenario: The page empties the field and loads it
- **WHEN** a field with an `id` has the tags `a` and `b`, its value is set to `''`, and `loadOriginalValues()` is called
- **THEN** the field has no tag, its value is empty, and the saved value is empty
