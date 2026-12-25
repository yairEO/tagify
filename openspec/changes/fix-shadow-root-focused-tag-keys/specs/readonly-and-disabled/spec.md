## ADDED Requirements

### Requirement: Locking a field ends an edit in a shadow root
Inside a shadow root, `setReadonly(true)` and `setDisabled(true)` SHALL end an open edit and save its text, as they do in the page (#1625).

#### Scenario: An open edit
- **WHEN** a field inside a shadow root holds `a` and `b`, the text of `b` is replaced with `c`, and `setReadonly(true)` is called
- **THEN** the edit ends, and the tags are `a` and `c` in the field, in `tagify.value` and in the original field
