## ADDED Requirements

### Requirement: A suggestion picked during an edit ignores what `transformTag` returns
When the user picks a suggestion while editing a tag, the suggestion SHALL replace the tag with the data as `transformTag` changed it, whatever that function returns (#1718).

#### Scenario: `transformTag` returns a text
- **WHEN** `transformTag` is `tagData => tagData.value = tagData.value.toUpperCase()`, a tag is edited, and the suggestion `banana` is picked
- **THEN** the tag is `BANANA`, and the original field holds it
