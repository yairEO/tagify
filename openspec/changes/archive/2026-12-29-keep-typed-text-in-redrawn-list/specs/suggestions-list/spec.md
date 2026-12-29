## ADDED Requirements

### Requirement: Removing a tag leaves the list of a typed tag open
In mix mode, when `removeTags()` removes a tag while the list is open for a tag that is being typed, the list SHALL keep its suggestions, the typed text included, and the highlighted one, so that Enter chooses it. The removed tag SHALL be offered again from the next letter on.

#### Scenario: The typed text is highlighted (#1800)
- **WHEN** the whitelist is `kenny` and `kyle`, `@ke` is typed, `removeTags('a')` is called, and Enter is pressed
- **THEN** `ke` becomes a tag

#### Scenario: Another suggestion is highlighted
- **WHEN** the same is typed, ArrowDown moves to `kenny`, `removeTags('a')` is called, and Enter is pressed
- **THEN** `kenny` becomes a tag

#### Scenario: Nothing matches
- **WHEN** `@zz` is typed, `removeTags('a')` is called, and Enter is pressed
- **THEN** `zz` becomes a tag

#### Scenario: The removed tag matches the typed text
- **WHEN** `kyle` is a tag, `@k` is typed, `removeTags('kyle')` is called, and `y` is typed
- **THEN** the list offers `ky` and `kyle`
