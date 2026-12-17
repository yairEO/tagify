# Spec Delta

## ADDED Requirements

### Requirement: Pasted text stays where it was pasted
Outside mix mode, text pasted into Tagify's input SHALL go in at the caret and replace what is selected. With `pasteAsTags`, the tags SHALL be made from the whole text of the input after the paste. When the focus moved to another field before `hooks.beforePaste` answered, the pasted text SHALL, with `pasteAsTags`, still become a tag.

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

### Requirement: Without `pasteAsTags` pasted text joins the typed text
With `pasteAsTags: false` outside mix mode, pasted text SHALL join the text around it as if it had been typed: the caret stands after it, text typed next continues it, and the suggestions match the whole text of the input.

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

## MODIFIED Requirements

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
