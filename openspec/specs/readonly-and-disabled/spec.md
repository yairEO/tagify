# readonly-and-disabled Specification

## Purpose

Defines how a field becomes read-only or disabled (by attribute, setting or method) and is unlocked again, what unlocking gives back, what a locked field allows in each mode and with the keyboard, and the `required` setting.

## Requirements

### Requirement: Unlocking gives back what locking took
A field locked by an attribute, the setting `readonly: true`, `setReadonly(true)` or `setDisabled(true)` SHALL have `userInput` off. When the last lock is lifted, `userInput` and `dropdown.enabled` SHALL be what they were just before the lock, a `tagify.userInput = …` included, except for a `userInput` set while the field was locked, which applies then. Unlocking SHALL NOT throw without a `dropdown` setting (#1498, defect 26).

#### Scenario: A field created read-only without a dropdown setting
- **WHEN** a field with the `readonly` attribute and the whitelist `abc` is unlocked with `setReadonly(false)`, and `a` then `b` are typed
- **THEN** nothing throws, no list opens after `a`, and the list shows `abc` after `b`

#### Scenario: userInput false survives a lock
- **WHEN** a field with `userInput: false` is locked and unlocked
- **THEN** nothing in it is editable, typing adds nothing, and a suggestion can still be chosen

### Requirement: A call that changes no lock changes nothing
A call of `setReadonly()` or `setDisabled()` that neither locks an unlocked field nor lifts its last lock SHALL change neither `userInput`, `dropdown.enabled`, nor what can be edited or focused.

#### Scenario: A field that was never locked
- **WHEN** `setReadonly(false)` is called on a field with `userInput: false` that is not read-only
- **THEN** nothing in it is editable

#### Scenario: The other lock lifted from a read-only field
- **WHEN** `setDisabled(false)` is called on an empty field that has only the `readonly` attribute
- **THEN** it stays read-only, nothing in it is editable, and Tab still reaches it

### Requirement: Each lock is lifted by its own method
A field that is both read-only and disabled SHALL stay locked until both are lifted: `setReadonly(false)` SHALL leave it disabled, and `setDisabled(false)` SHALL leave it read-only.

#### Scenario: Read-only lifted, disabled kept
- **WHEN** an empty field has the `readonly` and `disabled` attributes, and `setReadonly(false)` is called
- **THEN** it keeps the `disabled` attribute, nothing in it is editable, and Tab skips it; after `setDisabled(false)` a tag can be typed

### Requirement: Nothing of a locked select field is editable
In select mode, while the field is locked or `userInput` is off, the text of the value SHALL NOT be editable, also after `addTags()` or `removeAllTags()` changed the value, and Tab and Shift+Tab SHALL NOT reach it (#1443). Once unlocked with `userInput` on, the text SHALL be editable again.

#### Scenario: Locked after the creation
- **WHEN** a select field with the value `a` gets `setReadonly(true)`, and Shift+Tab is pressed on the button after it and `xyz` typed
- **THEN** the focus is not in the field, and the value is still `a`

### Requirement: A disabled field is not reached by Tab
A field with the `disabled` attribute SHALL be skipped by Tab and Shift+Tab: an empty one in normal, select and mix mode, and a mix-mode one with any content.

#### Scenario: Tab past an empty disabled field
- **WHEN** Tab is pressed on a button before an empty field with the `disabled` attribute
- **THEN** the button after the field has the focus

### Requirement: The required setting works
The setting `required: true` SHALL give Tagify's element the `required` attribute, as the attribute of the original field does, and SHALL NOT add the attribute to the original field (decision 43).

#### Scenario: An emptied select field
- **WHEN** a select field created with `required: true` and without the attribute is emptied
- **THEN** Tagify's element has the class `tagify--invalid` and the title `empty`, and the original field has no `required` attribute

### Requirement: `tagify.userInput` does not unlock a locked field
`tagify.userInput = …` on a read-only or disabled field SHALL leave it locked, and SHALL apply once the last lock is lifted.

#### Scenario: switched on while locked
- **WHEN** a field with `userInput: false` is locked with `setReadonly(true)`, and `tagify.userInput = true` is set
- **THEN** nothing in it is editable, and the user can type after `setReadonly(false)`

#### Scenario: switched off while locked
- **WHEN** a field is locked with `setReadonly(true)`, and `tagify.userInput = false` is set
- **THEN** the user cannot type after `setReadonly(false)` either

### Requirement: Locking a field ends an edit in a shadow root
Inside a shadow root, `setReadonly(true)` and `setDisabled(true)` SHALL end an open edit and save its text, as they do in the page (#1625).

#### Scenario: An open edit
- **WHEN** a field inside a shadow root holds `a` and `b`, the text of `b` is replaced with `c`, and `setReadonly(true)` is called
- **THEN** the edit ends, and the tags are `a` and `c` in the field, in `tagify.value` and in the original field

### Requirement: The keys of focusable tags change nothing in a locked field
With `a11y.focusableTags`, no key on a focused tag SHALL edit or remove it while the field is read-only or disabled.

#### Scenario: Keys in a locked field
- **WHEN** a field that holds `a` and `b` is locked with `setReadonly(true)` or `setDisabled(true)`, and Enter, Delete or Backspace is pressed on the focused tag `a`
- **THEN** the tags stay `a` and `b`, the focus stays where it was, and neither `edit:start` nor `remove` fires

### Requirement: Unlocking a field that is not locked keeps the focus
`setReadonly(false)` and `setDisabled(false)` SHALL NOT take the focus from a field that is not locked.

#### Scenario: Typing in a field that was not locked
- **WHEN** `b` is typed in a field that holds `a`, and `setReadonly(false)` is called
- **THEN** the input keeps the focus and the text `b`, and no tag is added

### Requirement: The suggestions list of a locked field stays closed
`setReadonly(true)` and `setDisabled(true)` SHALL close an open suggestions list, whatever element of the field has the focus, and no key SHALL open it while the field is locked (#1645). A field that was locked SHALL NOT count as focused after it is unlocked, until it gets the focus again. A list with `dropdown.position: 'manual'` is the app's to close.

#### Scenario: ArrowDown on a tag of a locked field
- **WHEN** a field with `a11y.focusableTags`, the tags `a` and `b` and a whitelist is locked with `setDisabled(true)`, and ArrowDown twice and Enter are pressed on the focused tag `a`
- **THEN** no list opens, and the tags are `a` and `b`

#### Scenario: Locked while the list is open
- **WHEN** the list of such a field is open, Shift+Tab moves the focus to the × of `b`, the field is locked with `setReadonly(true)` or `setDisabled(true)`, and Enter is pressed
- **THEN** the list is closed, and the tags are `a` and `b`

#### Scenario: Unlocked again
- **WHEN** that field is unlocked, and ArrowDown is pressed while nothing in it has the focus
- **THEN** no list opens

### Requirement: A tag with `readonly: false` is not read-only
A tag whose data has a false `readonly` SHALL look and act as a tag without the property, whether `addTags()`, `replaceTag()` or the value of the field made it (#950, #1735). `replaceTag()` and mix mode SHALL keep the property in the saved data.

#### Scenario: A read-only tag that is unlocked
- **WHEN** a field holds `{ value: 'a', readonly: true }`, and `replaceTag()` gives that tag `{ value: 'a', readonly: false }`
- **THEN** the tag has a ×, a double-click edits it, and so does Backspace in the input with `backspace: 'edit'`

#### Scenario: The value of a mix-mode field
- **WHEN** a mix-mode field is created with the value `[[{"value":"a","readonly":false}]]`, the tag is double-clicked, and `b` and Enter are typed
- **THEN** the field holds `[[{"value":"ab","readonly":false}]]`

### Requirement: A lock set by a `blur` listener keeps the settings
When `setReadonly(true)` or `setDisabled(true)` takes the focus out of the field, and a `blur` listener calls the same method, unlocking the field SHALL give back what it had before both calls (#1661).

#### Scenario: Locked by the app and by its blur listener
- **WHEN** the input of a field that holds `a` has the focus, a `blur` listener calls `setReadonly(true)`, the app calls `setReadonly(true)` and then `setReadonly(false)`, and `b` and Enter are pressed in the field
- **THEN** the field holds `a` and `b`
