## ADDED Requirements

### Requirement: A tag stays in the field until its removal is agreed
In mix mode, a tag that `removeTags()` was asked to remove SHALL stay in the original field until the `beforeRemoveTag` hook resolves, whatever updates the field meanwhile, and SHALL stay there when the hook rejects. A refused tag without `keepInvalidTags` SHALL be left out of the field, whatever the hook answers, until an edit makes it valid. A tag whose `value` was emptied while it was edited SHALL be left out once its removal is asked for, whatever the hook answers.

#### Scenario: The hook rejects
- **WHEN** the field holds the tags `a` and `b` among text, the × of `a` is clicked, the hook rejects, and `tagify.update()` is called
- **THEN** both tags are shown, and the original field still holds both

#### Scenario: The hook has not answered
- **WHEN** the × of `a` is clicked, the promise of the hook is pending, and `tagify.update()` is called
- **THEN** the original field still holds both tags

#### Scenario: A refused tag
- **WHEN** a value of the `blacklist` is added, the hook rejects its removal a second later, and `tagify.update()` is called
- **THEN** the original field does not hold the refused value, and holds the tag once it is edited to a valid one

#### Scenario: A tag emptied while editing
- **WHEN** the text of a tag is deleted while it is edited, Enter is pressed, the hook rejects, and `tagify.update()` is called
- **THEN** the original field holds no tag without a value
