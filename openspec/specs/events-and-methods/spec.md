# events-and-methods Specification

## Purpose

Defines, for the cases fixed by the change `fix-event-and-api-defects`, what Tagify's API methods do and what its events carry and when they fire. The decisions behind them are in `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.

## Requirements

### Requirement: `addTags()` accepts one tag object
`addTags()` SHALL accept one tag object that is not in an array, and add it as it adds an array of one object (decision 9).

#### Scenario: One object on a field with a tag
- **WHEN** the field holds the tag `a` and `tagify.addTags({ value: 'b' })` is called
- **THEN** the tags are `a` and `b`, and nothing is thrown

#### Scenario: One object on an empty field
- **WHEN** the field is empty and `tagify.addTags({ value: 'x' })` is called
- **THEN** the only tag is `x`

### Requirement: `setRangeAtStartEnd()` places the caret at the start or the end
`setRangeAtStartEnd(start, node)` SHALL place the caret at the start of the node when `start` is `true`, and at its end when it is `false`. In mix mode the start of the input is before its first text or tag, and its end is after the last one.

#### Scenario: At the start
- **WHEN** the input holds `abc`, `tagify.setRangeAtStartEnd(true, tagify.DOM.input)` is called and `X` is typed
- **THEN** the input reads `Xabc`

#### Scenario: At the end
- **WHEN** the input holds `abc`, the caret is moved to its start, `tagify.setRangeAtStartEnd(false, tagify.DOM.input)` is called and `Y` is typed
- **THEN** the input reads `abcY`

#### Scenario: At the start in mix mode
- **WHEN** a mix-mode field holds `one`, a line break and the tag `a`, `tagify.setRangeAtStartEnd(true, tagify.DOM.input)` is called and `X` is typed
- **THEN** the field holds `Xone`, a line break and the tag `a`

#### Scenario: At the end in mix mode
- **WHEN** the same field has the focus, `tagify.setRangeAtStartEnd(false, tagify.DOM.input)` is called, Enter is pressed, and `addMixTags()` adds the tag `b`
- **THEN** the field holds its text and the tag `a`, a line break, and the tag `b`

### Requirement: The edit events describe the edit
When a user edits a tag and confirms a changed text, `edit:beforeUpdate` and `edit:updated` SHALL each fire once, with `data` holding the new data and `previousData` holding the data from before the edit (decision 37). When the user confirms without a change, neither SHALL fire, as with Escape (decision 17).

#### Scenario: A changed text
- **WHEN** the tag `tag2` is double-clicked, its text is replaced with `second` and Enter is pressed
- **THEN** both events fire once, with `previousData.value` `tag2` and `data.value` `second`

#### Scenario: Confirmed without a change
- **WHEN** the tag `b` is double-clicked and the edit is confirmed with Enter, or with a click outside, without a change
- **THEN** the tags are unchanged, `edit:start` is the only edit event, and no `change` fires

#### Scenario: Only a space added after the text
- **WHEN** the tag `b` is double-clicked, a space is typed after its text and Enter is pressed
- **THEN** the tags are unchanged, `edit:start` is the only edit event, and no `change` fires, because the text is saved trimmed

#### Scenario: Confirmed without a change in a mix field
- **WHEN** the tag `a` of a mix field is double-clicked and the edit is confirmed with Enter, or with a click outside, without a change
- **THEN** the tag `a` is unchanged and `edit:start` is the only edit event

### Requirement: "invalid" gives its reason for an edited tag over `maxTags`
When an edited tag cannot be saved because the field holds `maxTags` valid tags, the `invalid` event SHALL have the message "number of tags exceeded".

#### Scenario: A tag kept over the limit is edited
- **WHEN** a field with `maxTags: 3`, `keepInvalidTags: true` and `editTags.keepInvalid: false` holds `a,b,c,d`, and the kept tag `d` is edited to `e` and confirmed with Enter
- **THEN** one `invalid` fires for `e`, with the message "number of tags exceeded"

### Requirement: A change made together with a load fires "change"
A load (`new Tagify()` on a field with a value, or `loadOriginalValues()`) SHALL fire no `change` by itself, and a change made in the same burst SHALL fire exactly one `change`, with the final value (decision 21).

#### Scenario: `addTags()` in the same tick as the creation
- **WHEN** `new Tagify()` is called on a field holding `a`, and `addTags(['b'])` in the same tick
- **THEN** one `change` fires, with the value of `a` and `b`

#### Scenario: `addTags()` right after `loadOriginalValues()`
- **WHEN** `tagify.loadOriginalValues('a')` and then `tagify.addTags(['b'])` are called
- **THEN** one `change` fires, with the value of `a` and `b`

#### Scenario: A load alone
- **WHEN** `tagify.loadOriginalValues('a,b')` is called
- **THEN** no `change` fires

### Requirement: Every event can be given in the `callbacks` setting
A function given in `callbacks` for any event of `customEventsList` SHALL be called when that event fires, exactly as a listener added with `on()`; `dblclick` is one of them (decision 19).

#### Scenario: A `dblclick` callback
- **WHEN** a `dblclick` function is given in `callbacks`, another is added with `on('dblclick', …)`, and a tag is double-clicked
- **THEN** each function is called once

### Requirement: Events read no inherited property of an element payload
Firing an event whose data is an element, such as `dropdown:show` and `dropdown:hide`, SHALL NOT read the inherited properties of that element (#1513).

#### Scenario: A counting getter on every element
- **WHEN** an enumerable getter is defined on `HTMLElement.prototype`, and the list is shown and hidden
- **THEN** `dropdown:show` and `dropdown:hide` fire, and the getter is never called

### Requirement: The list knows all its suggestions
`dropdown.selectAll()` SHALL add every whitelist item that is not a tag yet, also beyond `dropdown.maxItems` (decision 39). The `dropdownHeader` and `dropdownFooter` templates SHALL get every suggestion, also those that `maxItems` hides, and the default footer SHALL say how many items are hidden (decision 28).

#### Scenario: `selectAll()` beyond `maxItems`
- **WHEN** the whitelist holds 12 items, `maxItems` is 10 (the default) and `tagify.dropdown.selectAll()` is called
- **THEN** the 12 items are the tags

#### Scenario: The default footer
- **WHEN** the whitelist holds `a` to `e`, `maxItems` is 2 and the list opens
- **THEN** two suggestions are listed, and the footer reads "3 more items. Refine your search."

#### Scenario: Custom header and footer templates
- **WHEN** the whitelist holds `a`, `b` and `c`, `maxItems` is 2, the templates write the length of the list they get, and the list opens
- **THEN** the list shows the header with 3, the items `a` and `b`, and the footer with 3

### Requirement: "dropdown:select" gives its data as an object
`dropdown:select` SHALL give the chosen whitelist item as an object in `detail.data`: an object item as it is, and a string item as `{ value: item }`, whether the list was opened with or without typed text. The tag is added from the item as before.

#### Scenario: A string item listed without typed text
- **WHEN** the whitelist is `['aaa', 'bbb']`, the list is opened without typing and `aaa` is clicked
- **THEN** `detail.data` is `{ value: 'aaa' }`, and the tag `aaa` is added

#### Scenario: An object item
- **WHEN** the whitelist is `[{ value: 'aaa', id: 1 }, { value: 'bbb', id: 2 }]`, the list is opened without typing and `aaa` is clicked
- **THEN** `detail.data` is `{ value: 'aaa', id: 1 }`

#### Scenario: A string item that holds a delimiter
- **WHEN** the whitelist is `['F2YXJC2, F46R3L2']`, the list is opened without typing and the item is clicked
- **THEN** the tags are `F2YXJC2` and `F46R3L2`, as before

### Requirement: `addTags()` with nothing to add adds nothing
When what is passed to `addTags()` holds no value (only white space, `null`, or objects whose value is white space), `addTags()` SHALL return an empty list, add no tag, fire neither `add` nor `invalid`, and not throw, in mix mode as in normal mode.

#### Scenario: White space in mix mode (#1562)
- **WHEN** `addTags(' ')`, `addTags([' '])` or `addTags([{ value: ' ' }])` is called in mix mode
- **THEN** it returns an empty list, and nothing is thrown

#### Scenario: `null` in a list (#1562)
- **WHEN** `addTags([null])` is called in normal mode or in mix mode
- **THEN** it returns an empty list, and nothing is thrown

### Requirement: An error of a removal is not swallowed
The promise of `removeTags()` SHALL reject with an error thrown while it updates the value, the field and the tags, before it settles. Such an error SHALL NOT stop the rest of the removal: the tags leave the value and the screen, `remove` fires for each, and of several errors the first rejects the promise and the others are logged. An error thrown later, when a tag leaves the DOM after its hide transition, does not reach the promise and is reported by the browser. When the `beforeRemoveTag` hook rejects, the tags SHALL stay and the promise SHALL resolve; when it rejects with an `Error`, that error SHALL be logged.

#### Scenario: An error during the removal
- **WHEN** `originalInputValueFormat` throws while `tagify.removeTags(['a', 'b'])` updates the field
- **THEN** the promise it returned rejects with that error, and `a` and `b` are neither in `tagify.value` nor on screen

#### Scenario: An error after a click on the X button
- **WHEN** `originalInputValueFormat` throws after a click on the X button of a tag
- **THEN** the page gets an unhandled rejection with that error

#### Scenario: The hook cancels
- **WHEN** the `beforeRemoveTag` hook rejects
- **THEN** the tags are unchanged, no `remove` fires, and the promise of `removeTags()` resolves

#### Scenario: The hook fails
- **WHEN** the `beforeRemoveTag` hook rejects with a `TypeError`
- **THEN** the tags are unchanged, the promise of `removeTags()` resolves, and the error is logged as a warning

### Requirement: An event that cannot be made is logged and not dispatched
When making an event fails, `trigger()` SHALL log the cause as a warning, call no listener and throw nothing.

#### Scenario: `null` as the data
- **WHEN** `tagify.trigger('add', null)` is called
- **THEN** one warning with the cause is logged, no `add` listener is called, and nothing is thrown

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

### Requirement: An edit does not stop an agreed removal
A tag that `removeTags()` was asked to remove SHALL be removed once the `beforeRemoveTag` hook resolves, also when the user edited it before that, whatever its new text and however the edit ended. `remove` SHALL fire once, with the data that the last edit left. This SHALL hold for an edit that is still open when the hook resolves. A refused tag that Tagify takes back by itself SHALL stay when the user corrected it before the hook resolved, and SHALL go when the edit was cancelled. `removeTags()` called with the old element of a refused tag, after an edit made the tag valid, SHALL leave the tag.

#### Scenario: Confirmed without a change
- **WHEN** the field holds the tags `a` and `b`, the × of `a` is clicked, `a` is double-clicked, Enter is pressed, and the hook then resolves
- **THEN** `b` is the only tag on screen, in `tagify.value` and in the original field

#### Scenario: Confirmed with a new text
- **WHEN** the same happens, and `a` is changed to `ac`
- **THEN** `b` is the only tag, and `remove` fires once with the value `ac`

#### Scenario: Cancelled with Escape
- **WHEN** the same happens, and the edit ends with Escape
- **THEN** `b` is the only tag, and `remove` fires once with the value `a`

#### Scenario: The edit is still open
- **WHEN** the hook resolves while `a` is being edited, and Enter is pressed right after
- **THEN** `b` is the only tag, and `remove` fires once

#### Scenario: A kept refused tag that is corrected
- **WHEN** `keepInvalidTags` is `true`, the × of a refused tag is clicked, the tag is edited to a valid text, and the hook then resolves
- **THEN** the tag is neither on screen nor in `tagify.value`

#### Scenario: A refused tag that Tagify takes back
- **WHEN** a value of the `blacklist` is added, Tagify asks the hook a second later, the tag is edited to a valid text, and the hook then resolves
- **THEN** the corrected tag stays, and no `remove` fires

#### Scenario: A refused tag whose edit is cancelled
- **WHEN** the same happens, and the edit ends with Escape
- **THEN** the refused tag is no longer on screen

#### Scenario: A tag replaced by the app
- **WHEN** the × of `a` is clicked, `tagify.replaceTag()` replaces `a`, and the hook then resolves
- **THEN** the tag that took its place is removed

### Requirement: A call right after a key in mix mode fires its events
In mix mode, a method that changes the tags and is called right after a key press SHALL leave the same original field and fire the same events as when it is called at any later time (#1644).

#### Scenario: All tags are removed right after a key
- **WHEN** `X` is typed in the text of a mix-mode field with the tag `a`, and `tagify.removeAllTags()` is called from an `input` listener of that key
- **THEN** the original field is empty, and one `change` and one `remove` fire

#### Scenario: A value is loaded right after a key
- **WHEN** `tagify.loadOriginalValues('[[q]] z')` is called at the same moment
- **THEN** the original field holds the tag `q` and the text ` z`, with nothing before or after them, and no `change` fires

### Requirement: A key right after a call in mix mode keeps the events of the call
In mix mode, a key typed right after a method that changes the tags SHALL be saved, and SHALL cancel neither the `change` nor the `remove` of that call (#1665). A load SHALL stay silent.

#### Scenario: A key right after all tags are removed
- **WHEN** `tagify.removeAllTags()` is called and `X` is typed less than 100 ms later
- **THEN** the original field holds `X`, and one `change` and one `remove` fire

#### Scenario: A key right after an empty value is loaded
- **WHEN** `tagify.loadOriginalValues('')` is called and `X` is typed less than 100 ms later
- **THEN** the original field holds `X`, and no `change` fires before the blur

### Requirement: Hooks and callbacks can be `async` functions
Each hook in `hooks` SHALL be called and waited for, and each function in `callbacks` SHALL be called, also when it is an `async` function. An `async` hook that throws SHALL count as one that rejects.

#### Scenario: An `async` hook (#1714)
- **WHEN** `beforeKeyDown`, `beforePaste`, `suggestionClick` and `beforeRemoveTag` are `async` functions, and the user types a tag, pastes one, picks a suggestion and removes a tag
- **THEN** each hook is called, and each action happens once its hook resolves

#### Scenario: An `async` hook that throws
- **WHEN** `beforeRemoveTag` is an `async` function that throws a `TypeError`, and `removeTags('a')` is called
- **THEN** the tag stays, no `remove` fires, and the error is logged

#### Scenario: An `async` callback (#1446, #1448)
- **WHEN** `callbacks` holds an `async` function for `add`, and a tag is added
- **THEN** the function is called with the event

### Requirement: An edit can be undone whatever the outer element of a tag is
Escape, and a confirmation without a change, SHALL end the edit of a tag and bring back the tag from before it, also when the `tag` template has a `<div>`, a `<span>` or a custom element as its outer element (#1640).

#### Scenario: Escape
- **WHEN** the template has a `<div>` as its outer element, the tag `Ann` is double-clicked, `z` is typed and Escape is pressed
- **THEN** the tag shows `Ann`, is no longer being edited, and the value is still `Ann`

#### Scenario: Enter without a change
- **WHEN** the same tag is double-clicked and Enter is pressed
- **THEN** the tag shows `Ann` and is no longer being edited

### Requirement: A tag emptied by an edit is removed with its old text
When an edit ends with an empty text, the tag SHALL get its text from before the edit back, and keep data that the app set meanwhile, before the `beforeRemoveTag` hook is asked (#1628). The hook and the `remove` event SHALL get that data. A tag that the hook keeps SHALL show that text and SHALL be editable, also while the hook has not answered. This SHALL hold in every mode, but not for a new tag of `addEmptyTag()`, which has no old text. When the focus goes to no other element, the field SHALL not count as focused after the edit, unless a chosen suggestion was refused by a late `suggestionClick` hook.

#### Scenario: The hook rejects
- **WHEN** the text of the tag `Ann` is deleted while it is edited, the edit ends, and the hook rejects
- **THEN** the tag shows `Ann`, the original field still holds it, and it can be edited again

#### Scenario: The hook has not answered
- **WHEN** the same happens, and the promise of the hook is pending
- **THEN** the hook was called with a tag whose data and element hold `Ann`, and the tag shows `Ann`

#### Scenario: No hook
- **WHEN** the field holds `a` and `b`, there is no hook, and the text of `a` is deleted while it is edited
- **THEN** `b` is the only tag, and `remove` fires once with the value `a`

#### Scenario: Nothing else gets the focus
- **WHEN** the text of a tag is deleted while it is edited, the edit ends as with Enter
- **THEN** the field does not count as focused, does not have the class `tagify--focus`, and its suggestions list is closed

#### Scenario: A new tag with a given value
- **WHEN** `addEmptyTag({ value: 'x' })` is called, the user deletes the `x`, Enter is pressed, and the hook rejects
- **THEN** the original field does not hold `x`
