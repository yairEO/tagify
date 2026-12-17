## ADDED Requirements

### Requirement: A list that opens right after another one closed can be used
A suggestions list that Tagify places SHALL take keys and clicks, and count as open until it closes, however soon after the previous list it is shown. A focus that returns to the field within 100 ms after the list closed SHALL still not open it again.

#### Scenario: The next value typed at once
- **WHEN** Enter chooses `aaa`, `b` is typed within 100 ms, and Enter is pressed
- **THEN** the tags are `aaa` and `bbb`

#### Scenario: In mix mode
- **WHEN** Enter chooses `aaa`, `@` is typed within 100 ms, and `bbb` is clicked in the list
- **THEN** the tags are `aaa` and `bbb`

### Requirement: The list offers used values when duplicates are allowed
Unless it is given, the setting `dropdown.includeSelectedTags` SHALL have the value of `duplicates` in normal and in mix mode; select mode keeps setting it to `true`. With `duplicates: true` the list SHALL therefore offer the values that are tags already, and choosing one SHALL add it again.

#### Scenario: Duplicates are allowed (#366)
- **WHEN** `duplicates` is `true`, the whitelist is `apple` and `apricot`, `apple` is a tag, and the list opens
- **THEN** it offers `apple` and `apricot`

#### Scenario: Duplicates are allowed, and used values are turned off
- **WHEN** `dropdown.includeSelectedTags` is `false` as well
- **THEN** the list offers `apricot` only
