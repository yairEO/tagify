# settings Specification

## Purpose

Defines how the settings, the field's attributes and the CSS variables that Tagify reads when it is created are applied to that one instance.

## Requirements

### Requirement: The settings of one instance do not change another
Creating Tagify SHALL NOT change the settings of an instance created before it, nor the defaults of one created after it. `autoComplete` given as `true` or `false` SHALL set `autoComplete.enabled` of that instance and leave its other `autoComplete` settings at their defaults.

#### Scenario: `autoComplete: false` in the first of two fields
- **WHEN** a field is created with `autoComplete: false`, then another without that setting, and `ab` is typed in each with `abc` in the whitelist
- **THEN** the first field suggests no completion, and the second suggests `c`

#### Scenario: A mix-mode field with its own text property
- **WHEN** a mix-mode field is created with `autoComplete: true` and `tagTextProp: 'name'`, then a field with no settings
- **THEN** the second field has `autoComplete.rightKey` `false`, and searches its whitelist by `value` and `searchBy` only

### Requirement: `data-whitelist` and `data-blacklist` are lists split by the delimiters
The `data-whitelist` and `data-blacklist` attributes of the field SHALL replace the `whitelist` and `blacklist` settings. Their text SHALL be split by the `delimiters` setting, as the text of tags is; in mix mode without that setting, by commas; with `delimiters: null`, not at all. Each item SHALL be trimmed unless `trim` is `false`, and an empty item SHALL be dropped.

#### Scenario: Several delimiters
- **WHEN** the field has `data-whitelist="a, b c"` and the setting is `delimiters: ',| '`
- **THEN** the whitelist is `a`, `b`, `c`

#### Scenario: A space after the comma
- **WHEN** the field has `data-blacklist=".NET, PHP"` and `addTags('PHP')` is called
- **THEN** `PHP` is refused

#### Scenario: No delimiters
- **WHEN** the field has `data-whitelist="a,b"` and the setting is `delimiters: null`
- **THEN** the whitelist has one item, `a,b`

#### Scenario: Mix mode
- **WHEN** the field has `data-whitelist="a,b"` and the only setting is `mode: 'mix'`
- **THEN** the whitelist is `a`, `b`

### Requirement: Every value of `--tag-hide-transition` works
Tagify SHALL remove a tag from the page once the first duration of `--tag-hide-transition` has passed, as the browser computes it. With a value that is no valid `transition`, or where the page turns transitions off, the tag SHALL go at once. No value SHALL make the creation of Tagify throw.

#### Scenario: A number without a unit
- **WHEN** `--tag-hide-transition` is `0` and a tag is removed
- **THEN** Tagify is created without an error, and the tag goes at once

#### Scenario: A whole transition
- **WHEN** `--tag-hide-transition` is `all .2s ease-out`
- **THEN** a removed tag goes after 200 ms

### Requirement: `delimiters: null` splits nothing
With `delimiters: null`, which is the default in mix mode, or an empty string, a text SHALL become one tag, whole, also when it holds the word "null".

#### Scenario: The word "null" in a value
- **WHEN** the setting is `delimiters: null` and `addTags('a,null b')` is called
- **THEN** the only tag it adds is `a,null b`

#### Scenario: The word "null" is typed
- **WHEN** the setting is `delimiters: null`, and `nullish x` is typed and confirmed with Enter
- **THEN** the only tag it adds is `nullish x`

### Requirement: A name in `classNames` may hold several classes
Every name in `classNames` SHALL accept several classes separated by a space, and Tagify SHALL behave as with one class. A state SHALL be marked with all of its classes, and they SHALL go when it ends, except one that another state which is still on has too.

#### Scenario: Two classes in every name (#1807)
- **WHEN** Tagify is created on a field with the value `a,b`, with two classes in every name of `classNames`
- **THEN** it loads both tags, a double click edits a tag, and the arrow keys with Enter choose a suggestion

#### Scenario: Two states that share a class
- **WHEN** with `tagEditing: 'ring blue'` and `tagInvalid: 'ring red'`, a tag is edited to a refused text, and then to an allowed one
- **THEN** the tag has `ring` and `blue` and not `red`, and the text is saved only when the edit ends

#### Scenario: A tag on its way out
- **WHEN** with two classes in `tagHide`, a tag is removed, and the value is read from the tags before it has left the page
- **THEN** the removed tag is not in the value

### Requirement: A name in `classNames` may be any class
Every name in `classNames` SHALL accept any class without a double quote, also one that is not a valid CSS selector after a dot.

#### Scenario: Tailwind classes (#1821)
- **WHEN** Tagify is created on a field with the value `a,b`, with classes such as `px-2.5`, `hover:bg-red-500` and `2xl:p-4` first in the names it looks for
- **THEN** it loads both tags, a double click edits a tag, the × removes one, and the arrow keys with Enter choose a suggestion
