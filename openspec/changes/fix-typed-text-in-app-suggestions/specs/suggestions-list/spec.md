## ADDED Requirements

### Requirement: The typed text is not added to an array of the app
In mix mode, when the typed text is offered as the first suggestion, Tagify SHALL leave as it was an array that the app set as `suggestedListItems` or returned from a `dropdown.sortby` function. The list SHALL offer the current text only, not the texts before it.

#### Scenario: An array set when nothing matches (#1704)
- **WHEN** the mode is `mix`, a listener of `dropdown:noMatch` sets `suggestedListItems` to an array the app keeps, which holds `default`, and `@x` and then `y` are typed
- **THEN** the list offers `xy` and `default`, and the array still holds only `default`

#### Scenario: An array returned by `sortby`
- **WHEN** a `sortby` function returns that array each time, and the same is typed
- **THEN** the list offers `xy` and `default`, and the array still holds only `default`
