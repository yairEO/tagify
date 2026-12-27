## ADDED Requirements

### Requirement: Deleted text does not come back
In select mode, when the edit of the value ends with the text the value had, or with Escape, the value SHALL show its saved text, also when other text was typed before the click that started the edit (#1707). No `add` or `change` SHALL fire, and a later click SHALL save nothing.

#### Scenario: Text typed before the click, and deleted
- **WHEN** Tab moves the focus to the text of the value `Ann`, `x` is typed at its end, the text is clicked, Backspace deletes the `x`, and the field is left
- **THEN** the value shows `Ann`, and after another click on it and leaving again, the original field still holds `Ann`

#### Scenario: Text typed before the click, and Escape
- **WHEN** Tab moves the focus to the text of the value `Ann`, `x` is typed at its end, the text is clicked, and Escape is pressed
- **THEN** the value shows `Ann`, and after another click on it and leaving, the original field still holds `Ann`

#### Scenario: An icon next to the text, and nothing typed
- **WHEN** an app added `<i>star</i>` after the text of the value `Ann`, and the text is clicked and the field is left
- **THEN** the icon is still there
