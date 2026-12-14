# Spec Delta

## Purpose

Defines how tags are removed from a mix-mode field: by the keyboard, by the × button, and when Tagify takes back a tag it refused; what fires, and what the original field holds afterwards.

## ADDED Requirements

### Requirement: Every removed tag fires one remove event
In mix mode, each tag that leaves the field SHALL fire exactly one `remove` event, whether the × button, a method, or the browser's own editing (Backspace, Delete, a deleted selection) removed it (decision 13 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`). When the browser removed the element, `e.detail` SHALL hold the tag's `index` in the value before the removal and its `data`.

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

### Requirement: Backspace removes a tag that starts a line
In mix mode, Backspace with the caret directly after a tag SHALL remove that tag in every engine, also when the tag is the first thing on its line (#1482).

#### Scenario: A tag on its own line
- **WHEN** `kenny` is chosen from the list, Enter makes a new line, `stan` is chosen from the list, Enter makes a new line, and Backspace is pressed three times
- **THEN** the line break, the space after `stan` and the tag `stan` are gone, `tagify.value` holds `kenny` only, and the original field does not contain `stan`

### Requirement: A refused tag leaves the original field
In mix mode, a refused tag that Tagify shows for a moment and then removes SHALL also be removed from the original field when it disappears. It fires `invalid` and then `add` (decision 55).

#### Scenario: A duplicate chosen from the list
- **WHEN** the field holds the tag `a`, `duplicates` is `false`, and `a` is chosen from the list again
- **THEN** after the refused tag has disappeared, the original field holds one tag, and `invalid` fired with the message `already exists`

#### Scenario: addTags() with a value outside the whitelist
- **WHEN** `enforceWhitelist` is set and `addTags(['zzz'])` is called
- **THEN** after the refused tag has disappeared, and after a blur, the original field does not contain `zzz`
