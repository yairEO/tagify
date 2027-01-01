## ADDED Requirements

### Requirement: The saved text ends where the user's text ends
In mix mode, the original field SHALL hold no line break at its end that Tagify put there (#1471). Loading a saved text and changing it again SHALL add no empty line. When the saved text is again what it was at the load or at the last `change`, `change` SHALL NOT fire, unless undo brought tags back: that fires no `add`, and a page that keeps its own list reads `change`.

#### Scenario: Typed text
- **WHEN** the field holds `abc`, and `d` is typed at its end
- **THEN** the original field holds `abcd`

#### Scenario: Enter at the end
- **WHEN** the field holds `abc`, and Enter is pressed at its end
- **THEN** the original field holds `abc` and one line break

#### Scenario: Saved and loaded again
- **WHEN** a field that holds `hi ` and a tag is loaded from its own value and its tag is replaced, twice
- **THEN** the original field holds `hi ` and the last tag, without a line break

#### Scenario: Text deleted again
- **WHEN** `d` is typed in a field and deleted, and the field loses the focus
- **THEN** no `change` fires

#### Scenario: Tags that undo brought back
- **WHEN** all of a field with tags is deleted, undo brings it back, and the field loses the focus
- **THEN** `change` fires once, with the text that was there before
