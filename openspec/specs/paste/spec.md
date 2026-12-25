# paste Specification

## Purpose

Defines how pasted text becomes tags in normal mode, and how a paste changes a tag that is being edited.

## Requirements

### Requirement: A line break in pasted text ends a tag
With `pasteAsTags` (the default outside mix mode), pasted text SHALL be cut at every line break (`\r\n`, `\r` or `\n`), each line SHALL be split by the `delimiters`, and each part that is not empty after trimming SHALL become a tag, validated as a typed value is. Text typed before the caret joins the start of the first line, and text after the caret joins the end of the last one. The `paste` event fires once, with the text as it was pasted.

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
Text pasted into a tag that is being edited SHALL be inserted once, in every mode and also inside a shadow root, at the caret as plain text, without markup, and the caret SHALL be after it. When the edit ends, the tag SHALL keep one value: the text it shows, with nothing added where the pasted text meets the text around it.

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

#### Scenario: In mix mode
- **WHEN** a mix-mode field holds `x [[{"value":"ab"}]] y`, the tag `ab` is double-clicked, `X` is pasted at the end of its text, and Enter is pressed
- **THEN** while it is edited the tag's text is `abX`, and afterwards the field holds `x [[{"value":"abX"}]] y`

#### Scenario: In a shadow root (#1591)
- **WHEN** the field is inside a shadow root, the tag `ab` is double-clicked, `X` is pasted between `a` and `b`, and the focus leaves the tag
- **THEN** the only tag is `aXb`

### Requirement: Pasted text stays where it was pasted
Outside mix mode, text pasted into Tagify's input SHALL go in at the caret and replace what is selected, also inside a shadow root. With `pasteAsTags`, the tags SHALL be made from the whole text of the input after the paste. When the focus moved to another element before `hooks.beforePaste` answered, the pasted text SHALL still go in where it was pasted, and the focus SHALL stay where it is.

#### Scenario: Between two typed characters (#1562)
- **WHEN** `ab` is typed and `X` is pasted between `a` and `b`
- **THEN** the only tag is `aXb`

#### Scenario: Over a selected character (#1562)
- **WHEN** `abc` is typed, `b` is selected and `X` is pasted
- **THEN** the only tag is `aXc`

#### Scenario: Two lines between two typed characters (#1562)
- **WHEN** `ab` is typed and `X\nY` is pasted between `a` and `b`
- **THEN** the tags are `aX` and `Yb`

#### Scenario: In a shadow root (#1562)
- **WHEN** the field is inside a shadow root, `ab` is typed and `X` is pasted after it
- **THEN** the only tag is `abX`

#### Scenario: A hook that answers after the focus moved
- **WHEN** `X` is pasted, another field is clicked, and `hooks.beforePaste` answers only then
- **THEN** the only tag is `X`

#### Scenario: Between two typed characters in a shadow root (#1591)
- **WHEN** the field is inside a shadow root, `ab` is typed and `X` is pasted between `a` and `b`
- **THEN** the only tag is `aXb`

#### Scenario: A hook that answers after another element took the focus
- **WHEN** `ab` is typed, `X` is pasted, a button or another text field takes the focus, and `hooks.beforePaste` answers only then, with the field in the page or in a shadow root
- **THEN** the tags are `ab` and `X`, and the button or the other field has the focus

### Requirement: Without `pasteAsTags` pasted text joins the typed text
With `pasteAsTags: false` outside mix mode, pasted text SHALL join the text around it as if it had been typed: the caret stands after it, text typed next continues it, and the suggestions match the whole text of the input. This SHALL hold inside a shadow root too. When the focus moved to another element before `hooks.beforePaste` answered, the text SHALL stay in the input.

#### Scenario: Typing after the paste (#1562)
- **WHEN** `pasteAsTags` is `false`, `ab` is typed, `X` is pasted after it, `Z` is typed and Enter is pressed
- **THEN** the only tag is `abXZ`

#### Scenario: A paste before the typed text (#1562)
- **WHEN** `pasteAsTags` is `false`, `ab` is typed, `X` is pasted before it, `Z` is typed and Enter is pressed
- **THEN** the only tag is `XZab`

#### Scenario: A paste over a selected character (#1562)
- **WHEN** `pasteAsTags` is `false`, `abc` is typed, `b` is selected, `X` is pasted, `Z` is typed and Enter is pressed
- **THEN** the only tag is `aXZc`

#### Scenario: The suggestions (#1562)
- **WHEN** `pasteAsTags` is `false`, the whitelist is `apple` and `pear`, `ap` is typed and `p` is pasted
- **THEN** the only suggestion is `apple`

#### Scenario: In a shadow root (#1591)
- **WHEN** the field is inside a shadow root, `pasteAsTags` is `false`, `ab` is typed, `X` is pasted after it, between `a` and `b`, or over the selected `b`, and `Z` is typed
- **THEN** the input holds `abXZ`, `aXZb` or `aXZ`

#### Scenario: A hook that answers after the focus moved, without `pasteAsTags`
- **WHEN** `pasteAsTags` is `false`, `ab` is typed, `X` is pasted, a button or another text field takes the focus, and `hooks.beforePaste` answers only then
- **THEN** the only tag is `ab`, the input holds `X`, and the button or the other field has the focus

#### Scenario: Text typed before the hook answers
- **WHEN** `pasteAsTags` is `false`, `ab` is typed, `X` is pasted after it, `c` is typed, and `hooks.beforePaste` answers only then
- **THEN** the input holds `abcX`, and text typed next comes after `X`
