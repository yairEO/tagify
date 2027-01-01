# tag-layout Specification

## Purpose

Defines how tags are laid out in the field with Tagify's own stylesheet: tags wrap onto rows, the text of each stays on one line, keeps its spaces, and is cut with an ellipsis where the tag is limited in width, and the field stays inside its container.

## Requirements

### Requirement: Tags wrap onto rows inside the field
With Tagify's stylesheet, tags that do not fit in one row of the field SHALL continue on the next row, inside the field, unless the page's own CSS turns that off (as the README recipes do with `flex-wrap: nowrap`).

#### Scenario: More tags than fit in one row
- **WHEN** the field is 300 px wide and 20 tags of one or two short words are added
- **THEN** the tags take several rows, every tag is inside the field, and each tag is one line high

### Requirement: The field stays inside its container
With Tagify's stylesheet, the field SHALL be at most as wide as its container, also when one of its tags is wider than that.

#### Scenario: A field without a width of its own
- **WHEN** the field has no width of its own, sits in a box 300 px wide, and a tag of one word or several, wider than 300 px, is added
- **THEN** the field is 300 px wide and the tag is cut with an ellipsis

#### Scenario: A width set by the page applies at once
- **WHEN** the page adds the README recipe's rule `.tagify { width: 100%; max-width: 500px; … }` after the field was created
- **THEN** the field is 500 px wide as soon as the rule is added, without an animation

### Requirement: The text of a tag stays on one line
With Tagify's stylesheet, the text of a tag SHALL NOT wrap, whether or not it contains spaces: a tag is one line high, as high as a tag of one short word, in normal, select and mix mode, and while it is being edited.

#### Scenario: A tag of several words that fits
- **WHEN** the tags `a` and `two words` are added to a field with room for both
- **THEN** both tags are equally high, and the text of `two words` takes one line

#### Scenario: Tags of several words in the recipe "Single-row tags with horizontal scrollbar"
- **WHEN** the README recipe's rule (`.tagify { flex-wrap: nowrap; overflow-x: auto; width: 100%; max-width: 500px; scrollbar-width: thin; }`) is added and the 30 tags `two words 0` to `two words 29` are added
- **THEN** all tags are in one row, the text of each takes one line, the field is 500 px wide, and it scrolls horizontally

#### Scenario: Tags of several words in the recipe "Render tags in one single line"
- **WHEN** the README recipe's rule (`.tagify { flex-wrap: nowrap; }`) is added and the 60 tags `two words 0` to `two words 59` are added
- **THEN** all tags are in one row and the text of each takes one line

#### Scenario: Editing a long tag
- **WHEN** a tag of several words that is wider than its field is being edited
- **THEN** its text takes one line, and the caret stays visible while the user types at its end

### Requirement: A tag wider than its maximum width is cut with an ellipsis
With Tagify's stylesheet, a tag whose text does not fit in the tag's maximum width (`--tag--max-width`, or a `max-width` given to `.tagify__tag`) SHALL be that wide at most, one line high, and its text SHALL be cut with an ellipsis, whether the text is one word or several.

#### Scenario: A `max-width` in pixels
- **WHEN** the page has `.tagify__tag { max-width: 60px }` and the tags `a` and `a very long value that does not fit in sixty pixels` are added
- **THEN** the long tag is at most 60 px wide and as high as the tag `a`, and its text has `text-overflow: ellipsis` and is cut (its `scrollWidth` is larger than its `clientWidth`)

#### Scenario: The default maximum width
- **WHEN** the field is 300 px wide and a tag of several words wider than 300 px is added
- **THEN** the tag is no wider than the field, one line high, and its text is cut with an ellipsis

#### Scenario: The value of a select-mode field
- **WHEN** a select-mode field is 300 px wide and an option of several words wider than 300 px is chosen
- **THEN** the value stays inside the field, one line high, and its text is cut with an ellipsis

### Requirement: The text of a tag keeps its spaces
With Tagify's stylesheet, the spaces of a tag's value SHALL be shown as they are, including spaces at the start or the end and several spaces in a row, when `trim` is `false`.

#### Scenario: A value with spaces kept
- **WHEN** `trim` is `false` and the tag `  a   b  ` is added
- **THEN** the tag shows its two leading spaces, the three spaces between `a` and `b`, and its two trailing spaces, and it is wider than the tag `a b`

### Requirement: The tooltip of an allowed tag is its text
The `title` attribute of an allowed tag SHALL be the `title` of its data, or else the text the tag shows, which `tagTextProp` chooses, or else its `value`. While the tag is edited, and has no `title` in its data, it SHALL follow the typed text, and be its `value` while that text is empty.

#### Scenario: Another property is shown
- **WHEN** `tagTextProp` is `name` and the tag `{ value: '1', name: 'Ann' }` is loaded
- **THEN** its tooltip is `Ann`

#### Scenario: A title in the data
- **WHEN** the tag `{ value: '2', name: 'Bob', title: 'The boss' }` is loaded
- **THEN** its tooltip is `The boss`

#### Scenario: An edit
- **WHEN** `a` is typed at the end of the tag `Ann`
- **THEN** its tooltip is `Anna`, also once Enter is pressed
