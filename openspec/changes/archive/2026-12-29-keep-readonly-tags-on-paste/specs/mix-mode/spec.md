# mix-mode

## ADDED Requirements

### Requirement: A paste over a selection keeps the readonly tags
In mix mode, content inserted over a selection SHALL replace the selected text and tags, except the readonly tags (not a refused one), which SHALL stay after it, in the field and in `tagify.value`, and fire no `remove` (#1797). With `pasteAsTags` they count for `maxTags` and for duplicates. A tag that the selection of a paste starts or ends in SHALL stay whole, with the pasted text beside it.

#### Scenario: Everything is selected
- **WHEN** the field holds `one `, a readonly tag and ` two`, everything is selected, `new` is pasted, and `y` is typed
- **THEN** the field holds `newy` and the readonly tag

#### Scenario: The value of the readonly tag is pasted
- **WHEN** a readonly tag `ro` is selected, and `@ro` is pasted with `pasteAsTags`
- **THEN** the field holds the text `@ro` and the one tag `ro`

#### Scenario: The focus moves before `beforePaste` resolves
- **WHEN** everything is selected, `new` is pasted, a button takes the focus, and only then `hooks.beforePaste` resolves
- **THEN** the field holds `new` and the readonly tag, and the button keeps the focus

#### Scenario: The selection ends inside a tag
- **WHEN** the mouse selects from after `on` in `one ` into the readonly tag after it, and `new` is pasted
- **THEN** the field holds `onnew` and the tag, which still shows its text

#### Scenario: The pasted text ends with a line break
- **WHEN** everything is selected, `new` and a line break are pasted, and `y` is typed
- **THEN** the field holds `new`, a line break, `y` and the readonly tag
