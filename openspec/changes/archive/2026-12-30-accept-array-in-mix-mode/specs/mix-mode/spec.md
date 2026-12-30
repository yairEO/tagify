## ADDED Requirements

### Requirement: `loadOriginalValues()` takes an array
In mix mode, `loadOriginalValues()` with an array SHALL replace the content with one tag for each item that is not empty, with no text between them, and SHALL fire no `change`. A string SHALL get the data of its whitelist item, and an object SHALL keep its data. An item that is refused SHALL stay as text (#1817).

#### Scenario: Strings, one of them already in the field
- **WHEN** a field with the whitelist `[{ value: 'a', id: 1 }]` holds `old [[a]] text` and `loadOriginalValues(['a', 'z[0]'])` is called
- **THEN** the content is the tags `a`, with `id: 1`, and `z[0]`

#### Scenario: An empty array
- **WHEN** a field holds `old [[x]] text` and `loadOriginalValues([])` is called
- **THEN** the field is empty
