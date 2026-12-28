## ADDED Requirements

### Requirement: A deletion of tags asks the hook first
In mix mode, when the program gives a `beforeRemoveTag` hook, a key or a cut that would delete tags SHALL ask it once, with all those tags except readonly ones and tags already being removed (#1766). When the hook rejects, nothing SHALL be deleted. When it resolves, the deletion SHALL happen, and undo SHALL bring the tags back if the user did nothing in between. An answer that comes after the user went on SHALL NOT move the caret or the focus, nor delete text typed meanwhile.

#### Scenario: Delete before a tag, and the hook rejects
- **WHEN** the field holds `x [[a]] z`, the caret is right before `a`, Delete is pressed, and the hook rejects
- **THEN** the hook was asked once, and the field and `tagify.value` still hold `a`

#### Scenario: A cut selection with two tags
- **WHEN** the field holds `x [[a]] y [[b]] z`, the text from after `x` to before `z` is cut, and the hook resolves
- **THEN** the hook was asked once, with `a` and `b`, the field holds `xz`, and two `remove` events fire

#### Scenario: Text typed before the answer
- **WHEN** Delete is pressed right before `a`, `q` is typed, and only then the hook resolves
- **THEN** `a` is gone, and `q` stays
