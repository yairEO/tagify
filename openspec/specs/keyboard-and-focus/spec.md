# keyboard-and-focus Specification

## Purpose

Defines, for the cases fixed by the changes `fix-keyboard-and-focus-defects` and `fix-shadow-root-key-target`, what the keys and the clicks do to the tags, the input and the focus of a field in normal mode. The decisions behind them are in `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.

## Requirements

### Requirement: A rejected key in the open list is cancelled quietly
When the `beforeKeyDown` hook rejects a key while the suggestions list is open, the list SHALL do nothing for that key, and no unhandled promise rejection SHALL reach the page.

#### Scenario: ArrowDown or Enter rejected
- **WHEN** a field with `whitelist: ['apple', 'banana']` and `dropdown: { enabled: 0 }` has a `beforeKeyDown` hook that rejects ArrowDown (or Enter), the input is clicked and that key is pressed
- **THEN** `apple` is still highlighted, no tag is added, no `add` fires, and the page reports no error

### Requirement: ArrowLeft moves only an empty input between the tags
With `allowCaretBetweenTags` (the default), ArrowLeft SHALL move Tagify's input in front of the tag before it only while the input holds no text. While it holds text, ArrowLeft SHALL move the caret inside that text, and the input SHALL stay where it is.

#### Scenario: Text typed after the tags
- **WHEN** the field holds `a` and `b`, `abcd` is typed, ArrowLeft is pressed twice and `X` is typed
- **THEN** the input holds `abXcd`, the tags are still `a` and `b`, and the input is still after `b`

#### Scenario: An empty input
- **WHEN** the field holds `a` and `b`, the input is clicked and ArrowLeft is pressed
- **THEN** the input stands between `a` and `b` and keeps the focus

### Requirement: A tag added between two tags is saved at its place
When tags are added while Tagify's input stands between two tags, the new tags SHALL be at that place in the field, in `tagify.value` and in the original field, and the `index` of each `add` event SHALL be that place.

#### Scenario: A tag typed between two tags
- **WHEN** the field holds `a` and `c`, the input is clicked, ArrowLeft is pressed, `b` is typed and Enter is pressed
- **THEN** the tags are `a`, `b`, `c` in the field, in `tagify.value` and in the original field

### Requirement: With focusable tags, the keyboard reaches every tag and × button
With `a11y.focusableTags`, a × button that gets the focus SHALL keep it: Tab and Shift+Tab SHALL stop on each tag and on its × button, and Enter on a focused × SHALL remove its tag. A click on a × SHALL still remove the tag and, with `focusInputOnRemove` (the default), put the focus in the input.

#### Scenario: Tab through the field
- **WHEN** a field holding `a` and `b`, with `a11y.focusableTags`, stands between a button `before` and a button `next`, `before` is focused and Tab is pressed six times
- **THEN** the focus goes to the tag `a`, its ×, the tag `b`, its ×, Tagify's input, and `next`

#### Scenario: Shift+Tab out of the field
- **WHEN** in the same page Tagify's input is focused and Shift+Tab is pressed five times
- **THEN** the focus goes to the × of `b`, the tag `b`, the × of `a`, the tag `a`, and `before`

#### Scenario: Enter on a focused ×
- **WHEN** a field holding `a` and `b`, with `a11y.focusableTags`, has the × of `a` focused and Enter is pressed
- **THEN** the tag `a` is removed and `remove` fires once

#### Scenario: A click on a × (#1444)
- **WHEN** the × of a tag is clicked
- **THEN** the tag is removed and the input has the focus; with `focusInputOnRemove: false` the input does not get the focus

### Requirement: A click anywhere in the field focuses the input
In normal mode, a click on the padding or the edge of the field SHALL put the focus in Tagify's input, whether the field had the focus or not (decision 34, #1166).

#### Scenario: A field without the focus
- **WHEN** a field with `padding: 30px` that holds `a` and does not have the focus is clicked on its padding, and `abc` is typed
- **THEN** Tagify's input has the focus and holds `abc`

#### Scenario: A field with the focus
- **WHEN** Tagify's input is clicked, then the padding of the field, and `abc` is typed
- **THEN** Tagify's input still has the focus and holds `abc`

### Requirement: Backspace removes a tag only from an empty input
Backspace SHALL remove the tag before the input only when the input was empty when the key was pressed, in every engine. A Backspace that deletes the last typed character SHALL remove no tag.

#### Scenario: Typed spaces (#910)
- **WHEN** the field holds `a` and `b`, Space is pressed twice and then Backspace three times
- **THEN** after the second Backspace the input is empty and both tags remain with no `remove`; the third Backspace removes `b` and fires `remove` once

### Requirement: Keys that end an edit or leave the field work in a shadow root
Inside a shadow root, Enter and Tab SHALL end the edit of a tag, and Escape SHALL leave the field, as they do in the page, in every engine and also when the `beforeKeyDown` hook answers later (#1620).

#### Scenario: Enter or Tab ends an edit
- **WHEN** a field that holds `a` and `b` is inside a shadow root, the text of `b` is replaced with `c` and Enter (or Tab) is pressed
- **THEN** the edit ends, the tags are `a` and `c` in the field, in `tagify.value` and in the original field, and `edit:updated` fires once

#### Scenario: Escape with a late hook
- **WHEN** a field inside a shadow root has a `beforeKeyDown` hook that resolves after 50 ms, `a` is typed and Escape is pressed
- **THEN** the input loses the focus and `a` is added as a tag

### Requirement: The keys of focusable tags work in a shadow root
With `a11y.focusableTags`, the keys on a focused tag and on a focused × SHALL do inside a shadow root what they do in the page, in every engine (#1625).

#### Scenario: Removing with the keyboard
- **WHEN** a field that holds `a`, `b` and `c` is inside a shadow root, and Backspace is pressed on the focused tag `b`, or Backspace, Enter or Space on its focused ×
- **THEN** the tags are `a` and `c`, and the tag `c` has the focus

#### Scenario: Enter on a focused tag
- **WHEN** in the same field the tag `a` is focused and Enter is pressed
- **THEN** the tag `a` is edited, and `edit:start` fires once

### Requirement: A key on a focused tag removes that tag only
With the suggestions list open, Backspace on a focused tag or on its × SHALL remove that tag and no other.

#### Scenario: A focused tag in a shadow root
- **WHEN** a field inside a shadow root holds `a`, `b` and `c`, its list is open, the tag `a` is focused and Backspace is pressed
- **THEN** the tags are `b` and `c`, and `remove` fires once

#### Scenario: The × of the last tag, without a hide transition
- **WHEN** a field with `--tag-hide-transition: 0s` holds `a`, `b` and `c`, its list is open, Shift+Tab moves the focus from the input to the × of `c`, and Backspace is pressed
- **THEN** the tags are `a` and `b`, `remove` fires once, and the input has the focus

### Requirement: Enter edits a focused tag only when it can be edited
With `a11y.focusableTags`, Enter on a focused tag SHALL NOT edit it with `editTags: false`, with `userInput: false`, or when the tag is read-only, as a double-click does not.

#### Scenario: Tags that cannot be edited
- **WHEN** the tag `a` is focused and Enter is pressed, in a field with `editTags: false`, in one with `userInput: false`, and in one where `a` has `readonly: true`
- **THEN** no `edit:start` fires and the tag keeps the focus

#### Scenario: A select-mode value that cannot be edited
- **WHEN** a select-mode field with `userInput: false` holds `a`, its value is focused and Enter is pressed
- **THEN** the list opens, the value is not edited and keeps the focus

### Requirement: Backspace inside a tag removes no other tag
In normal and select mode, Backspace in a field of its own inside a tag (a custom template) SHALL act only in that field, with the suggestions list open or closed, and also when the focus moves before the `beforeKeyDown` hook answers (#1633). Backspace in the text of a tag that is edited SHALL remove no other tag, also when the edit ends before the hook answers.

#### Scenario: The list is open
- **WHEN** a field holds `a`, `b` and `c`, the tag `a` contains an `<input>`, that input is clicked so that the list opens, `12` is typed in it and Backspace is pressed
- **THEN** the input in the tag holds `1`, the tags are `a`, `b` and `c`, and no `remove` fires

#### Scenario: A late hook
- **WHEN** in the same field Backspace is pressed in the input of the tag, and the focus moves to Tagify's input before the `beforeKeyDown` hook resolves
- **THEN** the tags are `a`, `b` and `c`, and no `remove` fires

#### Scenario: A late hook during an edit
- **WHEN** a field holds `aa`, `b` and `c`, `aa` is edited with the list open, Backspace is pressed, and the focus moves to Tagify's input before the `beforeKeyDown` hook resolves
- **THEN** the tags are `a`, `b` and `c`, and no `remove` fires

#### Scenario: Two presses before a late hook answers
- **WHEN** with `backspace: 'edit'` and `dropdown.enabled: 0` the list is open, and Backspace is pressed twice in the empty input, and the `beforeKeyDown` hook of the second press resolves after the first one started the edit
- **THEN** the last tag is edited, and `edit:start` fires once

### Requirement: The input takes over from a refused edit
Once Tagify's input has the focus, a refused edit that is still open SHALL change nothing about the keys and clicks outside its tag, and text SHALL be typed outside that tag (#1670).

#### Scenario: Backspace after the tag in mix mode
- **WHEN** an edit of the first of two tags was refused and is still open, and Backspace is pressed directly after that tag
- **THEN** that tag alone is removed, and `remove` fires

#### Scenario: Backspace after the tag with `backspace: 'edit'`
- **WHEN** the same is done with `backspace: 'edit'`, and then Escape is pressed
- **THEN** Backspace goes on with the open edit, and Escape brings back the text from before it

#### Scenario: The input gets the focus without a click
- **WHEN** a mix-mode field holds only the tag `a`, its edit was refused with Enter, the input gets the focus, and ` @kenny` is typed and chosen
- **THEN** the tag `kenny` stands beside the tag `a`

### Requirement: Enter puts no line break in a tag
In mix mode, Enter in the text of an edited tag SHALL end the edit and put nothing in the tag (#1641).

#### Scenario: Corrected after two refusals
- **WHEN** the tag `Ann` is edited to `Annz`, then to `Annzz`, both refused, and then to `Annzzy`, each confirmed with Enter
- **THEN** the tag and the original field hold `Annzzy`, without spaces

### Requirement: Keys pressed in another field change nothing
While another form field, button or editable element has the focus, a key SHALL NOT open the list or change the value, in any mode. The same SHALL hold for a web component that is not around Tagify, when it has the focus itself or an element in its closed shadow root has it (#1774). The `<body>`, or a box such as a modal `<dialog>` around the field, which gets the focus when the focused element is gone, is no other field: ArrowDown there SHALL still open the list.

#### Scenario: A listener focuses the next field after an edit (#1649)
- **WHEN** a tag is edited and saved with Enter, a listener of `change` focuses the next field, and ArrowDown, ArrowDown and Enter are pressed there
- **THEN** no list opens and the tags do not change

#### Scenario: A value chosen in a modal dialog
- **WHEN** a value is chosen with a click in a select field inside a modal dialog, and ArrowDown is pressed
- **THEN** the list opens

#### Scenario: A field in a web component with a closed shadow root (#1774)
- **WHEN** the tag `a` of `a` and `b` is edited to `az` and saved with Enter, a listener of `change` focuses a field that holds `12` in the closed shadow root of a web component, and ArrowDown and Backspace are pressed there
- **THEN** the keys act on that field only, no list opens, and the tags are `az` and `b`

#### Scenario: A box in a web component around Tagify
- **WHEN** Tagify is inside a web component, a tag is edited and saved with Enter, a box in the closed shadow root of that component gets the focus, and ArrowDown is pressed
- **THEN** the list opens

### Requirement: Enter on a focused tag or its × adds no suggestion
With `a11y.focusableTags` in normal mode, Enter on a focused tag that can be edited SHALL only edit it, and Enter on a focused × SHALL only remove its tag, with the suggestions list open or closed (#1634). In select mode, Enter on the focused value SHALL only choose the highlighted suggestion of an open list, and start no edit; without a highlighted one, or with `dropdown.position: 'manual'`, it SHALL edit the value. Enter or Space on its × SHALL remove the value and focus the input.

#### Scenario: A focused tag
- **WHEN** a field with `whitelist: ['x', 'y']`, `dropdown: { enabled: 0 }` and `a11y: { focusableTags: true }` holds `a` and `b`, `b` has the focus, and ArrowDown and Enter are pressed
- **THEN** the tags are `a` and `b`, `edit:start` fires, and no `add` fires

#### Scenario: A focused ×
- **WHEN** in the same field the × of `b` has the focus, and ArrowDown and Enter are pressed
- **THEN** the only tag is `a`, `remove` fires, and no `add` fires

#### Scenario: Typed text in the input
- **WHEN** with `addTagOnBlur: false` the input holds `x`, the × of `b` has the focus, and Enter is pressed
- **THEN** the only tag is `a`, the input still holds `x`, and no `add` fires

#### Scenario: Select mode
- **WHEN** in select mode with `enforceWhitelist` ArrowDown and Enter are pressed on the focused value, and then Backspace
- **THEN** the highlighted suggestion becomes the value, and Backspace removes it

### Requirement: The keys of a field inside a tag are for that field
In a field of its own inside a tag (a custom template), Enter, Tab and ArrowRight SHALL choose and complete no suggestion, also when the focus moves before the `beforeKeyDown` hook answers (#1634). In mix mode Backspace, Delete and Enter there SHALL act only in that field, whatever the setting `backspace` (#1653). While the list is open, the keys that move its highlight (ArrowUp, ArrowDown, PageUp, PageDown, Home and End) SHALL act only on that field too (#1673). Tagify SHALL not prevent these keys. The same SHALL hold for a field or an editable element in the open shadow root of a web component inside a tag (#1686), or of a tag that is itself a web component: there Backspace and Delete SHALL not remove the tag in any mode, and Enter SHALL start no edit of it (#1758). Escape there SHALL close the list. On the × of a tag, or a button inside it, the keys that move the highlight SHALL still do so.

#### Scenario: Enter with the list open
- **WHEN** a field holds `a` and `b`, the tag `a` contains a `<textarea>`, that is clicked so that the list opens, and `12` and Enter are typed in it
- **THEN** it holds `12` and a line break, it keeps the focus, the tags are `a` and `b`, and no `add` fires

#### Scenario: A refused edit is open
- **WHEN** the edit of the tag `cc` into the duplicate `b` stays open, and Enter is pressed in a field inside the tag `a` with the list open
- **THEN** no suggestion is chosen, and the value still holds `cc`

#### Scenario: Backspace in mix mode
- **WHEN** a mix-mode field with `backspace: false` (or `'edit'`) holds the tags `a` and `b`, the tag `a` contains a field, and `12` and Backspace are typed in it
- **THEN** it holds `1` and keeps the focus, and no `edit:start` fires

#### Scenario: Navigation keys with the list open
- **WHEN** the tag `a` contains an `<input type="number">` that holds `12` and has the focus, the list is open, and ArrowUp is pressed
- **THEN** the field holds `13`, and the highlight of the list stays where it was

#### Scenario: Escape with the list open
- **WHEN** a field inside a tag has the focus, the list is open, and Escape is pressed
- **THEN** the list closes, and the field keeps the focus

#### Scenario: Navigation keys in a web component
- **WHEN** the tag `a` contains a web component whose open shadow root holds an `<input type="number">` with the value `12`, that field has the focus, the list is open, and ArrowUp is pressed
- **THEN** the field holds `13`, and the highlight of the list stays where it was

#### Scenario: Backspace in a tag that is itself a web component
- **WHEN** the template makes the tag `a` a web component whose open shadow root holds an `<input>` with the value `12`, that field is clicked, and End and Backspace are pressed
- **THEN** the field holds `1` and keeps the focus, the tag stays, and no `remove` fires

#### Scenario: Backspace on such a tag
- **WHEN** with `a11y.focusableTags` such a tag has the focus itself, and Backspace is pressed
- **THEN** the tag is removed

### Requirement: ArrowDown opens the closed list, also without user input
In normal and select mode with `userInput: false`, ArrowDown on Tagify's input SHALL open the closed suggestions list, and then SHALL NOT scroll the page (#1636). Where there is no list to show (a locked field, an empty whitelist) the page SHALL scroll as usual.

#### Scenario: After Escape
- **WHEN** with `userInput: false` and the whitelist `a`, `b`, `c`, Escape closes the list that opened on focus, and ArrowDown, ArrowDown and Enter are pressed
- **THEN** the list opens again, the page does not scroll, and the tag `b` is added

#### Scenario: A read-only field
- **WHEN** such a field is locked with `setReadonly(true)`, its input has the focus and ArrowDown is pressed
- **THEN** no list opens, and the page scrolls

### Requirement: ArrowDown on a focused tag or its × does not scroll the page
When ArrowDown opens the list while a tag or its × has the focus (with `a11y.focusableTags`, or in select mode after a choice with `userInput: false`), it SHALL NOT scroll the page (#1756).

#### Scenario: After a choice in select mode
- **WHEN** in select mode with `userInput: false`, Enter chooses `a`, and ArrowDown is pressed once the list is closed
- **THEN** the list opens again, and the page does not scroll

### Requirement: ArrowDown in a field inside a tag opens no list
In an `<input>`, `<textarea>`, `<select>` or editable element of its own inside a tag (a custom template), also in a web component with an open shadow root, ArrowDown SHALL NOT open the closed list (#1685). On the × of a tag, or a `<button>` inside it, it SHALL, and so on the text of a select-mode value, also when a custom template gives that text no class (then any editable element in the tag is taken for it).

#### Scenario: A number field
- **WHEN** the tag `a` contains an `<input type="number">` that holds `12` and has the focus, the list is closed, and ArrowDown is pressed
- **THEN** the field holds `11`, and the list stays closed

### Requirement: Leaving the field from a × ends its focus state
In every mode, when the focus goes from the × of a tag to an element outside the field and its list, the field SHALL close its list and lose the class `tagify--focus` (#1674).

#### Scenario: A × that stands last in the tag
- **WHEN** in select mode, with `a11y.focusableTags`, a custom template puts the × after the text, the list is open, and Tab moves the focus from the × to the next field, where ArrowDown and Enter are pressed
- **THEN** the list is closed and the value does not change

### Requirement: Backspace does not edit a read-only tag
With `backspace: 'edit'`, in normal and select mode, Backspace SHALL NOT start an edit of a tag whose data has `readonly: true`, whether the list is open or closed (#1722).

#### Scenario: Backspace, then typing
- **WHEN** a field with `backspace: 'edit'` holds `{ value: 'a', readonly: true }`, its input (in select mode the text of the value) is clicked, the list opens, and Backspace is pressed
- **THEN** no tag is being edited, and the tag stays `a`

### Requirement: Escape during the edit of a tag keeps the tag
Escape during the edit of a tag SHALL bring the tag back as it was before the edit, also when its `value` is the number 0, is missing (#1708) or is an empty text (#1745). Only a tag that `addEmptyTag()` made, also with a given `value` (#1742), and whose first edit is still open, SHALL be removed.

#### Scenario: A tag whose value is 0, in mix mode
- **WHEN** a mix-mode field holds `[[{"value":0}]] w`, the tag is double-clicked, `Q` is typed, Escape is pressed, and `x` is typed at the end of the field
- **THEN** the field shows the tag `0` and holds `[[{"value":0}]] wx`

#### Scenario: A tag with a name and no value, or an empty one, in mix mode
- **WHEN** the same is done with `tagTextProp: 'name'` and the tag `{"name":"Ann"}` or `{"value":"","name":"Ann"}`
- **THEN** the tag shows `Ann`, and the field holds it with the data it had

#### Scenario: The empty tag of `addEmptyTag()`
- **WHEN** `addEmptyTag()` is called and Escape is pressed
- **THEN** the tag is gone

#### Scenario: A given value
- **WHEN** `addEmptyTag({ value: 'x' })` is called and Escape is pressed
- **THEN** the tag is gone, and `x` is not in the field

### Requirement: Enter in the open list follows `addTagOn`
In normal and select mode, Enter in the open suggestions list with no suggestion highlighted SHALL add the text typed in the input only when `addTagOn` includes `'enter'`. Otherwise it SHALL close the list and leave the text in the input, also when Enter is pressed again at once, and the text SHALL still be added when the focus leaves and `addTagOn` includes `'blur'`. A highlighted suggestion SHALL be chosen whatever `addTagOn` holds (#1801). Enter SHALL still end the edit of a tag and save it.

#### Scenario: Nothing highlighted
- **WHEN** with `addTagOn: []` and `dropdown.highlightFirst: false` the user types `J`, the list opens, and Enter is pressed twice
- **THEN** the list closes, no `add` fires, and the input still holds `J`

#### Scenario: A highlighted suggestion
- **WHEN** with `addTagOn: []` the user types `J`, `Java` is highlighted in the list, and Enter is pressed
- **THEN** `Java` is added

#### Scenario: The focus leaves right after Enter
- **WHEN** with `addTagOn: ['blur']` and `dropdown.highlightFirst: false` the user types `J`, presses Enter in the open list, and the focus leaves at once
- **THEN** `J` is added and `blur` fires

### Requirement: Removing a tag leaves the list closed
With `dropdown.enabled: 0`, in normal and select mode, the focus that the input gets after the user removed a tag with its ×, or with a key on a focused tag or × or in the text of a select-mode value, SHALL NOT open the suggestions list (#1833). In normal mode, a list that is open when a × is clicked SHALL stay open, also when the input is clicked right after it. The next click on the input, or typing in it, SHALL open the list.

#### Scenario: A click on a ×
- **WHEN** a field with `dropdown: { enabled: 0 }` holds `a`, does not have the focus, and the × of `a` is clicked
- **THEN** the tag is removed, the input has the focus, the list is closed and no `dropdown:show` fires

#### Scenario: A click on the input right after it
- **WHEN** the input is then clicked at once
- **THEN** the list opens

### Requirement: Tab in the open list adds the typed text
In normal mode, when `addTagOn` includes `'tab'`, Tab in the open suggestions list with no suggestion highlighted SHALL add the text typed in the input, close the list and keep the focus in the field, as with a closed list. The same SHALL hold right after the list closed, and for the highlighted "no match" item. Without `'tab'`, in select mode, for Shift+Tab, and while a chosen suggestion, no longer highlighted, waits for the `suggestionClick` hook, the focus SHALL leave the field (#1814).

#### Scenario: Nothing highlighted
- **WHEN** with `addTagOn: ['tab']` and `dropdown.highlightFirst: false` the user types `J`, the list opens, and Tab is pressed
- **THEN** `J` is added, the list closes, the focus is in the field and no `blur` fires

#### Scenario: Shift+Tab
- **WHEN** in the same field Shift+Tab is pressed in the open list
- **THEN** the focus moves to the previous field, no tag is added, and the input still holds `J`

#### Scenario: A listener moves the focus
- **WHEN** with `duplicates: true` a listener of `add` or `dropdown:hide` focuses another field, the user types `J`, and Tab is pressed
- **THEN** `J` is added once (#1853)
