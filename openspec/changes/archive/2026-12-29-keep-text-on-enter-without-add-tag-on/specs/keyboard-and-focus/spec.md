## ADDED Requirements

### Requirement: Enter in the open list follows `addTagOn`
In normal and select mode, Enter in the open suggestions list with no suggestion highlighted SHALL add the text typed in the input only when `addTagOn` includes `'enter'`. Otherwise it SHALL close the list and leave the text in the input, also when Enter is pressed again at once, and the text SHALL still be added when the focus leaves and `addTagOn` includes `'blur'`. A highlighted suggestion SHALL be chosen whatever `addTagOn` holds (#1801). Enter SHALL still end the edit of a tag and save it.

#### Scenario: Nothing highlighted
- **WHEN** with `addTagOn: []` and `dropdown.highlightFirst: false` the user types `J`, the list opens, and Enter is pressed twice
- **THEN** the list closes, no `add` fires, and the input still holds `J`

#### Scenario: A highlighted suggestion
- **WHEN** with `addTagOn: []` the user types `J`, `Java` is highlighted in the list, and Enter is pressed
- **THEN** `Java` is added

#### Scenario: The focus leaves right after Enter
- **WHEN** with `addTagOn: ['blur']` and `dropdown.highlightFirst: false` the user types `J`, presses Enter in the open list, and the focus leaves at once
- **THEN** `J` is added and `blur` fires
