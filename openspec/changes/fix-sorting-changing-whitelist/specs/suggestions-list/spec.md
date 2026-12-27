## ADDED Requirements

### Requirement: Showing or adding the suggestions leaves the whitelist as it was
Opening the list and `dropdown.selectAll()` SHALL NOT add, remove or reorder items of the whitelist, also when a `dropdown.sortby` function sorts the array it gets in place. `dropdown.selectAll()` SHALL NOT empty an array that the function returned.

#### Scenario: `selectAll()` with a function that sorts in place (#1701)
- **WHEN** `duplicates` is `true`, the whitelist is `['b', 'a', 'c']`, `sortby` is `list => list.sort()`, and `dropdown.selectAll()` is called
- **THEN** the tags are `a`, `b` and `c`, and the whitelist is still `['b', 'a', 'c']`

#### Scenario: The list is opened
- **WHEN** the list of the same field is opened
- **THEN** it shows `a`, `b` and `c`, and the whitelist is still `['b', 'a', 'c']`

#### Scenario: The function returns an array the app keeps
- **WHEN** `sortby` returns the same array of `a`, `b` and `c` each time, and `dropdown.selectAll()` is called twice
- **THEN** all three are added both times
