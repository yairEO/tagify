## ADDED Requirements

### Requirement: A paste goes to the caret and keeps the other tags
In mix mode, pasted text SHALL go in at the caret, also inside a shadow root, and text typed next SHALL continue after it. When the focus moved to another element before `hooks.beforePaste` answered, the text SHALL still go in where it was pasted, and the focus SHALL stay where it is. With `pasteAsTags`, each pasted mention of a whitelisted value that may start a tag SHALL become a tag at its place in the text. The tags that were there before SHALL keep their data, in `value` and in the original field, and no `remove` SHALL fire for them.

#### Scenario: A mention pasted before the other tags
- **WHEN** `pasteAsTags` is on, the field holds `x [[{"value":"aa"}]] y [[{"value":"cc"}]] z`, the caret is at the start, and `@bb ` is pasted
- **THEN** the tags are `bb`, `aa` and `cc`, in `value` as in the original field, and no `remove` fires

#### Scenario: A mention pasted between two tags
- **WHEN** `pasteAsTags` is on, the field holds `x [[{"value":"aa"}]] y [[{"value":"cc"}]] z`, the caret is after `y `, and `@bb ` is pasted
- **THEN** the tags are `aa`, `bb` and `cc`, and no `remove` fires

#### Scenario: Text pasted in a shadow root (#1591)
- **WHEN** the field is inside a shadow root, `ab` is typed, `X` is pasted between `a` and `b`, and `Z` is typed
- **THEN** the text of the field is `aXZb`

#### Scenario: A hook that answers after another element took the focus, in mix mode
- **WHEN** `ab` is typed, `X` is pasted between `a` and `b`, a button or another text field takes the focus, and `hooks.beforePaste` answers only then
- **THEN** the field holds `aXb`, and the button or the other field has the focus
