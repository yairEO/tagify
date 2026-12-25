## ADDED Requirements

### Requirement: Keys that end an edit or leave the field work in a shadow root
Inside a shadow root, Enter and Tab SHALL end the edit of a tag, and Escape SHALL leave the field, as they do in the page, in every engine and also when the `beforeKeyDown` hook answers later (#1620).

#### Scenario: Enter or Tab ends an edit
- **WHEN** a field that holds `a` and `b` is inside a shadow root, the text of `b` is replaced with `c` and Enter (or Tab) is pressed
- **THEN** the edit ends, the tags are `a` and `c` in the field, in `tagify.value` and in the original field, and `edit:updated` fires once

#### Scenario: Escape with a late hook
- **WHEN** a field inside a shadow root has a `beforeKeyDown` hook that resolves after 50 ms, `a` is typed and Escape is pressed
- **THEN** the input loses the focus and `a` is added as a tag
