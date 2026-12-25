## ADDED Requirements

### Requirement: Replacing or removing all the tags ends an edit
When `loadOriginalValues()` or `removeAllTags()` is called while a tag is being edited, the edit SHALL end and the text typed in it SHALL be dropped, without an error and without `edit:beforeUpdate` or `edit:updated`, in every mode and engine. The tags SHALL then be those of the new value, or none, and no `change` SHALL carry the dropped text (#1626).

#### Scenario: A new value is loaded during an edit
- **WHEN** a field holds `a` and `b`, `X` is typed in the tag `b` while it is edited, and `tagify.loadOriginalValues('q,r')` is called
- **THEN** the tags are `q` and `r` on screen, in `tagify.value` and in the original field, and `tagify.state.editing` is `false`

#### Scenario: All tags are removed during an edit in mix mode
- **WHEN** a mix-mode field holds the tag `a`, `X` is typed in it while it is edited, and `tagify.removeAllTags()` is called
- **THEN** there is no tag on screen or in `tagify.value`, and the original field is empty
- **AND** one `change` fires, with the empty value

#### Scenario: A refused text waits in the input
- **WHEN** a field with `maxTags: 2` and `createInvalidTags: false` holds `a` and `b`, the refused `c` waits in the input, the tag `b` is being edited, and `tagify.loadOriginalValues('q')` is called
- **THEN** the only tag is `q`
