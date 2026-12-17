## ADDED Requirements

### Requirement: A tag added by a method goes to the caret, or to the end of the text
`addTags()` and `addMixTags()` SHALL put the tags at the saved caret, or at the caret of a focused field when none is saved, and SHALL NOT throw. On a field without a caret they, and `injectAtCaret()`, SHALL put the tag at the end of the text, on its line, before the line break that ends the content (decision 47, #709).

#### Scenario: The caret of a focused field
- **WHEN** a field holds `hello world`, the caret is placed after `hello ` without opening the list, `addMixTags(['x'])` is called and `Z` typed
- **THEN** nothing throws, the field is `hello [[{"value":"x"}]] Zworld` (a no-break space after the tag), and `add` fires once

#### Scenario: A field that never had the focus
- **WHEN** a field holds `hello` and `addTags(['x', 'y'])` is called, then `Z` typed
- **THEN** the field is `hello[[{"value":"x"}]] [[{"value":"y"}]] Z`, with no line break before the tags

### Requirement: A Node as `mixMode.insertAfterTag` follows each tag
A Node given as `mixMode.insertAfterTag` SHALL follow each new tag as its own copy (decision 42).

#### Scenario: Two tags
- **WHEN** `insertAfterTag` is the text node `--`, the field holds `hello`, and `addTags(['x', 'y'])` is called
- **THEN** the field is `hello[[{"value":"x"}]]--[[{"value":"y"}]]--`

### Requirement: Each added tag fires one `add` with its element, index and data
In mix mode every added tag SHALL fire `add` once, with `detail.tag` the tag element, `detail.index` its index in `tagify.value` and `detail.data` its data, and no `detail.tags`. `injectAtCaret()` SHALL fire no `add`.

#### Scenario: Two values given to `addTags()`
- **WHEN** `addTags(['x', 'y'])` is called on a field that never had the focus
- **THEN** `add` fires twice: for `x` with index 0 and for `y` with index 1, each with its element

#### Scenario: A suggestion chosen with a click
- **WHEN** `@ra` is typed and the suggestion `randy` is clicked
- **THEN** `add` fires once with the element of `randy`, index 0 and its data

### Requirement: `parseMixTags()` replaces the content and its tags
`parseMixTags()` SHALL replace the tags of the field with those of the text, keep a tag that ends the text, and fire no `add`, `remove` or `change`.

#### Scenario: A field with other tags
- **WHEN** a field holds `old [[x]] text` and `parseMixTags('new [[{"value":"a"}]] text')` is called
- **THEN** the tags are `a` alone, in the input, `tagify.value` and the field, and no event fires

#### Scenario: The same text again, with duplicates allowed
- **WHEN** a field with `duplicates: true` holds `[[a]] and [[b]]` and `parseMixTags()` gets the same text
- **THEN** the tags are `a` and `b`, once each
