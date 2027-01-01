## ADDED Requirements

### Requirement: A suggestion picked in the input waits for the `beforeKeyDown` hook without replacing another tag
When the user presses Enter on a suggestion, and the `beforeKeyDown` hook agrees only after the user has opened another tag for an edit, the suggestion SHALL become a new tag, and that edit SHALL go on, with its focus (#1860). In mix mode the suggestion SHALL replace the typed tag it was picked for. In select mode it SHALL replace the value.

#### Scenario: Another tag is opened for an edit meanwhile
- **WHEN** `yak` is a tag, `foo` is typed, Enter is pressed on the suggestion `foo1`, `yak` is double-clicked, and the hook then resolves
- **THEN** `yak` and `foo1` are tags, and `yak` is still being edited

#### Scenario: Select mode
- **WHEN** `foo` is typed in the text of the value `yak`, Enter is pressed on the suggestion `foo1`, and the hook resolves later
- **THEN** the value is `foo1`
