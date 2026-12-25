## ADDED Requirements

### Requirement: An error of a removal is not swallowed
The promise of `removeTags()` SHALL reject with an error thrown while it updates the value, the field and the tags, before it settles. Such an error SHALL NOT stop the rest of the removal: the tags leave the value and the screen, `remove` fires for each, and of several errors the first rejects the promise and the others are logged. An error thrown later, when a tag leaves the DOM after its hide transition, does not reach the promise and is reported by the browser. When the `beforeRemoveTag` hook rejects, the tags SHALL stay and the promise SHALL resolve; when it rejects with an `Error`, that error SHALL be logged.

#### Scenario: An error during the removal
- **WHEN** `originalInputValueFormat` throws while `tagify.removeTags(['a', 'b'])` updates the field
- **THEN** the promise it returned rejects with that error, and `a` and `b` are neither in `tagify.value` nor on screen

#### Scenario: An error after a click on the X button
- **WHEN** `originalInputValueFormat` throws after a click on the X button of a tag
- **THEN** the page gets an unhandled rejection with that error

#### Scenario: The hook cancels
- **WHEN** the `beforeRemoveTag` hook rejects
- **THEN** the tags are unchanged, no `remove` fires, and the promise of `removeTags()` resolves

#### Scenario: The hook fails
- **WHEN** the `beforeRemoveTag` hook rejects with a `TypeError`
- **THEN** the tags are unchanged, the promise of `removeTags()` resolves, and the error is logged as a warning

### Requirement: An event that cannot be made is logged and not dispatched
When making an event fails, `trigger()` SHALL log the cause as a warning, call no listener and throw nothing.

#### Scenario: `null` as the data
- **WHEN** `tagify.trigger('add', null)` is called
- **THEN** one warning with the cause is logged, no `add` listener is called, and nothing is thrown
