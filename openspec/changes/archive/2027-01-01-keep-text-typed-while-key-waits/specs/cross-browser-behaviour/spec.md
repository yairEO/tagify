## ADDED Requirements

### Requirement: Text typed before a late hook answers stays
In normal mode, when a `beforeKeyDown` hook answers late, Enter and Tab SHALL act on the text they were pressed for, and what the user typed since SHALL stay in the input with the caret after it, also when the key chose or completed a suggestion (#1854). A later key SHALL NOT add again what an earlier one added. It SHALL take the place of a refused text that is selected (#1843). Text that the blur or a delimiter has added meanwhile SHALL NOT be added again, and when the user changed the text of the key since, it SHALL stay as it is. In select mode nothing SHALL stay in the input that the selected value hides.

#### Scenario: Text typed after Enter
- **WHEN** the user types `foo`, presses Enter, types `bar`, and the hook then resolves
- **THEN** the tag `foo` is added and the input holds `bar`

#### Scenario: A highlighted suggestion
- **WHEN** the whitelist has `foo1`, the user types `foo`, presses Enter on that suggestion, types `bar`, and the hook then resolves
- **THEN** the only tag is `foo1` and the input holds `bar`

#### Scenario: Tab completes a suggestion
- **WHEN** the same happens with Tab
- **THEN** no tag is added and the input holds `foo1bar`

#### Scenario: A second Enter
- **WHEN** the user types `foo`, Enter, `bar`, Enter, and the hook then resolves for both keys
- **THEN** the only tag is `foo`, and the input holds `bar`
