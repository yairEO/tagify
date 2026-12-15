# template-escaping Specification

## Purpose

Defines which parts of the data of a tag or a suggestion are escaped, or left out, when Tagify writes it as HTML, so that data a user controls cannot run script.

## Requirements

### Requirement: The data of a tag or a suggestion cannot add markup or script
When Tagify writes a tag or a suggestion as HTML, no property of its data SHALL add an element or an event handler to the page, unless `dropdown.escapeHTML` is `false`, which lets the text of a suggestion be HTML. This holds for `addTags()`, a saved value, a paste, a refused tag and the suggestions, and for custom templates that print `class` and `getAttributes()` as the default ones do. The data itself is kept unchanged, and a `__proto__` key in it SHALL NOT change any other object of the page.

#### Scenario: A `class` with markup
- **WHEN** a tag with the `class` `x"><img src=x onerror=…>` is loaded from the saved value of a field, in normal or in mix mode
- **THEN** the tag is shown, no image is added, and nothing runs

#### Scenario: A refused tag
- **WHEN** `validate` refuses a value that holds markup, with a reason that repeats the value
- **THEN** the `title` of the refused tag is that reason as text, and nothing runs

#### Scenario: A suggestion
- **WHEN** a whitelist item has markup in its `class` or in another property, and the suggestions open
- **THEN** the suggestion is shown, no image is added, and nothing runs

### Requirement: A property becomes an attribute only when its name is safe
A property of the data that Tagify writes as an attribute SHALL have its value escaped as a string, once. A property whose name is empty, holds white space, a quote or one of `<` `>` `/` `=`, or starts with `on` in any case, SHALL NOT be written as an attribute.

#### Scenario: Safe names
- **WHEN** a tag has the properties `_id`, `data-x`, `aria-label`, `data.x` and `xml:lang`
- **THEN** each one is an attribute of the tag

#### Scenario: Names left out
- **WHEN** a tag has the properties `onmouseover`, `ONCLICK`, `online` and `a b`
- **THEN** none is an attribute of the tag, and `getCleanValue()` still gives all four
