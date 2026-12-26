## ADDED Requirements

### Requirement: A chosen suggestion goes where the user types
While a refused edit of a tag is open, a chosen suggestion SHALL replace that tag only when the user is editing it. When the user went on to type in the input, the suggestion SHALL become a tag there, and the tag of the refused edit SHALL stay (#1670).

#### Scenario: Chosen for text typed in mix mode
- **WHEN** an edit of the tag `a` was refused and is still open, ` @ke` is typed at the end of the text, and a suggestion is chosen with Enter or a click
- **THEN** the typed `@ke` becomes a tag, and the tag `a` stays in the original field

#### Scenario: Chosen for text typed in normal mode
- **WHEN** an edit of the tag `a` was refused and is still open, `k` is typed in the input, and the suggestion `kenny` is chosen
- **THEN** a tag `kenny` is added, and the tag `a` stays

#### Scenario: Chosen back in the tag
- **WHEN** the user clicks in the text of the refused tag again, types `k`, and chooses `kenny`
- **THEN** `kenny` replaces that tag
