## ADDED Requirements

### Requirement: An error of a removal is not swallowed
The promise of `removeTags()` SHALL reject with an error thrown while the value and the field are updated for the removal. When the `beforeRemoveTag` hook rejects, the tags SHALL stay and the promise SHALL resolve.

#### Scenario: An error during the removal
- **WHEN** `originalInputValueFormat` throws while `tagify.removeTags(['a', 'b'])` updates the field
- **THEN** the promise it returned rejects with that error

#### Scenario: An error after a click on the X button
- **WHEN** `originalInputValueFormat` throws after a click on the X button of a tag
- **THEN** the page gets an unhandled rejection with that error

#### Scenario: The hook cancels
- **WHEN** the `beforeRemoveTag` hook rejects
- **THEN** the tags are unchanged, no `remove` fires, and the promise of `removeTags()` resolves

### Requirement: An event that cannot be made is logged and not dispatched
When making an event fails, `trigger()` SHALL log the cause as a warning, call no listener and throw nothing.

#### Scenario: `null` as the data
- **WHEN** `tagify.trigger('add', null)` is called
- **THEN** one warning with the cause is logged, no `add` listener is called, and nothing is thrown
