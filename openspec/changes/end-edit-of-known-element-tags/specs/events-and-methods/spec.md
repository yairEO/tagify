## ADDED Requirements

### Requirement: An edit can be undone whatever the outer element of a tag is
Escape, and a confirmation without a change, SHALL end the edit of a tag and bring back the tag from before it, also when the `tag` template has a `<div>`, a `<span>` or a custom element as its outer element (#1640).

#### Scenario: Escape
- **WHEN** the template has a `<div>` as its outer element, the tag `Ann` is double-clicked, `z` is typed and Escape is pressed
- **THEN** the tag shows `Ann`, is no longer being edited, and the value is still `Ann`

#### Scenario: Enter without a change
- **WHEN** the same tag is double-clicked and Enter is pressed
- **THEN** the tag shows `Ann` and is no longer being edited
