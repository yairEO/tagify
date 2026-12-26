## ADDED Requirements

### Requirement: A call right after a key in mix mode fires its events
In mix mode, a method that changes the tags and is called right after a key press SHALL leave the same original field and fire the same events as when it is called at any later time (#1644).

#### Scenario: All tags are removed right after a key
- **WHEN** `X` is typed in the text of a mix-mode field with the tag `a`, and `tagify.removeAllTags()` is called from an `input` listener of that key
- **THEN** the original field is empty, and one `change` and one `remove` fire

#### Scenario: A value is loaded right after a key
- **WHEN** `tagify.loadOriginalValues('[[q]] z')` is called at the same moment
- **THEN** the original field holds the tag `q` and the text ` z`, with nothing before or after them, and no `change` fires
