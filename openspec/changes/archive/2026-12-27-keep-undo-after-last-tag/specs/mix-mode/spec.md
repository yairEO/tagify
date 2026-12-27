## ADDED Requirements

### Requirement: injectAtCaret keeps the content of a div around a tag
`injectAtCaret()` with a `<div>` that holds a tag as a direct child SHALL put its text and its tags in the field, without the `<div>`, and without a `<br>` that ends it. The page and the original field SHALL agree, and text typed next SHALL go right after them (#1732).

#### Scenario: A div that ends with a tag
- **WHEN** a `<div>` with `text ` and the tag `x` is injected at the end of `hi `, and `Z` is typed
- **THEN** the field is `hi `, a line break, `text `, the tag `x` and `Z`

#### Scenario: Into an empty field
- **WHEN** the same `<div>` is injected into an empty field
- **THEN** the field is `text ` and the tag `x`, without a line break before them and without an error
