## ADDED Requirements

### Requirement: Tab in the open list adds the typed text
In normal mode, when `addTagOn` includes `'tab'`, Tab in the open suggestions list with no suggestion highlighted SHALL add the text typed in the input, close the list and keep the focus in the field, as with a closed list. The same SHALL hold right after the list closed, and for the highlighted "no match" item. Without `'tab'`, in select mode, for Shift+Tab, and while a chosen suggestion, no longer highlighted, waits for the `suggestionClick` hook, the focus SHALL leave the field (#1814).

#### Scenario: Nothing highlighted
- **WHEN** with `addTagOn: ['tab']` and `dropdown.highlightFirst: false` the user types `J`, the list opens, and Tab is pressed
- **THEN** `J` is added, the list closes, the focus is in the field and no `blur` fires

#### Scenario: Shift+Tab
- **WHEN** in the same field Shift+Tab is pressed in the open list
- **THEN** the focus moves to the previous field, no tag is added, and the input still holds `J`

#### Scenario: A listener moves the focus
- **WHEN** with `duplicates: true` a listener of `add` or `dropdown:hide` focuses another field, the user types `J`, and Tab is pressed
- **THEN** `J` is added once (#1853)
