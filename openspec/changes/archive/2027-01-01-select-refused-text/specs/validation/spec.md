## MODIFIED Requirements

### Requirement: With `createInvalidTags: false` a refused value the user gave stays in the input
In normal mode, when `createInvalidTags` is `false` and `skipInvalid` is not set, a refused value SHALL create no tag element at any moment. When the user confirmed it (Enter, Tab, ArrowRight, a blur or a typed delimiter), pasted it, or chose it from the suggestions, its text SHALL go back to Tagify's input, with the caret at its end. After Enter, Tab or a typed delimiter it SHALL be selected instead, also when the key chose a suggestion, unless `dropdown.clearOnSelect` is `false`, so that typing on replaces it (#1562, #1843). When a listener moved the focus away from the input, the focus SHALL stay there.

#### Scenario: A typed duplicate confirmed with Enter
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `a` is typed and Enter is pressed
- **THEN** Tagify's input holds `a`, selected, and the only tag is `a`

#### Scenario: The next value typed after Enter (#1843)
- **WHEN** the field has the tag `red`, `createInvalidTags` is `false`, `red` is typed and confirmed with Enter or Tab, with the list closed, open with nothing highlighted, or open with the suggestion `red` highlighted, and `blue` is typed and confirmed
- **THEN** the tags are `red` and `blue`

#### Scenario: The refused text is corrected after Enter (#1843)
- **WHEN** the same `red` is refused after Enter, ArrowRight is pressed, and `dish` is typed and confirmed
- **THEN** the tags are `red` and `reddish`

#### Scenario: A switch to another window after Enter (#1843)
- **WHEN** the same `red` is refused after Enter, the user switches to another window and back, and `blue` is typed
- **THEN** Tagify's input holds `blue`
- **WHEN** instead the user switches windows before Enter, while the text is being typed
- **THEN** Tagify's input holds `redblue`

#### Scenario: A listener of `invalid` moves the focus (#1843)
- **WHEN** a listener of `invalid` focuses another field, and a refused value is confirmed with Enter
- **THEN** the other field keeps the focus

#### Scenario: A typed duplicate when the focus leaves the field
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, `a` is typed, and a button outside the field is clicked
- **THEN** Tagify's input holds `a`, and the only tag is `a`

#### Scenario: A value that does not match `pattern`, then a corrected one (#1074)
- **WHEN** `createInvalidTags` is `false`, `pattern` is `/^\d+$/`, and `abc` is typed and Enter is pressed
- **THEN** no tag element is added at any moment and Tagify's input holds `abc`
- **WHEN** the text is then replaced with `123` and Enter is pressed
- **THEN** `123` becomes the only tag

#### Scenario: A paste with refused and accepted values
- **WHEN** the field has the tags `tag1` and `tag2`, `createInvalidTags` is `false`, `blacklist` is `['bad']`, and `tag1, bad, ok` is pasted
- **THEN** the tags are `tag1`, `tag2` and `ok`, and Tagify's input holds `tag1,bad`

#### Scenario: A refused suggestion chosen in the list
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, the whitelist is `['a']` with `dropdown.includeSelectedTags`, and the suggestion `a` is clicked
- **THEN** Tagify's input holds `a`, and a key typed next goes after it

#### Scenario: A typed duplicate followed by a delimiter (#1562)
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `a,` is typed
- **THEN** Tagify's input holds `a`, selected, the only tag is `a`, and a key typed next replaces it

#### Scenario: A listener of `add` moves the focus (#1562)
- **WHEN** a listener of `add` focuses another field, and `a,` is typed
- **THEN** `a` is a tag, and the other field keeps the focus

#### Scenario: Typing on after a refused value (#1562)
- **WHEN** the field has the tag `red`, `createInvalidTags` is `false`, and `red,blue,` is typed
- **THEN** the tags are `red` and `blue`, and Tagify's input is empty

#### Scenario: A delimiter typed between an accepted value and a refused one (#1562)
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and a comma is typed between the characters of `ba`
- **THEN** the tags are `a` and `b`, and Tagify's input holds `a`
