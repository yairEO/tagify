# mix-mode Specification

## Purpose

Defines how tags are removed from a mix-mode field: by the keyboard, by the × button, and when Tagify takes back a tag it refused; what fires, and what the original field holds afterwards.

## Requirements

### Requirement: Every removed tag fires one remove event
In mix mode, each tag that leaves the field SHALL fire exactly one `remove` event, whether the × button, a method, or the browser's own editing (Backspace, Delete, a deleted selection) removed it (decision 13 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`). When the browser removed the element of a tag of `tagify.value`, `e.detail` SHALL hold the tag's `index` in the value before the removal and its `data`.

#### Scenario: Backspace directly after a tag
- **WHEN** the field holds `hello [[kenny]] and [[stan]] end`, the caret is directly after `kenny`, and Backspace is pressed
- **THEN** `kenny` is no longer a tag, the original field is `hello  and [[{"value":"stan"}]] end`, and one `remove` has fired

#### Scenario: Delete directly before a tag
- **WHEN** the caret is directly before `stan` and Delete is pressed
- **THEN** `stan` is no longer a tag, and one `remove` has fired

#### Scenario: A selection across two tags
- **WHEN** the field holds `one [[a]] two [[b]] three [[c]] four`, the text from inside `one` to inside `three` is selected, and Backspace is pressed
- **THEN** only `c` is left, and `remove` has fired for `a` and then `b`

#### Scenario: A remove listener inserts at the caret (#1366)
- **WHEN** a `remove` listener calls `tagify.injectAtCaret(e.detail.data.value)`, and Backspace removes the tag `Dave` of `some text [[{"value":"Dave"}]] and more`
- **THEN** the input shows `some text Dave and more`, with no tag

#### Scenario: A key pressed while a removed tag is hiding
- **WHEN** `removeTags()` removes the tag `DEF` of `ABC [[DEF]] end`, a key is typed during its 300 ms transition, and another after it
- **THEN** one `remove` has fired

#### Scenario: A key pressed while a refused tag is shown
- **WHEN** a duplicate is refused in a field with `duplicates: false`, a key is typed while the refused tag is shown, and another after it is gone
- **THEN** no `remove` has fired

### Requirement: A kept invalid tag removed by the browser fires remove
In mix mode with `keepInvalidTags`, a kept invalid tag is not in `tagify.value`. When the browser removes it, one `remove` SHALL fire, and `e.detail` SHALL be what its × gives: the `tag` element and its `index`.

#### Scenario: Backspace directly after a tag kept by keepInvalidTags
- **WHEN** `keepInvalidTags` is set, a duplicate `a` is kept as an invalid tag, the caret is at the start of the text after it, and Backspace is pressed
- **THEN** the kept tag is gone, and one `remove` has fired

### Requirement: Backspace removes a tag that starts a line
In mix mode, Backspace with the caret directly after a tag SHALL remove that tag in every engine, also when the tag is the first thing on its line (#1482).

#### Scenario: A tag on its own line
- **WHEN** `kenny` is chosen from the list, Enter makes a new line, `stan` is chosen from the list, Enter makes a new line, and Backspace is pressed three times
- **THEN** the line break, the space after `stan` and the tag `stan` are gone, `tagify.value` holds `kenny` only, and the original field does not contain `stan`

#### Scenario: A readonly tag at the end
- **WHEN** the field holds `[[b]] and ` and then a readonly tag `sig`, the caret is directly after `b`, and Backspace is pressed
- **THEN** `b` is gone and `sig` stays

#### Scenario: Delete right after a readonly tag
- **WHEN** the field holds a readonly tag `ro`, then ` and `, then the tag `x`, the caret is directly after `ro`, and Delete is pressed
- **THEN** the space after `ro` is gone, and both tags stay

#### Scenario: A tag that is still hiding
- **WHEN** `removeTags()` removes the tag `DEF` of `ABC [[DEF]] end`, and Backspace is pressed with the caret directly after it during its 300 ms transition
- **THEN** one `remove` fires for it, with `index` 0

#### Scenario: A beforeKeyDown hook that answers later
- **WHEN** `hooks.beforeKeyDown` answers 50 ms after each key, the field holds `ABC [[DEF]]` and a no-break space, the caret is after the space, and Backspace is pressed
- **THEN** the space is gone and `DEF` stays: the key acts on what was before the caret when it was pressed

### Requirement: A refused tag leaves the original field
In mix mode, a refused tag that Tagify shows for a moment and then removes SHALL also be removed from the original field when it disappears. It fires `invalid` and then `add` (decision 55).

#### Scenario: A duplicate chosen from the list
- **WHEN** the field holds the tag `a`, `duplicates` is `false`, and `a` is chosen from the list again
- **THEN** after the refused tag has disappeared, the original field holds one tag, and `invalid` fired with the message `already exists`

#### Scenario: addTags() with a value outside the whitelist
- **WHEN** `enforceWhitelist` is set and `addTags(['zzz'])` is called
- **THEN** after the refused tag has disappeared, and after a blur, the original field does not contain `zzz`

#### Scenario: A kept invalid tag removed with its × (keepInvalidTags)
- **WHEN** `keepInvalidTags` is set, a duplicate `a` is kept as an invalid tag, and its × is clicked
- **THEN** the original field holds one tag, and one `change` has fired, with that value
