## ADDED Requirements

### Requirement: The caret stays where it is when a tag is removed
In mix mode, when a tag is removed, the caret or the selected text SHALL stay at the same characters (#1776).

#### Scenario: The caret in the text after the tag
- **WHEN** the field holds `x [[a]] zabcdef [[b]] w`, the caret is after `za`, `removeTags('a')` is called, and `Q` is typed
- **THEN** the field holds `x  zaQbcdef [[b]] w`

#### Scenario: Text selected around the tag
- **WHEN** the text from after `x` to after `za` is selected, `removeTags('a')` is called, and `Q` is typed
- **THEN** only the selected text is replaced: the field holds `xQbcdef [[b]] w`

#### Scenario: Typing after Backspace removed a tag
- **WHEN** the field holds `x [[a]] z`, Backspace is pressed right after the tag, and `Q` is typed
- **THEN** the field holds `x Q z`
