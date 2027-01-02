## MODIFIED Requirements

### Requirement: addTags replaces the value typed last
In mix mode, while the caret is in the value being typed or right after it, `addTags()` and `addMixTags()` SHALL put the tag in the place of the whole value, whether or not the list is open. The caret is that of the focused field, or the one saved when the focus left it, also when the end of the value is selected (#1780: also in a shadow root). Once the caret is elsewhere in the field, or back inside a value with a space, they SHALL put the tag at the caret and leave the value as text, which ends it until the user types on in it. A suggestion picked from the list SHALL replace its value wherever the caret is.

#### Scenario: Typed after the field got the focus again
- **WHEN** `dropdown.enabled` is `false`, the field loses the focus and gets it again, ` @ke` is typed after `one`, and `addTags(['kenny'])` is called
- **THEN** the field holds `one ` and the tag `kenny`

#### Scenario: A button clicked right after the typing
- **WHEN** `hi @ke` is typed, and a click on a button of the page calls `addMixTags([{ value: 'stan' }])`
- **THEN** the field holds `hi ` and the tag `stan`

#### Scenario: The caret is inside the value
- **WHEN** `hi @ke` is typed, the caret is moved to before the `e`, the field loses the focus, and `addMixTags([{ value: 'stan' }])` is called
- **THEN** the field holds `hi ` and the tag `stan`

#### Scenario: The caret left the value
- **WHEN** `hi @ke` is typed, the caret is moved to before the `@`, and `addMixTags([{ value: 'stan' }])` is called, with the focus in the field or after it was lost
- **THEN** the field holds `hi `, the tag `stan` and the text `@ke`, and `add` fires once

#### Scenario: The user goes back to the value
- **WHEN** after that the caret is put after `@ke` and `n` is typed
- **THEN** the list opens for `ken`

#### Scenario: A sentence after the pattern character
- **WHEN** `hi @all, see you at noon` is typed, the caret is moved to after `see `, and a button calls `addMixTags([{ value: 'stan' }])`
- **THEN** the tag `stan` is between `see ` and `you`, and all the text is still there

#### Scenario: The same value twice
- **WHEN** `hi @ke @ke` is typed, the caret is put right after the first one, and a button calls `addMixTags([{ value: 'stan' }])`
- **THEN** the field holds `hi @ke`, the tag `stan` and ` @ke`

#### Scenario: Enter after the tag
- **WHEN** `hi @ke` is typed, the caret is moved to before the `@`, `addMixTags([{ value: 'stan' }])` is called, and Enter is pressed
- **THEN** there is a line break between the tag and `@ke`

### Requirement: A delimiter typed after a value makes it a tag in its place
In mix mode with the setting `delimiters`, a delimiter typed after a value SHALL replace the typed value by its tag, whether or not the list is open. The delimiter SHALL stay as text after the tag, with the caret after it. A delimiter typed right after the pattern character SHALL make no tag.

#### Scenario: The list is open (#1249)
- **WHEN** `delimiters` is `,`, the list is open for `hi @foo`, and `,x` is typed
- **THEN** the field holds `hi `, the tag `foo`, and `,x`

#### Scenario: A space right after the pattern character
- **WHEN** `delimiters` is a space, and `hi @ joe` is typed
- **THEN** the field holds `hi @ joe`, there is no tag, and neither `add` nor `remove` fires
