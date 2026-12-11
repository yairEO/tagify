# paste Specification

## Purpose

Defines how pasted text becomes tags in normal mode, and how a paste changes a tag that is being edited.

## Requirements

### Requirement: A line break in pasted text ends a tag
With `pasteAsTags` (the default outside mix mode), pasted text SHALL be cut at every line break (`\r\n`, `\r` or `\n`), each line SHALL be split by the `delimiters`, and each part that is not empty after trimming SHALL become a tag, validated as a typed value is. Text already typed in Tagify's input joins the start of the first line. The `paste` event fires once, with the text as it was pasted.

#### Scenario: Three lines into an empty field
- **WHEN** `a\nb\nc` is pasted into an empty field
- **THEN** the tags are `a`, `b` and `c`

#### Scenario: Lines next to existing tags
- **WHEN** the field has the tags `tag1` and `tag2`, and `one\ntwo\nthree` is pasted
- **THEN** the tags are `tag1`, `tag2`, `one`, `two` and `three`

#### Scenario: Lines of e-mail addresses with a repeated one (#267)
- **WHEN** `delimiters` is `',| |:'`, `keepInvalidTags` is `true`, `duplicates` is `false`, and the four lines `example@fake.com`, `example2@fake.com`, `example@fake.com`, `example3@fake.com` are pasted
- **THEN** the tags are the three different addresses, and the repeated one is shown refused: four tag elements

#### Scenario: Line breaks of Windows and of old Macs
- **WHEN** `a\r\nb\rc` is pasted into an empty field
- **THEN** the tags are `a`, `b` and `c`

#### Scenario: Empty and blank lines
- **WHEN** `\na\n\n  \nb\n` is pasted into an empty field
- **THEN** the tags are `a` and `b`

#### Scenario: Lines that also hold delimiters
- **WHEN** `a, b\nc` is pasted into an empty field
- **THEN** the tags are `a`, `b` and `c`, and `paste` fires once

#### Scenario: Lines after typed text
- **WHEN** `x` is typed and then `a\nb` is pasted
- **THEN** the tags are `xa` and `b`

### Requirement: A paste into a tag being edited inserts plain text at the caret
Text pasted into a tag that is being edited SHALL be inserted at the caret as plain text, without markup, and the caret SHALL be after it. When the edit ends, the tag SHALL keep one value: the text it shows, with nothing added where the pasted text meets the text around it.

#### Scenario: Text and markup pasted at the end (#1131)
- **WHEN** the tag `a` is double-clicked and a paste with the `text/plain` `bold` and the `text/html` `<b>bold</b>` arrives in its text, and then Enter is pressed
- **THEN** while it is edited the tag's text is `abold` without a child element, and after Enter the only tag is `abold`

#### Scenario: Text pasted at the caret
- **WHEN** the tag `b` of the field `a,b` is double-clicked, `XY` is pasted into its text, and Enter is pressed
- **THEN** no tag is in edit mode, and the tags are `a` and `bXY`

#### Scenario: Typing after the paste
- **WHEN** the tag `a` is double-clicked, `bold` is pasted into its text, `Z` is typed, and Enter is pressed
- **THEN** the only tag is `aboldZ`

#### Scenario: A paste in the middle of the text
- **WHEN** the tag `ab` is double-clicked, ArrowLeft is pressed, `X` is pasted, `Z` is typed, and Enter is pressed
- **THEN** the only tag is `aXZb`

#### Scenario: A template that puts an element before the text
- **WHEN** a custom `tag` template puts an element before the text inside the editable element, the tag `a` is double-clicked, `bold` is pasted, `Z` is typed, and Enter is pressed
- **THEN** no error is thrown, and the tag's value is `aboldZ`
