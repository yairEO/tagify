# cross-browser-behaviour Specification

## Purpose

Defines behaviours of Tagify that must be the same in Chromium, Firefox and WebKit, and that must not depend on when a `beforeKeyDown` hook answers.

## Requirements

### Requirement: Enter adds the typed text once
When Enter is pressed in Tagify's input outside mix mode, Tagify SHALL handle the typed text exactly once and SHALL NOT let the key insert a line break, in Chromium, Firefox and WebKit, whether or not a `beforeKeyDown` hook is set and whenever that hook resolves.

#### Scenario: A new value
- **WHEN** the user types `foo` and presses Enter
- **THEN** one tag `foo` is added and exactly one `add` event fires, with no `invalid` event

#### Scenario: A refused value
- **WHEN** the field has the tag `a`, and the user types `a` and presses Enter
- **THEN** exactly one `invalid` event fires

#### Scenario: A hook that resolves later
- **WHEN** `hooks.beforeKeyDown` returns a promise that resolves after 20 ms, and the user types `foo` and presses Enter
- **THEN** one tag `foo` is added and exactly one `add` event fires

### Requirement: Tab completes a highlighted suggestion
When Tab is pressed while a suggestion is highlighted, Tagify SHALL complete the input text to that suggestion and keep the focus in its input, in Chromium, Firefox and WebKit, whether or not a `beforeKeyDown` hook is set and whenever that hook resolves.

#### Scenario: The first Tab
- **WHEN** the whitelist has `apple`, the user types `ap`, the suggestion `apple` is highlighted, and Tab is pressed
- **THEN** the input text is `apple`, no tag is added, and the focus is still in Tagify's input

#### Scenario: A hook that resolves later
- **WHEN** the same happens with a `hooks.beforeKeyDown` that resolves after 20 ms
- **THEN** the input text is `apple`, no tag is added, and the focus is still in Tagify's input

### Requirement: A rejecting `beforeKeyDown` hook cancels the key
When `hooks.beforeKeyDown` returns a promise that rejects, Enter and Tab pressed in Tagify's input outside mix mode SHALL do nothing: no tag is added, no `add` or `invalid` event fires, and the typed text and the focus stay where they are.

#### Scenario: Enter
- **WHEN** the hook rejects, and the user types `foo` and presses Enter
- **THEN** no tag is added, the input still shows `foo`, and the focus is still in Tagify's input

#### Scenario: Tab
- **WHEN** the hook rejects, and the user types `foo` and presses Tab
- **THEN** no tag is added, the input still shows `foo`, and the focus is still in Tagify's input

### Requirement: Replacing a tag that is being edited
`replaceTag(tagElm, tagData)` called on a tag that is in edit mode SHALL end the edit, leave a tag with the given data in its place, and throw nothing, in Chromium, Firefox and WebKit. Afterwards Tagify SHALL NOT consider any tag as being edited.

#### Scenario: After a double-click
- **WHEN** a tag `b` was double-clicked and `replaceTag()` is called on it with `{ value: 'c' }`
- **THEN** the tags are the others and `c`, no tag is in edit mode, and no error is thrown

#### Scenario: The edit state is cleared
- **WHEN** `replaceTag()` has replaced a tag that was being edited
- **THEN** `tagify.state.editing` is `false`
