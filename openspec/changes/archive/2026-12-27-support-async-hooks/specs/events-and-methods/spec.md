## ADDED Requirements

### Requirement: Hooks and callbacks can be `async` functions
Each hook in `hooks` SHALL be called and waited for, and each function in `callbacks` SHALL be called, also when it is an `async` function. An `async` hook that throws SHALL count as one that rejects.

#### Scenario: An `async` hook (#1714)
- **WHEN** `beforeKeyDown`, `beforePaste`, `suggestionClick` and `beforeRemoveTag` are `async` functions, and the user types a tag, pastes one, picks a suggestion and removes a tag
- **THEN** each hook is called, and each action happens once its hook resolves

#### Scenario: An `async` hook that throws
- **WHEN** `beforeRemoveTag` is an `async` function that throws a `TypeError`, and `removeTags('a')` is called
- **THEN** the tag stays, no `remove` fires, and the error is logged

#### Scenario: An `async` callback (#1446, #1448)
- **WHEN** `callbacks` holds an `async` function for `add`, and a tag is added
- **THEN** the function is called with the event
