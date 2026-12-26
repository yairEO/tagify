## ADDED Requirements

### Requirement: Every edit of the text is saved
In mix mode, the original field SHALL hold every edit the user makes in the text, without waiting for another key, also when the field holds `maxTags` tags, and also the line break of Enter (#1664). By default `change` SHALL fire on the blur. The text typed in a tag SHALL be saved when the edit is confirmed, and not when Escape ends it.

#### Scenario: Text typed once `maxTags` is reached
- **WHEN** a field with `maxTags: 1` holds the tag `a` and the text ` w`, and `Y` is typed before the `w`
- **THEN** the original field holds the tag `a` and ` Yw`, and one `change` fires on the blur

#### Scenario: Enter
- **WHEN** Enter is pressed before the `w` of the text ` w`, and no other key
- **THEN** the original field holds a line break before the `w`, and one `change` fires on the blur

#### Scenario: An edit that is dropped
- **WHEN** `Q` is typed in the tag `a`, and Escape is pressed
- **THEN** the original field holds the tag `a`, and no `change` with the typed text fires
