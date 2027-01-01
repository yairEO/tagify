## ADDED Requirements

### Requirement: The text of every element in the field is saved
In mix mode, the original field SHALL hold the text of any element in the field, in its order in the page, also text that is not shown, without the element itself and without HTML comments. A tag in such an element SHALL be saved as a tag.

#### Scenario: A link
- **WHEN** the field holds `one two`, and the program adds `<a href="#">link</a>` after `one ` with `injectAtCaret()`
- **THEN** the original field holds `one linktwo`

#### Scenario: Elements in an element
- **WHEN** the program adds `<span>a <em>b</em></span>` after `one `
- **THEN** the original field holds `one a btwo`

#### Scenario: A tag in a link
- **WHEN** the program adds a link `link` after `one `, and a tag `x` is added at the caret at its end
- **THEN** the original field holds `one link`, the tag `x` as a tag, a space and `two`

#### Scenario: Integrated mix mode without the class of Tagify
- **WHEN** Tagify is made with `mixMode.integrated` on an element without the class `tagify` that holds `hi [[a]] yo`
- **THEN** the saved text holds the tag `a` as a tag
