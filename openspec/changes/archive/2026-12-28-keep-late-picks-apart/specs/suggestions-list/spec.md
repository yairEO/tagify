## MODIFIED Requirements

### Requirement: A suggestion picked in the input waits for the `suggestionClick` hook without touching other tags
When the user picks a suggestion for text typed in the input, and the `suggestionClick` hook agrees later, the suggestion SHALL become a new tag, also when the user edits another tag by then. That edit SHALL go on, with its focus. Until the hook answers, the typed text SHALL NOT be added when the focus leaves the input. When the hook refuses and the focus has left the input, the typed text SHALL be added as when the focus leaves it (#1762). When the focus is in another field by the time the hook answers, it SHALL stay there (#1784). In mix mode the suggestion SHALL replace the typed tag it was picked for, unless that was deleted or typed on in, and another typed tag that the user went on to SHALL keep the caret and its list (#1787).

#### Scenario: Another tag is edited meanwhile
- **WHEN** the tags are `a` and `b`, `ban` is typed, the suggestion `banana` is chosen with a click or Enter, `a` is double-clicked, and the hook then resolves
- **THEN** the tags are `a`, `b` and `banana`, and `a` is still being edited

#### Scenario: The hook refuses late
- **WHEN** the hook rejects instead
- **THEN** the tags are `a`, `b` and `ban`, and `a` is still being edited

#### Scenario: The user leaves the field
- **WHEN** the suggestion is chosen with Enter, and the user clicks another field before the hook resolves
- **THEN** the tags are `a`, `b` and `banana`

#### Scenario: Mix mode
- **WHEN** the suggestion is chosen for the typed tag `@ban`, and another tag is edited before the hook resolves
- **THEN** the suggestion replaces the typed tag, and the edit goes on

#### Scenario: Text typed after the pick
- **WHEN** `addTagOnBlur` is `false`, and the user types on in the input and then edits another tag before the hook resolves
- **THEN** the text stays in the input, and no tag is added

#### Scenario: The focus is in another field
- **WHEN** the suggestion is chosen, the user clicks another field, the hook resolves, and `x` is typed
- **THEN** the suggestion is a tag, and the other field holds `x`

#### Scenario: Two typed tags
- **WHEN** a suggestion is chosen for `@ban` and then one for `@che` in `hi @ban and @che`, and the hook resolves for both, in any order
- **THEN** each suggestion replaces its own typed tag

#### Scenario: A tag that is still being typed
- **WHEN** a suggestion is chosen for `@ban`, ` and @c` is typed, and the hook resolves
- **THEN** the suggestion replaces `@ban`, the list for `@c` stays open, and typing goes on after `@c`

#### Scenario: A typed tag that was typed on in
- **WHEN** a suggestion is chosen for `@ban`, `dit` is typed, and the hook resolves
- **THEN** the text stays `@bandit`, and no tag is added

#### Scenario: A typed tag that was deleted
- **WHEN** a suggestion is chosen for `@ban`, the typed tag is deleted, and the hook resolves
- **THEN** no tag is added

#### Scenario: The tag before it takes the last place
- **WHEN** suggestions are chosen for two typed tags, `maxTags` is `1`, and the hook resolves for both
- **THEN** the typed tag answered last stays text
