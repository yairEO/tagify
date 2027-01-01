# suggestions-list Specification

## Purpose

Defines, for the cases fixed by the change `fix-dropdown-defects`, how the suggestions list of a field in normal mode is chosen from with the mouse, Tab and the right arrow key. The decisions behind them are in `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.

## Requirements

### Requirement: Every item of the whitelist can be chosen
A suggestion SHALL be chosen in the same way whatever its value, the number `0` included (decision 10, #1363).

#### Scenario: The number 0
- **WHEN** the whitelist is `[0, 1]`, the list is open without typed text, and the suggestion `0` is clicked
- **THEN** the only tag is `0`

#### Scenario: The README's whitelist of strings and numbers
- **WHEN** the whitelist is `['foo', 'bar', 'and baz', 0, 1, 2]`, `dropdown.enabled` is `0`, the input is clicked and the suggestion `0` is clicked
- **THEN** the only tag is `0`

### Requirement: A string item becomes the same tags whether or not text was typed
A string item of the whitelist that holds a delimiter SHALL become one tag per part when it is chosen, after typing as without typed text (#208). It SHALL become one tag, whole, after typing as without typed text, when `enforceWhitelist` is on, and in select mode, where the field holds one value. An object item is never split (#661).

#### Scenario: Chosen after typing
- **WHEN** the whitelist is `['F2YXJC2, F46R3L2']`, `F2` is typed and the suggestion is clicked
- **THEN** the tags are `F2YXJC2` and `F46R3L2`

#### Scenario: Chosen without typed text
- **WHEN** the same list is opened without typed text and the suggestion is clicked
- **THEN** the tags are `F2YXJC2` and `F46R3L2`

#### Scenario: With `enforceWhitelist`
- **WHEN** `enforceWhitelist` is `true`, the whitelist is `['F2YXJC2, F46R3L2']`, and the suggestion is clicked after typing `F2` or without typed text
- **THEN** the only tag is `F2YXJC2, F46R3L2`

#### Scenario: In select mode
- **WHEN** the mode is `select`, the whitelist is `['Paris, France', 'Berlin']`, and the suggestion `Paris, France` is clicked after typing `Par` or without typed text
- **THEN** the value of the field is `Paris, France`

### Requirement: `autoComplete.tabKey` decides what Tab does on a highlighted suggestion
With text typed and a suggestion highlighted, Tab SHALL complete the text when `autoComplete.tabKey` is `true`, its default, so that a second Tab adds the tag; when it is `false`, one Tab SHALL add the highlighted suggestion as a tag, as Enter does (decision 1).

#### Scenario: By default
- **WHEN** `ap` is typed, `apple` is highlighted and Tab is pressed
- **THEN** the input reads `apple` and there is no tag; a second Tab adds the tag `apple`

#### Scenario: `tabKey: false`
- **WHEN** `autoComplete.tabKey` is `false`, `ap` is typed, `apple` is highlighted and Tab is pressed
- **THEN** the only tag is `apple`

### Requirement: Tab with nothing typed leaves the field
With nothing typed, Tab SHALL move the focus to the next element and add nothing, also while the list is open with a highlighted suggestion (decision 2, #1480, #293).

#### Scenario: A list opened on focus
- **WHEN** `dropdown.enabled` is `0`, the input is clicked, the list shows its two items and Tab is pressed
- **THEN** the button after the field has the focus, the input is empty and there is no tag

### Requirement: The right arrow key completes the suggested text
With the default settings, the right arrow key SHALL complete the typed text to the suggestion shown in the input when the caret is at the end of the typed text and no tag follows the input; with the caret inside the typed text it SHALL only move the caret (decision 3). `autoComplete.rightKey: true` adds the tag instead.

#### Scenario: The caret at the end
- **WHEN** `ap` is typed, the input suggests `ple` and the right arrow key is pressed
- **THEN** the input reads `apple` and there is no tag

#### Scenario: The caret inside the text
- **WHEN** `ap` is typed, the caret is moved two characters left, the right arrow key is pressed and `x` is typed
- **THEN** the input reads `axp` and there is no tag

### Requirement: The list is shown above everything and placed below the field
Unless `dropdown.position` is `'manual'`, the list SHALL be shown in the top layer, so that no modal dialog, fullscreen element, z-index or `overflow` of an ancestor covers or cuts it, and it SHALL be placed below the field (below the caret with `position: 'text'`), whatever element `dropdown.appendTarget` names. A click on an item SHALL add it, and a dialog or popover the field is in SHALL stay open.

#### Scenario: In a modal dialog, appended to the dialog (#1222)
- **WHEN** the field is in a `<dialog>` opened with `showModal()`, `appendTarget` is the dialog, and the list opens
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds the tag `aaa`, and the dialog is still open

#### Scenario: In a modal dialog, appended to an element inside it
- **WHEN** `appendTarget` is a positioned element inside the modal dialog, below the field
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the dialog is still open

#### Scenario: In a modal dialog, with position text
- **WHEN** the field is in a modal dialog, `appendTarget` is the dialog, `position` is `'text'`, and the list opens on the empty field
- **THEN** the list is right below Tagify's input, both items are visible, a click on `aaa` adds it, and the dialog is still open

#### Scenario: Appended to a positioned element in a page with margins (#893, #1185)
- **WHEN** `appendTarget` is a positioned element inside elements with margins, and the list opens
- **THEN** the list is right below the field, not off by the margins, both items are visible, and a click on `aaa` adds it

#### Scenario: Appended to an element inside a transformed one (#1185)
- **WHEN** `appendTarget` is inside an element with a `transform` and a border
- **THEN** the list is right below the field, both items are visible, and a click on `aaa` adds it

#### Scenario: A field in a panel with a higher z-index (#963)
- **WHEN** the field is in a fixed panel with `z-index: 1000000`, and `appendTarget` is not set
- **THEN** the list is right below the field, both items are visible above the panel, and a click on `aaa` adds it

#### Scenario: Appended to a small element with overflow hidden
- **WHEN** `appendTarget` is a 60-pixel-high element with `overflow: hidden` that holds the field
- **THEN** the list is right below the field, both items are visible (not cut off by the element), and a click on `aaa` adds it

#### Scenario: Appended to a positioned element, in a page scrolled down
- **WHEN** the page is scrolled down 300 pixels and `appendTarget` is a positioned element below the field
- **THEN** the list is right below the field, both items are visible, and a click on `aaa` adds it

#### Scenario: In an open popover
- **WHEN** the field is in an element shown with `showPopover()`, and `appendTarget` is not set
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the popover is still open

### Requirement: Without appendTarget, the list is appended inside the dialog, popover or fullscreen element around the field
When `dropdown.appendTarget` is not set, the list SHALL be appended to the closest `dialog`, popover or fullscreen element that holds the field, and to `document.body` when there is none: what is outside a modal dialog or a fullscreen element cannot be clicked. When the whole page is fullscreen (the fullscreen element is `<html>`), the list SHALL be appended to `document.body`, where it keeps the styles of the page.

#### Scenario: In a modal dialog (#1222)
- **WHEN** the field is in a modal dialog, `appendTarget` is not set, and the list opens
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the dialog is still open

#### Scenario: In an element shown fullscreen (#1108)
- **WHEN** the element that holds the field is shown fullscreen, `appendTarget` is not set, and the list opens
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the element is still fullscreen

#### Scenario: With the whole page fullscreen (#1222)
- **WHEN** `document.documentElement` is shown fullscreen, `appendTarget` is not set, and the list opens
- **THEN** the list element is a child of `document.body`, and the list closes when the field loses the focus

### Requirement: An appendTarget that is set is kept
When `dropdown.appendTarget` is set, the list SHALL be appended to that element, also when the field is in a modal dialog and the element is outside it.

#### Scenario: document.body for a field in a modal dialog
- **WHEN** the field is in a modal dialog, `appendTarget` is `document.body`, and the list opens
- **THEN** the list element is a child of `document.body`

### Requirement: A list that opens right after another one closed can be used
A suggestions list that Tagify places SHALL take keys and clicks, and count as open until it closes, however soon after the previous list it is shown. A focus that returns to the field within 100 ms after the list closed SHALL still not open it again.

#### Scenario: The next value typed at once
- **WHEN** Enter chooses `aaa`, `b` is typed within 100 ms, and Enter is pressed
- **THEN** the tags are `aaa` and `bbb`

#### Scenario: In mix mode
- **WHEN** Enter chooses `aaa`, `@` is typed within 100 ms, and `bbb` is clicked in the list
- **THEN** the tags are `aaa` and `bbb`

### Requirement: The list offers used values when duplicates are allowed
Unless it is given, the setting `dropdown.includeSelectedTags` SHALL have the value of `duplicates` in normal and in mix mode; select mode keeps setting it to `true`. With `duplicates: true` the list SHALL therefore offer the values that are tags already, and choosing one SHALL add it again.

#### Scenario: Duplicates are allowed (#366)
- **WHEN** `duplicates` is `true`, the whitelist is `apple` and `apricot`, `apple` is a tag, and the list opens
- **THEN** it offers `apple` and `apricot`

#### Scenario: Duplicates are allowed, and used values are turned off
- **WHEN** `dropdown.includeSelectedTags` is `false` as well
- **THEN** the list offers `apricot` only

### Requirement: "dropdown:scroll" gives the scrolled percentage of the list
`dropdown:scroll` SHALL give, as `e.detail.percentage`, a whole number from 0 at the start of the list to 100 at its end, whatever the borders of the list and the zoom or scale of the screen. It SHALL be 0 when the list has nothing to scroll (#1565).

#### Scenario: The end of a list with thick borders
- **WHEN** the list has borders of 10px and is scrolled to its end
- **THEN** the percentage is 100

#### Scenario: The end of a list on a scaled screen
- **WHEN** the screen has a scale of 1.25, and the end of the list is at a `scrollTop` that differs from what the rounded heights give
- **THEN** the percentage is 100

#### Scenario: A scrolled list is filtered to one item
- **WHEN** the list is scrolled to its end and the typed text then leaves one suggestion
- **THEN** the last percentage is 0

### Requirement: A list placed next to the caret is placed at the field when the caret is elsewhere
With `dropdown.position: 'text'`, the list SHALL be placed next to the caret wherever in the field the caret is, and as with `position: 'all'` when the page has no selection or its selection is outside the field (#1565).

#### Scenario: The list is shown by code while the caret is in another field
- **WHEN** `dropdown.position` is `'text'`, the caret was never in Tagify's field, another field has the focus, and `dropdown.show()` is called
- **THEN** the list is shown below Tagify's field and has its width

#### Scenario: The caret is at the start of the typed text
- **WHEN** `dropdown.position` is `'text'`, the list is open, and the caret is moved before the first typed character
- **THEN** the list is placed at the start of the text

#### Scenario: The list is shown by code while nothing is selected
- **WHEN** `dropdown.position` is `'text'`, the page has no selection, and `dropdown.show()` is called
- **THEN** the list is shown below the field and has its width

### Requirement: Whether an item is already a tag follows `caseSensitive`
With `dropdown.caseSensitive`, a whitelist item SHALL count as already selected only when a tag has its value in the same case. An item of another case SHALL be suggested, SHALL not be marked as selected, and SHALL give its data to the tag made of it.

#### Scenario: An item that differs from a tag only in case (#1658)
- **WHEN** `caseSensitive` is `true`, `fuzzySearch` is `false`, the whitelist is `[{ value: 'aa', id: 1 }, { value: 'AA', id: 2 }]`, the field holds the tag `aa`, and `AA` is typed and Enter pressed
- **THEN** `AA` was suggested, and the tags are `aa` with `id: 1` and `AA` with `id: 2`

#### Scenario: With `includeSelectedTags`
- **WHEN** the same list is opened with `includeSelectedTags: true`
- **THEN** it holds `aa` and `AA`, and only `aa` is marked as selected

### Requirement: A chosen suggestion goes where the user types
While a refused edit of a tag is open, a chosen suggestion SHALL replace that tag only when the user is editing it. When the user went on to type in the input, the suggestion SHALL become a tag there, and the tag of the refused edit SHALL stay (#1670).

#### Scenario: Chosen for text typed in mix mode
- **WHEN** an edit of the tag `a` was refused and is still open, ` @ke` is typed at the end of the text, and a suggestion is chosen with Enter or a click
- **THEN** the typed `@ke` becomes a tag, and the tag `a` stays in the original field

#### Scenario: Chosen for text typed in normal mode
- **WHEN** an edit of the tag `a` was refused and is still open, `k` is typed in the input, and the suggestion `kenny` is chosen
- **THEN** a tag `kenny` is added, and the tag `a` stays

#### Scenario: Chosen back in the tag
- **WHEN** the user clicks in the text of the refused tag again, types `k`, and chooses `kenny`
- **THEN** `kenny` replaces that tag

### Requirement: Sorting the suggestions leaves the whitelist as it was
When a `dropdown.sortby` function sorts the array it gets in place, opening the list and `dropdown.selectAll()` SHALL leave the whitelist as it was. `dropdown.selectAll()` SHALL NOT empty an array that the function returned.

#### Scenario: `selectAll()` with a function that sorts in place (#1701)
- **WHEN** `duplicates` is `true`, the whitelist is `['b', 'a', 'c']`, `sortby` is `list => list.sort()`, and `dropdown.selectAll()` is called
- **THEN** the tags are `a`, `b` and `c`, and the whitelist is still `['b', 'a', 'c']`

#### Scenario: The list is opened
- **WHEN** the list of the same field is opened
- **THEN** it shows `a`, `b` and `c`, and the whitelist is still `['b', 'a', 'c']`

#### Scenario: The function returns an array the app keeps
- **WHEN** `sortby` returns the same array of `a`, `b` and `c` each time, and `dropdown.selectAll()` is called twice
- **THEN** all three are added both times

### Requirement: The typed text is not added to an array of the app
In mix mode, when the typed text is offered as the first suggestion, Tagify SHALL leave as it was an array that the app set as `suggestedListItems` or returned from a `dropdown.sortby` function. The list SHALL offer the current text only, not the texts before it.

#### Scenario: An array set when nothing matches (#1704)
- **WHEN** the mode is `mix`, a listener of `dropdown:noMatch` sets `suggestedListItems` to an array the app keeps, which holds `default`, and `@x` and then `y` are typed
- **THEN** the list offers `xy` and `default`, and the array still holds only `default`

#### Scenario: An array returned by `sortby`
- **WHEN** a `sortby` function returns that array each time, and the same is typed
- **THEN** the list offers `xy` and `default`, and the array still holds only `default`

### Requirement: A suggestion picked during an edit ignores what `transformTag` returns
When the user picks a suggestion while editing a tag, the suggestion SHALL replace the tag with the data as `transformTag` changed it, whatever that function returns (#1718).

#### Scenario: `transformTag` returns a text
- **WHEN** `transformTag` is `tagData => tagData.value = tagData.value.toUpperCase()`, a tag is edited, and the suggestion `banana` is picked
- **THEN** the tag is `BANANA`, and the original field holds it

### Requirement: The "no match" item chosen during an edit saves the typed text
When the user edits a tag and chooses the item of `dropdownItemNoMatch`, the typed text SHALL be validated and saved, as when the edit is confirmed with Enter and no list is shown (#1726).

#### Scenario: Text that matches no suggestion
- **WHEN** the text of a tag is replaced with `zzz`, and the "no match" item is chosen with a click or Enter
- **THEN** the tag is `zzz` in normal, mix and select mode, and no `remove` fires

### Requirement: A suggestion chosen during an edit is saved whole
A suggestion chosen while a tag is edited SHALL replace the tag with its whole value, also when the value holds a delimiter (#1727).

#### Scenario: A comma in the suggestion
- **WHEN** an edited tag is emptied, and the suggestion `New York, NY` is chosen
- **THEN** the one tag is `New York, NY`

### Requirement: A suggestion chosen during an edit is validated
A suggestion chosen while a tag is edited SHALL be validated after `transformTag`, as when it is chosen for a new tag. A refused one SHALL fire `invalid` and SHALL NOT be saved. In normal and mix mode the edit SHALL then stay open with the text of the suggestion and the focus in it, unless `editTags.keepInvalid` is `false` (#1728).

#### Scenario: `validate` refuses the suggestion
- **WHEN** `validate` refuses `bar`, the tag `abc` is edited, and the suggestion `bar` is chosen
- **THEN** `invalid` fires once, the saved value is still `abc`, and the tag stays in edit mode, showing `bar`
- **AND** Escape brings `abc` back

#### Scenario: The focus leaves the refused suggestion
- **WHEN** with `tagTextProp: 'name'` the refused suggestion `Bob` was chosen for the tag `Ann`, and the user clicks elsewhere
- **THEN** the saved tag is still `Ann`: the name `Bob` is not saved with the `value` of `Ann`

### Requirement: An edit waits for the `suggestionClick` hook
When the user chooses a suggestion while editing a tag, the edit SHALL stay as it is until the `suggestionClick` hook answers, also when the focus leaves the tag. When the hook agrees, the suggestion SHALL replace that tag. When it refuses and the focus has left the tag, the typed text SHALL be saved as when the focus leaves it (#1740).

#### Scenario: The hook agrees late
- **WHEN** the tag `abc` is edited to `ban`, the suggestion `banana` is chosen with a click or Enter, and the hook resolves later
- **THEN** the tag is `banana`, no tag is added, and one `edit:updated` fires

#### Scenario: The hook refuses late
- **WHEN** the hook rejects instead
- **THEN** the tag is `ban`

#### Scenario: The user went on to another field
- **WHEN** the user clicks another field before the hook resolves
- **THEN** the tag is `banana`, and the focus stays in the other field

#### Scenario: The edit was cancelled
- **WHEN** Escape ends the edit before the hook resolves
- **THEN** the tag is `abc`, and no tag is added

### Requirement: A suggestion picked in the input waits for the `suggestionClick` hook without touching other tags
When the user picks a suggestion for text typed in the input, and the `suggestionClick` hook agrees later, the suggestion SHALL become a new tag, also when the user edits another tag by then. That edit SHALL go on, with its focus. Until the hook answers, the typed text SHALL NOT be added when the focus leaves the input. When the hook refuses and the focus has left the input, the typed text SHALL be added as when the focus leaves it (#1762). When the focus is in another field by the time the hook answers, it SHALL stay there (#1784). In mix mode the suggestion SHALL replace the typed tag it was picked for, unless that was deleted or typed on in, and another typed tag that the user went on to SHALL keep the caret and its list (#1787).

#### Scenario: Another tag is edited meanwhile
- **WHEN** the tags are `a` and `b`, `ban` is typed, the suggestion `banana` is chosen with a click or Enter, `a` is double-clicked, and the hook then resolves
- **THEN** the tags are `a`, `b` and `banana`, and `a` is still being edited

#### Scenario: The hook refuses late
- **WHEN** the hook rejects instead
- **THEN** the tags are `a`, `b` and `ban`, and `a` is still being edited

#### Scenario: The user leaves the field
- **WHEN** the suggestion is chosen with Enter, and the user clicks another field before the hook resolves
- **THEN** the tags are `a`, `b` and `banana`

#### Scenario: Mix mode
- **WHEN** the suggestion is chosen for the mention `@ban`, and another tag is edited before the hook resolves
- **THEN** the suggestion replaces the mention, and the edit goes on

#### Scenario: Text typed after the pick
- **WHEN** `addTagOnBlur` is `false`, and the user types on in the input and then edits another tag before the hook resolves
- **THEN** the text stays in the input, and no tag is added

#### Scenario: The focus is in another field
- **WHEN** the suggestion is chosen, the user clicks another field, the hook resolves, and `x` is typed
- **THEN** the suggestion is a tag, and the other field holds `x`

#### Scenario: Two typed tags
- **WHEN** a suggestion is chosen for `@ban` and then one for `@che` in `hi @ban and @che`, and the hook resolves for both, in any order
- **THEN** each suggestion replaces its own typed tag

#### Scenario: A tag that is still being typed
- **WHEN** a suggestion is chosen for `@ban`, ` and @c` is typed, and the hook resolves
- **THEN** the suggestion replaces `@ban`, the list for `@c` stays open, and typing goes on after `@c`

#### Scenario: A typed tag that was typed on in
- **WHEN** a suggestion is chosen for `@ban`, `dit` is typed, and the hook resolves
- **THEN** the text stays `@bandit`, and no tag is added

#### Scenario: A typed tag that was deleted
- **WHEN** a suggestion is chosen for `@ban`, the typed tag is deleted, and the hook resolves
- **THEN** no tag is added

#### Scenario: The tag before it takes the last place
- **WHEN** suggestions are chosen for two typed tags, `maxTags` is `1`, and the hook resolves for both
- **THEN** the typed tag answered last stays text

### Requirement: A list placed next to the caret finds it in a shadow root
With `dropdown.position: 'text'`, the list SHALL be placed next to the caret also when the field is in a shadow root (#1780).

#### Scenario: Mix mode in a shadow root
- **WHEN** the pattern is typed in a mix-mode field in a shadow root
- **THEN** the list is shown next to the caret, not below the field

### Requirement: A click in a web component inside a tag is a click inside
A click in a field of a web component inside a tag SHALL leave the open list open.

#### Scenario: A field in an open shadow root
- **WHEN** the list is open, and a field in the shadow root of a web component inside a tag is clicked
- **THEN** the list stays open

### Requirement: Removing a tag leaves the list of a typed tag open
In mix mode, when `removeTags()` removes a tag while the list is open for a tag that is being typed, the list SHALL keep its suggestions, the typed text included, and the highlighted one, so that Enter chooses it. The removed tag SHALL be offered again from the next letter on.

#### Scenario: The typed text is highlighted (#1800)
- **WHEN** the whitelist is `kenny` and `kyle`, `@ke` is typed, `removeTags('a')` is called, and Enter is pressed
- **THEN** `ke` becomes a tag

#### Scenario: Another suggestion is highlighted
- **WHEN** the same is typed, ArrowDown moves to `kenny`, `removeTags('a')` is called, and Enter is pressed
- **THEN** `kenny` becomes a tag

#### Scenario: Nothing matches
- **WHEN** `@zz` is typed, `removeTags('a')` is called, and Enter is pressed
- **THEN** `zz` becomes a tag

#### Scenario: The removed tag matches the typed text
- **WHEN** `kyle` is a tag, `@k` is typed, `removeTags('kyle')` is called, and `y` is typed
- **THEN** the list offers `ky` and `kyle`

### Requirement: A suggestion picked in the input waits for the `beforeKeyDown` hook without replacing another tag
When the user presses Enter on a suggestion, and the `beforeKeyDown` hook agrees only after the user has opened another tag for an edit, the suggestion SHALL become a new tag, and that edit SHALL go on, with its focus (#1860). In mix mode the suggestion SHALL replace the typed tag it was picked for. In select mode it SHALL replace the value.

#### Scenario: Another tag is opened for an edit meanwhile
- **WHEN** `yak` is a tag, `foo` is typed, Enter is pressed on the suggestion `foo1`, `yak` is double-clicked, and the hook then resolves
- **THEN** `yak` and `foo1` are tags, and `yak` is still being edited

#### Scenario: Select mode
- **WHEN** `foo` is typed in the text of the value `yak`, Enter is pressed on the suggestion `foo1`, and the hook resolves later
- **THEN** the value is `foo1`

### Requirement: A press released outside the field leaves the list open
When the mouse is pressed in the field and released outside it, the suggestions list SHALL stay open and the field SHALL keep its focus class, in every mode. The next click outside SHALL close the list (#1413).

#### Scenario: Selecting text past the edge of the field
- **WHEN** `dropdown.enabled` is `0`, the mouse is pressed in the input, or on the value in select mode, and released on an empty part of the page
- **THEN** the list is open, and the field has the focus and the class `tagify--focus`

#### Scenario: A click outside after an edit that changed nothing
- **WHEN** with `a11y.focusableTags` and `dropdown.enabled: 0`, a tag is double-clicked and an empty part of the page is clicked
- **THEN** the list closes, and the tag has the focus
