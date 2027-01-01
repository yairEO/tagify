# select-mode Specification

## Purpose

Defines select mode (`mode: 'select'`) as a `<select>` that the user can also type into: where the focus goes, what Tab, Backspace and a click do, and which events a choice fires. A select field holds at most one value; while it holds one, its input is hidden and the value's text stands in for it.

## Requirements

### Requirement: The focus stays in the field after a choice or a removal
In select mode, after a value is chosen from the list (with a click or Enter) or removed with its × button or with Backspace, the focus SHALL be inside the field (decisions 33 and 53, #1322), unless the user moved it elsewhere before Tagify's timers ran: then it SHALL stay where the user put it. When a `beforeRemoveTag` hook answers late, that holds for a form field, an editor or another Tagify field (#1763), but not for a button or a link: the focus then goes to the input, since a button may belong to the dialog that answers the hook.

#### Scenario: A value chosen with a click or Enter
- **WHEN** the input of an empty select field is clicked and a suggestion is chosen with a click, or with Enter
- **THEN** the value is selected and the active element is inside the field

#### Scenario: A value chosen with a click, with `userInput: false`
- **WHEN** with `userInput: false`, the input of an empty select field is clicked and a suggestion is chosen with a click
- **THEN** the value is selected and the active element is inside the field

#### Scenario: The × button removes the value
- **WHEN** the × button of the value is clicked
- **THEN** the value is removed and the active element is inside the field

#### Scenario: Backspace after Tab into the field
- **WHEN** Tab moves the focus into a select field that holds `apple`, the list opens, Backspace is pressed and `ban` is typed
- **THEN** the value is removed, the input holds `ban`, and the list shows `banana`

#### Scenario: Tab right after a choice
- **WHEN** a suggestion is chosen with a click and Tab is pressed at once
- **THEN** the next field has the focus, and still has it 500 ms later; `add` fired once and the value is `a`

#### Scenario: A slow hook, and the user in another field
- **WHEN** the value is removed with its × or with Backspace, a `beforeRemoveTag` hook has not answered yet, the user clicks another field, types `one`, the hook agrees, and the user types `two`
- **THEN** the value is removed, and the other field has the focus and holds `onetwo`

#### Scenario: A dialog that answers the hook
- **WHEN** the × is clicked, and the `beforeRemoveTag` hook is answered by a button in a dialog, or by a text box in a dialog that is then hidden
- **THEN** the value is removed and the input of the field has the focus

#### Scenario: Two select fields cleared one after the other
- **WHEN** the × of one select field and then the × of another are clicked, and their hooks answer in that order
- **THEN** the input of the second field has the focus

### Requirement: Tab leaves a select field
In select mode, Tab SHALL move the focus to the next field, as from a `<select>` (decision 33): after typed text, and from the text of the value while the user edits it. The list SHALL close. From the text of a value that is not being edited, an element after it in the tag that can have the focus (a field of a custom template) comes first.

#### Scenario: Tab after text that matches no option
- **WHEN** `xyz`, which matches no option, is typed and Tab is pressed
- **THEN** `xyz` is selected, `add` fires once, and the next field has the focus (#725)

#### Scenario: Tab with `enforceWhitelist` after text that matches nothing
- **WHEN** with `enforceWhitelist`, `zz` is typed and Tab is pressed
- **THEN** nothing is selected, the input is empty, and the next field has the focus (#903)

#### Scenario: Tab from the text of the value
- **WHEN** with `enforceWhitelist`, the text of the value is clicked (the list opens) and Tab is pressed
- **THEN** the next field has the focus, the value is kept, and the list is closed

### Requirement: Tab moves the focus once, whatever the timing
Tab and Shift+Tab SHALL move the focus from one field to the next one, also between select fields and also when they are pressed in quick succession: a select field that does not have the focus SHALL NOT act on Tab.

#### Scenario: Through three select fields, 50 ms apart
- **WHEN** Tab, Tab, Tab, Shift+Tab and Shift+Tab are pressed 50 ms apart through three select fields that each hold a value
- **THEN** the focus is in fields 0, 1, 2, 1 and 0, in that order

### Requirement: A click in the field opens the list
In select mode, a click on the input of an empty field, or on the text of the value, while the list is closed, SHALL open the list, also when the field already had the focus (#775), and SHALL throw nothing (#1437).

#### Scenario: An empty field with an empty whitelist
- **WHEN** the input of an empty select field whose whitelist is empty is clicked once (the click both focuses the field and lands within 500 ms of that focus), and `a` is typed
- **THEN** no error reaches the page, and the input has the focus

#### Scenario: A second click after Escape
- **WHEN** the input of an empty select field is clicked, Escape closes the list, and the input is clicked again within 500 ms of its focus
- **THEN** no error reaches the page, and the list shows its two options

#### Scenario: A click on the value right after a choice (#775)
- **WHEN** `apple` is chosen from the list of `apple`, `apricot` and `banana`, and, once the list has closed, the text of the value is clicked
- **THEN** the list shows all three options

#### Scenario: A click on the value with `userInput: false`
- **WHEN** with `userInput: false`, the text of the value is clicked
- **THEN** the list shows every option

### Requirement: Without user input the keyboard does not remove the value
In select mode with `userInput: false`, Backspace SHALL NOT remove the value, whether the value or the open list handles the key (decision 40). Only a choice from the list, or the × button, changes it.

#### Scenario: Backspace after a click on the value
- **WHEN** with `userInput: false`, the text of the value is clicked, the list listens, and Backspace is pressed
- **THEN** the value is kept and no `remove` fires

### Requirement: An enforced value is chosen, never typed
In select mode with `enforceWhitelist`, nothing SHALL change the text of the value, whether it is reached with a click or with Tab: a key is held back, text that arrives without a key (an Android keyboard, a cut, a drop) does not stay, and a paste inserts nothing. Backspace and Delete there SHALL remove the whole value once, with the list open or closed, also a value with `editable: false`, but not one with `readonly: true` (#880, #1724).

#### Scenario: A key typed into the value, and the field left
- **WHEN** with `enforceWhitelist`, the text of the value `Apple` is clicked, `x` is typed at its end, and the field is left with a click outside
- **THEN** the value `Apple` is kept

#### Scenario: A key typed into the value, then Backspace
- **WHEN** with `enforceWhitelist`, `Apple` is chosen from the list, the text of the value is clicked, `x` is typed at its end, and Backspace is pressed
- **THEN** the text read `Apple` after `x`; after Backspace the value is removed, `remove` fires once, and the original field is empty

#### Scenario: Text inserted without a key press
- **WHEN** with `enforceWhitelist`, the text of the value `Apple` is clicked, `x` arrives at its end as an `input` with no `keydown` (as from an Android keyboard), and the field is left with a click outside
- **THEN** the text reads `Apple` at once, and the value `Apple` is kept

#### Scenario: A paste into the value
- **WHEN** with `enforceWhitelist`, the text of the value `Apple` is clicked and `x` is pasted at its end
- **THEN** the text reads `Apple` and the value `Apple` is kept

#### Scenario: A key typed after Tab
- **WHEN** with `enforceWhitelist`, Tab moves the focus to the text of the value `Ann`, Escape closes the list, `x` is typed, and the field is left
- **THEN** the text reads `Ann` all the time, and no `invalid`, `add` or `change` fires

#### Scenario: Backspace or Delete after Tab
- **WHEN** with `enforceWhitelist`, Tab moves the focus to the text of the value, and Backspace or Delete is pressed, with the list open or closed
- **THEN** the value is removed, `remove` fires once, and the focus stays in the field

### Requirement: A selection is not an edit
In select mode, choosing an option from the list SHALL fire `dropdown:select` and one `change`, and no `edit:*` event, whether or not the field held a value and whether or not its text was clicked first (decision 18). A click on the value SHALL NOT fire `edit:start`.

#### Scenario: Another option chosen
- **WHEN** a field with the value `apple` is clicked and `banana` is chosen
- **THEN** the value is `banana` and no `edit:*` event fires; `change` fires once, with `banana` (#1142)

#### Scenario: Another option chosen after a click on the value
- **WHEN** the text of the value `a` is clicked and `b` is chosen
- **THEN** the value is `b`, `dropdown:select`, `add` and `change` each fire once, and no `edit:*` event fires

### Requirement: A value refused without a tag leaves the selected one in place
In select mode, when a refused value creates no tag element (`createInvalidTags: false` or `skipInvalid: true`), the selected value SHALL stay, with the text it had, and no `add`, `remove` or `change` SHALL fire. With `createInvalidTags: false` and no value selected, the text the user typed or pasted SHALL stay in the input, as in normal mode. While a value is selected the input is hidden, and SHALL stay empty: the field shows the value it holds, also with `editTags.keepInvalid`.

#### Scenario: A refused value in an empty field (#1589)
- **WHEN** with `createInvalidTags: false` and `enforceWhitelist`, `zz`, which matches no option, is typed in an empty field and confirmed with Enter or a delimiter, or the field is left, or `zz` is pasted
- **THEN** Tagify's input holds `zz`, nothing is selected, the field is marked as invalid, and `invalid` fires once

#### Scenario: A refused suggestion while a value is selected (#1589)
- **WHEN** with `createInvalidTags: false`, `apple` is selected, `ban` is typed over its text to filter the list, and the blacklisted `banana` is clicked
- **THEN** `apple` stays selected and shown, `invalid` fires once with `banana`, and no `change` fires

#### Scenario: Text typed over the value and refused (#1589)
- **WHEN** with `createInvalidTags: false`, `zz` is typed at the end of the selected `apple`, `applezz` is blacklisted, and the field is left
- **THEN** `apple` is selected and shown, not marked as invalid, and no `change` fires

### Requirement: An empty option clears a select field
In select mode, choosing an option whose value is empty SHALL clear the field.

#### Scenario: An option "None"
- **WHEN** `a` is selected and the option `{ value: '', label: 'None' }` is clicked
- **THEN** nothing is selected, and `change` fires once with an empty value

### Requirement: Text typed over the selected value and refused leaves the value in place
In select mode, when the user types over the text of the selected value, which is itself allowed, and the text is refused as the focus leaves the field, the selected value SHALL stay, with the text it had, and `invalid` SHALL fire once. This holds whatever `createInvalidTags`, `keepInvalidTags` and `editTags.keepInvalid` say, with or without `tagTextProp`. No `change` and no `edit:*` event SHALL fire, and the focus SHALL stay where the user put it.

#### Scenario: A blacklisted text typed after a click on the value (#1624)
- **WHEN** with `tagTextProp: 'name'` and the blacklist `['Annz']`, `{ value: '1', name: 'Ann' }` is selected, its text is clicked, `z` is typed at its end, and the field is left
- **THEN** `Ann` is selected and shown, not marked as invalid, and `invalid` fires once

#### Scenario: The value was refused itself
- **WHEN** `Ann`, which the `pattern` refuses, is shown as the value, and `z` is typed at its end and the field is left
- **THEN** `invalid` fires and the edit stays open with `Annz`

#### Scenario: A blacklisted text typed right after a choice
- **WHEN** `Ann` is chosen from the list, `z` is typed at the end of its text, and the field is left
- **THEN** `Ann` is selected and shown, not marked as invalid, and `invalid` fires once

### Requirement: A refused suggestion leaves the selected value in place
In select mode, when the user picks a suggestion that is refused while an allowed value is selected, the selected value SHALL stay and `invalid` SHALL fire once, whatever `createInvalidTags` says. No `add`, `remove` or `change` SHALL fire.

#### Scenario: A blacklisted suggestion picked with a click or Enter
- **WHEN** `apple` is selected and the blacklisted `banana` is picked from the list with a click, or with Enter
- **THEN** `apple` stays selected and shown, `invalid` fires once with `banana`, and another suggestion can then be picked

### Requirement: Leaving the text of the value ends the focus state
In select mode, when the focus moves from the text of the value to an element outside the field and its list, the field SHALL lose the class `tagify--focus` and close its list, whether the text was changed, emptied, refused or left as it was. After Enter, which moves the focus to no other element, Tab SHALL go on to the next field.

#### Scenario: Tab from the text of the value (#1649)
- **WHEN** the text of the value `Ann` is clicked, with or without typing in it, Tab moves the focus to the next field, and ArrowDown, ArrowDown and Enter are pressed there
- **THEN** the class `tagify--focus` is gone, no list opens and the value does not change

#### Scenario: Tab after Enter
- **WHEN** a text is typed at the end of the value, saved or refused with Enter, and Tab is pressed
- **THEN** the next field has the focus

### Requirement: Escape drops the text typed over the selected value
In select mode, Escape in the text of the value being edited SHALL bring back the text the value had before the edit. Nothing is added, and no `change` SHALL fire.

#### Scenario: Escape after a typed character (#1639)
- **WHEN** the text of the value `Ann` is clicked, `z` is typed at its end, and Escape is pressed
- **THEN** the value, its text and the original field hold `Ann`, and no error is thrown

### Requirement: Tab is not caught inside the tag of the value
In select mode, Tab and Shift+Tab SHALL not return the focus to the element of the tag it was on, a field of a custom template or, with `a11y.focusableTags`, the × (#1674). Tab on the tag itself, which stands for the value, SHALL go on from the text, when the text can have the focus.

#### Scenario: A field inside the tag
- **WHEN** a select field that holds `a`, with an `<input>` in its tag, stands between two fields, the first of them is focused, and Tab is pressed three times, then Shift+Tab three times
- **THEN** the focus goes to the text of the value, the `<input>` and the next field, and back the same way

#### Scenario: With `a11y.focusableTags`
- **WHEN** a select field that holds `a`, with `a11y.focusableTags`, stands between two fields, the first of them is focused, and Tab is pressed twice, then Shift+Tab four times
- **THEN** the focus goes to the tag and the next field, then to the text of the value, the ×, the tag and the first field

### Requirement: Moving through the value changes nothing
In select mode, when the focus leaves the value and nothing was typed in its text, the value SHALL keep all its data, and no `add` or `change` SHALL fire, whatever the tag shows next to that text (#1696). This holds when the text is what `tagTextProp` or, without one, `value` holds. When text was typed, only the text of the value SHALL be saved, without other text in the tag.

#### Scenario: A button in the tag
- **WHEN** a custom template shows a button "edit" after the text of the value `Ann`, and Tab is pressed until the next field has the focus
- **THEN** the focus went to the text, the button and the next field, and the value is `Ann`

#### Scenario: A value without the `tagTextProp` property
- **WHEN** with `tagTextProp: 'name'`, `{ value: 'Ann', id: 7 }` is selected, and Tab is pressed until the next field has the focus
- **THEN** the original field still holds `{ value: 'Ann', id: 7 }`

#### Scenario: A value with a space at its end
- **WHEN** `replaceTag()` sets `{ value: 'Bob ', id: 8 }`, and Tab moves from its text to the next field
- **THEN** no `add` fires, and the original field still holds `{ value: 'Bob ', id: 8 }`

#### Scenario: Text typed next to a label
- **WHEN** a custom template shows the label "new" after the text of the value `Ann`, `Eve` is typed over the text, and the field is left with Tab
- **THEN** the value is `Eve`

#### Scenario: Text typed in a template without the class of the text
- **WHEN** a custom template shows the value `Ann` in an editable element without the class `tagText`, next to the label "new", `Eve` is typed over it, and the field is left with Tab
- **THEN** the value is `Eve`

### Requirement: Deleted text does not come back
In select mode, when the edit of the value ends with the text the value had, or with Escape, the value SHALL show its saved text, also when other text was typed before the click that started the edit (#1707). No `add` or `change` SHALL fire, and a later click SHALL save nothing.

#### Scenario: Text typed before the click, and deleted
- **WHEN** Tab moves the focus to the text of the value `Ann`, `x` is typed at its end, the text is clicked, Backspace deletes the `x`, and the field is left
- **THEN** the value shows `Ann`, and after another click on it and leaving again, the original field still holds `Ann`

#### Scenario: Text typed before the click, and Escape
- **WHEN** Tab moves the focus to the text of the value `Ann`, `x` is typed at its end, the text is clicked, and Escape is pressed
- **THEN** the value shows `Ann`, and after another click on it and leaving, the original field still holds `Ann`

#### Scenario: An icon next to the text, and nothing typed
- **WHEN** an app added `<i>star</i>` after the text of the value `Ann`, and the text is clicked and the field is left
- **THEN** the icon is still there

### Requirement: A value that is not editable cannot be typed over
In select mode, the text of a selected value whose data has `editable: false` or `readonly: true` SHALL NOT change by typing, whether it is reached with a click or with Tab, also after a read-only field is unlocked (#1711, #1722). It SHALL still take the focus, and the list SHALL replace the value.

#### Scenario: Keys pressed in the text
- **WHEN** `{ value: 'Ann', editable: false }` is selected, its text is reached with a click or with Tab, Escape closes the list, Backspace, `x` and Enter are pressed, and the field is left
- **THEN** the text reads `Ann`, the original field still holds `{ value: 'Ann', editable: false }`, and no `add`, `change` or `remove` fires

#### Scenario: Keys that scroll the page
- **WHEN** the text of `{ value: 'Ann', editable: false }` has the focus, the list is closed, and Space, Backspace, Home, End, ArrowUp and ArrowDown are pressed
- **THEN** the browser's own action of each is prevented, and ArrowDown opens the list

#### Scenario: Another item chosen with the keyboard
- **WHEN** `{ value: 'Ann', editable: false }` is selected, Tab reaches its text, and `Bob` is chosen from the list with an arrow key and Enter
- **THEN** the value is `Bob`

#### Scenario: The value is read-only
- **WHEN** `{ value: 'Ann', readonly: true }` is selected, and the keys of the scenarios above are pressed
- **THEN** each has the same result as with `editable: false`

### Requirement: The text of the value is plain text
In select mode, no formatted text SHALL get into the text of the value: text inserted as bold SHALL be plain, and once deleted SHALL NOT come back (#1717).

#### Scenario: Bold text inserted before the click, and deleted
- **WHEN** Tab moves the focus to the text of the value `Ann`, a bold `x` is inserted at its end, the text is clicked, Backspace deletes the `x`, and the field is left
- **THEN** the value shows `Ann`, and after another click on it and leaving again, the original field still holds `Ann`

### Requirement: A field inside the tag keeps the focus
When the user goes from the text of a tag being edited, which was allowed before the edit, to a form field or a button inside the same tag (a custom template), the edit SHALL end as when the focus leaves the tag, and the element the user went to SHALL stay: a field keeps the focus and its text, and a button gets the click (#1697). The same SHALL hold for a field or a button in the open shadow root of a tag that is itself a web component; what a web component changed on its own tag SHALL stay, unless the template gives something else there for the new text (#1771).

#### Scenario: Tab, or a click, after a click on the value
- **WHEN** a select field's tag holds an `<input>`, the text of the value `Ann` is clicked, with or without `x` typed at its end, and the user goes to that `<input>` with Tab or a click and types `hi`
- **THEN** the `<input>` has the focus and holds `hi`, also once the focus has left the field, and the value is `Ann` or `Annx` with its other data

#### Scenario: A refused text
- **WHEN** the same is done with `Annx` in the blacklist
- **THEN** the value is `Ann`, and the `<input>` has the focus and holds `hi`

#### Scenario: A button in the tag
- **WHEN** a tag is being edited and a button inside it is clicked, in select or normal mode
- **THEN** the button gets that first click

#### Scenario: A refused tag, corrected
- **WHEN** a refused tag that is about to be taken away is edited to an allowed text, and the user clicks the `<input>` inside it
- **THEN** the corrected tag stays

#### Scenario: A tag that is itself a web component
- **WHEN** the template makes the tag `a` a web component whose open shadow root holds an `<input>` with `777` typed in it, `x` is typed at the end of the text of the tag, that field is clicked, and `8` is typed at its end, in normal, mix or select mode
- **THEN** the tag is `ax`, and the field has the focus and holds `7778`

#### Scenario: A web component that writes to its own attributes
- **WHEN** the same component keeps the text of its field in an attribute `quantity` of the tag, `x` is typed at the end of the text of the tag, and the field is clicked
- **THEN** the field holds `777`, and the `title` of the tag is `ax`

#### Scenario: A refused text, corrected later
- **WHEN** in that component `x` is typed in the tag and refused, the field is clicked and `8` typed in it, and then the text of the tag is corrected and the field clicked again
- **THEN** the edit has ended, and the field still holds the `8`

### Requirement: A click in a field inside a tag starts no edit
A click or double-click on a form field or an editable element inside a tag (a custom template), also in the open shadow root of a web component that is inside the tag or is the tag (#1758), SHALL start no edit of that tag, in any mode, also with `editTags: 1`. In select mode, the list SHALL not take the caret out of such a field when it opens (#1697).

#### Scenario: A click on a field
- **WHEN** no tag is being edited, an `<input>`, a list box or a `contenteditable` element inside the tag of a select-mode value is clicked
- **THEN** that field has the focus, and no edit starts

#### Scenario: The list opens again
- **WHEN** Escape closes the list, Tab moves the focus from the text of the value to the `<input>` in its tag, the list opens, and `hi` is typed
- **THEN** the `<input>` holds `hi`

#### Scenario: A field in a web component
- **WHEN** in select mode the value contains a web component whose open shadow root holds an `<input>` with the value `12`, that field is clicked, and End and Backspace are pressed
- **THEN** the field holds `1`, and the value is not being edited

### Requirement: A refused removal leaves the value as it was
In select mode, when Backspace in the open list asks to remove the value and the `beforeRemoveTag` hook refuses, at once or late, the text of the value SHALL stay as it was (#1865). When the user typed in the text since it was reached with Tab, Backspace SHALL delete there as in any text, except a space typed at the start or end, which is not saved.

#### Scenario: Backspace after Tab, and a hook that refuses
- **WHEN** Tab moves the focus into a select field that holds `apple`, the list opens, Backspace is pressed, the hook refuses, and the field is left
- **THEN** the value is `apple`, and neither `remove` nor `change` fires

#### Scenario: A letter typed before Backspace
- **WHEN** after Tab `x` is typed at the end of `apple`, Backspace is pressed, the hook refuses, and the field is left
- **THEN** the value is `apple`, and neither `remove` nor `change` fires
