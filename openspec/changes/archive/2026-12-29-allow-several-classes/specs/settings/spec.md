## ADDED Requirements

### Requirement: A name in `classNames` may hold several classes
Every name in `classNames` SHALL accept several classes separated by a space, and Tagify SHALL behave as with one class. A state SHALL be marked with all of its classes, and they SHALL go when it ends, except one that another state which is still on has too.

#### Scenario: Two classes in every name (#1807)
- **WHEN** Tagify is created on a field with the value `a,b`, with two classes in every name of `classNames`
- **THEN** it loads both tags, a double click edits a tag, and the arrow keys with Enter choose a suggestion

#### Scenario: Two states that share a class
- **WHEN** with `tagEditing: 'ring blue'` and `tagInvalid: 'ring red'`, a tag is edited to a refused text, and then to an allowed one
- **THEN** the tag has `ring` and `blue` and not `red`, and the text is saved only when the edit ends

#### Scenario: A tag on its way out
- **WHEN** with two classes in `tagHide`, a tag is removed, and the value is read from the tags before it has left the page
- **THEN** the removed tag is not in the value
