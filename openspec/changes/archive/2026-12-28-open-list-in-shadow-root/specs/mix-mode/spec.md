## ADDED Requirements

### Requirement: Typing a tag works in a shadow root
In mix mode, with the field in a shadow root, typing the pattern SHALL open the list, and a chosen suggestion or a typed delimiter SHALL put the tag in the place of the typed text, as in a page. A tag added by a method SHALL go to the caret (#1780).

#### Scenario: A suggestion is chosen
- **WHEN** the field in a shadow root holds `one two`, `@k` is typed after `one `, and `kenny` is chosen with Enter or a click
- **THEN** the field holds `one `, the tag `kenny`, and `two`

#### Scenario: A delimiter is typed
- **WHEN** `delimiters` is `,` and `@foo,` is typed after `one `
- **THEN** the field holds `one `, the tag `foo`, and `,two`

#### Scenario: The field is clicked
- **WHEN** the field is clicked, `@k` typed, and ArrowDown and Enter pressed
- **THEN** the second suggestion is the tag

#### Scenario: The list is closed
- **WHEN** `@ke` is typed after `one ` and the list is turned off, or was closed with Escape, and `addTags(['kenny'])` is called
- **THEN** the field holds `one `, the tag `kenny`, and `two`

#### Scenario: Tags are added at two places
- **WHEN** `addTags(['a'])` is called with the caret at the end, then the caret is placed after `one ` and `addTags(['b'])` is called
- **THEN** `b` is after `one `, and `a` after `two`

### Requirement: Escape closes the list for one value only
In mix mode, after Escape closed the list of a typed value, the list SHALL stay closed while that value is typed on, and SHALL open for another value, also one that starts with the same letter.

#### Scenario: Another value with the same first letter
- **WHEN** Escape closes the list of `hi @ke`, and ` and @ke` is inserted
- **THEN** the list opens

### Requirement: addTags replaces the value typed last
In mix mode, `addTags()` SHALL put its tag in the place of the value being typed, whether or not the list is open, also when the field lost the focus before that value was typed, and when the end of the value is selected (#1780: also in a shadow root).

#### Scenario: Typed after the field got the focus again
- **WHEN** `dropdown.enabled` is `false`, the field loses the focus and gets it again, ` @ke` is typed after `one`, and `addTags(['kenny'])` is called
- **THEN** the field holds `one ` and the tag `kenny`
