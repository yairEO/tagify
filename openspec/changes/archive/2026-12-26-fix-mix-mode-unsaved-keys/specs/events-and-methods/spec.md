## ADDED Requirements

### Requirement: A key right after a call in mix mode keeps the events of the call
In mix mode, a key typed right after a method that changes the tags SHALL be saved, and SHALL cancel neither the `change` nor the `remove` of that call (#1665). A load SHALL stay silent.

#### Scenario: A key right after all tags are removed
- **WHEN** `tagify.removeAllTags()` is called and `X` is typed less than 100 ms later
- **THEN** the original field holds `X`, and one `change` and one `remove` fire

#### Scenario: A key right after an empty value is loaded
- **WHEN** `tagify.loadOriginalValues('')` is called and `X` is typed less than 100 ms later
- **THEN** the original field holds `X`, and no `change` fires before the blur
