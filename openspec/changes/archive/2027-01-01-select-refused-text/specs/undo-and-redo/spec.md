## MODIFIED Requirements

### Requirement: Undo stops at a refused text that was put back
With `createInvalidTags: false`, once a refused text has gone back to the input, undo SHALL leave that text there, and redo SHALL give back only what was added after it, by the user or by a program (#1792). In WebKit, typing after an undo that was stopped there MAY still bring the text back twice (#1789).

#### Scenario: Typing on after a refusal
- **WHEN** `abc` is typed, Enter is pressed, `abc` is refused and stays in the input, End is pressed, `E` is typed, then undo and redo
- **THEN** the input holds `abc` after the undo, and `abcE` after the redo

#### Scenario: Undo right after the refusal
- **WHEN** `abc` is typed, Enter is pressed, `abc` is refused and stays in the input, then undo, and `E` is typed
- **THEN** the input holds `E`: the text is still selected after the undo

#### Scenario: Undo more often than there is something to undo
- **WHEN** the same is done, then undo twice and redo
- **THEN** the input holds `abc`
