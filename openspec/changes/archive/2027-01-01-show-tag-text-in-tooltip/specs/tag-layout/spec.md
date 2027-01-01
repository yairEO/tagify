## ADDED Requirements

### Requirement: The tooltip of an allowed tag is its text
The `title` attribute of an allowed tag SHALL be the `title` of its data, or else the text the tag shows, which `tagTextProp` chooses, or else its `value`. While the tag is edited, and has no `title` in its data, it SHALL follow the typed text, and be its `value` while that text is empty.

#### Scenario: Another property is shown
- **WHEN** `tagTextProp` is `name` and the tag `{ value: '1', name: 'Ann' }` is loaded
- **THEN** its tooltip is `Ann`

#### Scenario: A title in the data
- **WHEN** the tag `{ value: '2', name: 'Bob', title: 'The boss' }` is loaded
- **THEN** its tooltip is `The boss`

#### Scenario: An edit
- **WHEN** `a` is typed at the end of the tag `Ann`
- **THEN** its tooltip is `Anna`, also once Enter is pressed
