# validation Specification

## Purpose

Defines how a `pattern` validates a new value in normal and select mode, and what happens to a refused value when `createInvalidTags` is `false`.

## Requirements

### Requirement: A `pattern` given as a string validates like the attribute
Outside mix mode, a `pattern` setting given as a string SHALL validate every new value as the same text in the field's `pattern` attribute does: compiled once with `new RegExp(string)`, without flags or anchors, it refuses a value that does not match with the reason "pattern mismatch" (`texts.pattern`), exactly as a RegExp setting does. In mix mode the string keeps its own meaning: what starts a tag.

#### Scenario: A string setting refuses a value that does not match
- **WHEN** the setting is `pattern: '^a'` and `addTags(['apple', 'banana'])` is called
- **THEN** the only tag is `apple`

#### Scenario: A refused value, in each way it can arrive
- **WHEN** the field has the tag `a`, the setting is `pattern: '^[a-z]+$'`, and `B1` is typed and Enter is pressed, or `B1` is pasted, or `B1` is given to `addTags()`
- **THEN** no tag is added, `invalid` fires once with the value `B1` and the reason "pattern mismatch", and Tagify's input is empty

#### Scenario: A refused value in the initial value
- **WHEN** the field's value is `a,B1` and the setting is `pattern: '^[a-z]+$'`
- **THEN** the only tag is `a`

### Requirement: The `pattern` attribute wins, and a pattern that is not valid is ignored
The field's `pattern` attribute SHALL win over a `pattern` setting, also a string. A string that is not a valid regular expression SHALL be ignored, as an invalid attribute is, without an error.

#### Scenario: The attribute wins over a string setting
- **WHEN** the field has the attribute `pattern="^a"`, the setting is `pattern: '^b'`, and `addTags(['apple', 'banana'])` is called
- **THEN** the only tag is `apple`

#### Scenario: A string that is not a regular expression
- **WHEN** the setting is `pattern: '['` and `addTags('x')` is called
- **THEN** no error is thrown and `x` becomes a tag

### Requirement: With `createInvalidTags: false` a refused value the user gave stays in the input
In normal mode, when `createInvalidTags` is `false` and `skipInvalid` is not set, a refused value SHALL create no tag element at any moment. When the user confirmed it (Enter, Tab, ArrowRight, a blur or a typed delimiter), pasted it, or chose it from the suggestions, its text SHALL go back to Tagify's input, with the caret at its end. After Enter, Tab or a typed delimiter it SHALL be selected instead, also when the key chose a suggestion, unless `dropdown.clearOnSelect` is `false`, so that typing on replaces it (#1562, #1843). When a listener moved the focus away from the input, the focus SHALL stay there.

#### Scenario: A typed duplicate confirmed with Enter
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `a` is typed and Enter is pressed
- **THEN** Tagify's input holds `a`, selected, and the only tag is `a`

#### Scenario: The next value typed after Enter (#1843)
- **WHEN** the field has the tag `red`, `createInvalidTags` is `false`, `red` is typed and confirmed with Enter or Tab, with the list closed, open with nothing highlighted, or open with the suggestion `red` highlighted, and `blue` is typed and confirmed
- **THEN** the tags are `red` and `blue`

#### Scenario: The refused text is corrected after Enter (#1843)
- **WHEN** the same `red` is refused after Enter, ArrowRight is pressed, and `dish` is typed and confirmed
- **THEN** the tags are `red` and `reddish`

#### Scenario: A switch to another window after Enter (#1843)
- **WHEN** the same `red` is refused after Enter, the user switches to another window and back, and `blue` is typed
- **THEN** Tagify's input holds `blue`
- **WHEN** instead the user switches windows before Enter, while the text is being typed
- **THEN** Tagify's input holds `redblue`

#### Scenario: A listener of `invalid` moves the focus (#1843)
- **WHEN** a listener of `invalid` focuses another field, and a refused value is confirmed with Enter
- **THEN** the other field keeps the focus

#### Scenario: A typed duplicate when the focus leaves the field
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, `a` is typed, and a button outside the field is clicked
- **THEN** Tagify's input holds `a`, and the only tag is `a`

#### Scenario: A value that does not match `pattern`, then a corrected one (#1074)
- **WHEN** `createInvalidTags` is `false`, `pattern` is `/^\d+$/`, and `abc` is typed and Enter is pressed
- **THEN** no tag element is added at any moment and Tagify's input holds `abc`
- **WHEN** the text is then replaced with `123` and Enter is pressed
- **THEN** `123` becomes the only tag

#### Scenario: A paste with refused and accepted values
- **WHEN** the field has the tags `tag1` and `tag2`, `createInvalidTags` is `false`, `blacklist` is `['bad']`, and `tag1, bad, ok` is pasted
- **THEN** the tags are `tag1`, `tag2` and `ok`, and Tagify's input holds `tag1,bad`

#### Scenario: A refused suggestion chosen in the list
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, the whitelist is `['a']` with `dropdown.includeSelectedTags`, and the suggestion `a` is clicked
- **THEN** Tagify's input holds `a`, and a key typed next goes after it

#### Scenario: A typed duplicate followed by a delimiter (#1562)
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `a,` is typed
- **THEN** Tagify's input holds `a`, selected, the only tag is `a`, and a key typed next replaces it

#### Scenario: A listener of `add` moves the focus (#1562)
- **WHEN** a listener of `add` focuses another field, and `a,` is typed
- **THEN** `a` is a tag, and the other field keeps the focus

#### Scenario: Typing on after a refused value (#1562)
- **WHEN** the field has the tag `red`, `createInvalidTags` is `false`, and `red,blue,` is typed
- **THEN** the tags are `red` and `blue`, and Tagify's input is empty

#### Scenario: A delimiter typed between an accepted value and a refused one (#1562)
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and a comma is typed between the characters of `ba`
- **THEN** the tags are `a` and `b`, and Tagify's input holds `a`

### Requirement: The refused text goes back as the user saw it
The text that goes back to the input SHALL be the text from before `transformTag`: the `tagTextProp` text of a whitelist item, or else its value.

#### Scenario: The text goes back as it was typed
- **WHEN** `createInvalidTags` is `false`, `tagTextProp` is `name`, the whitelist is `[{ value: 'u1', name: 'John' }, { value: 'u2', name: 'Jane' }]` with `dropdown.includeSelectedTags`, the field holds `John`, and the suggestion `John` is chosen
- **THEN** Tagify's input holds `John`, not `u1`
- **WHEN** instead `transformTag` turns every value to upper case, the field holds `A`, and `a` is typed and Enter is pressed
- **THEN** Tagify's input holds `a`

### Requirement: A refused value the user did not give is dropped
With `createInvalidTags: false`, a refused value read from the original field (its initial value, or a value written to it from outside), added by `dropdown.selectAll()`, or given to `addTags()` by code SHALL be dropped, and Tagify's input left empty.

#### Scenario: A refused value that the user did not give is dropped
- **WHEN** `createInvalidTags` is `false` and the field's initial value is `a,a`; or the field holds `a` and `b,b` is written to the original field from outside; or the whitelist holds five items, `maxTags` is `2` and `dropdown.selectAll()` is called; or the field holds `a` and code calls `addTags('a', true)`
- **THEN** Tagify's input is empty

### Requirement: A delimiter typed alone is cleared
Outside mix mode, a delimiter typed into an empty input SHALL add no tag and leave the input empty.

#### Scenario: A comma in an empty field
- **WHEN** `,` is typed into an empty field
- **THEN** there is no tag, and Tagify's input is empty

### Requirement: Several refused values go back joined by one delimiter
When several refused values go back to Tagify's input, they SHALL be joined by one delimiter: the first one found in the text of the `delimiters` setting, the setting itself when it is not a valid RegExp, or a comma when there is none.

#### Scenario: Several refused values with several delimiters (#1562)
- **WHEN** the field has the tags `a` and `b`, `createInvalidTags` is `false`, and `a b` is pasted with `delimiters: ',| '`, or `a;b` with `delimiters: /[,;]/`
- **THEN** Tagify's input holds `a,b`

#### Scenario: Several refused values with a delimiter that is not a valid RegExp (#1562)
- **WHEN** `createInvalidTags` is `false`, `delimiters` is `'+'`, the field's value is `a+b`, and `a+b` is pasted
- **THEN** the tags are `a` and `b`, and Tagify's input holds `a+b`

### Requirement: With `createInvalidTags: false` a refused value fires "invalid"
In normal mode, when `createInvalidTags` is `false` and `skipInvalid` is not set, a refused value SHALL fire `invalid` once, whichever way it arrived, with `e.detail` holding `data` (the value as Tagify checked it), `message` (the reason) and `tagify`, and no `tag` and no `index`. No tag element SHALL be created for it.

#### Scenario: a duplicate confirmed with Enter
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `a` is typed and Enter is pressed
- **THEN** `invalid` fires once with the value `a` and the reason "already exists", its `e.detail` has the keys `data`, `message` and `tagify` only, and no tag element is added

#### Scenario: a value that does not match `pattern`
- **WHEN** `createInvalidTags` is `false`, `pattern` is `^\d+$`, and `abc` is typed and Enter is pressed
- **THEN** `invalid` fires once with the value `abc` and the reason "pattern mismatch"

#### Scenario: a value over `maxTags`
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, `maxTags` is `1`, and `b` is typed and Enter is pressed
- **THEN** `invalid` fires once with the value `b` and the reason "number of tags exceeded"

#### Scenario: a value the user did not give
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `b,b` is written to the original field from outside, or code calls `addTags('a', true)`
- **THEN** `invalid` fires once for the refused `b`, or `a`, with the reason "already exists", and the text is dropped

### Requirement: An edited tag is validated by its text and its value
When a user edits a tag, the edit SHALL be refused when its text or, with `tagTextProp`, its `value` is refused. A refused edit SHALL fire `invalid` once and SHALL leave the tag in `tagify.value` and in the original field, unless `keepInvalidTags` keeps the refused edit. A custom `validate` SHALL decide with the whole tag data.

#### Scenario: A refused text with `tagTextProp` (#1624)
- **WHEN** with `tagTextProp: 'name'`, the tag `{ value: '1', name: 'Ann' }` is edited to `Annz`, which the blacklist, the `pattern` or `enforceWhitelist` refuses, and confirmed with Enter
- **THEN** `invalid` fires once with the reason, the edit stays open, and the value and the original field hold `{ value: '1', name: 'Ann' }`

#### Scenario: A refused text with `editTags.keepInvalid: false`
- **WHEN** the same edit is confirmed with `editTags: { keepInvalid: false }`
- **THEN** `invalid` fires once and the tag shows `Ann` again; an edit to `Anna` after it is saved

#### Scenario: A refused text kept by `keepInvalidTags`
- **WHEN** with `keepInvalidTags: true` and `editTags: { keepInvalid: false }`, the name of a tag is edited to a duplicate, and the other tag is then removed
- **THEN** the edited tag is first shown as refused and is in no value, then is valid with its new name

#### Scenario: Another tag edited while a refused edit stays open
- **WHEN** the edit of `Ann` to the blacklisted `Annz` stays open, and `Bob` is edited to `Bobby`, in normal or mix mode
- **THEN** the original field holds `Ann` and `Bobby`, and when in normal mode the open edit is then changed to a text that is allowed, it is saved

#### Scenario: A `validate` that reads the `value`
- **WHEN** with `tagTextProp: 'name'` and a `validate` that allows only `value` `1`, the tag `{ value: '1', name: 'Ann' }` is edited to `Anna`
- **THEN** the edit is saved, and no `invalid` fires

#### Scenario: A duplicate `value` made by `transformTag`
- **WHEN** with `tagTextProp: 'name'`, `transformTag` derives the `value` from the name, and a tag is edited to the name of another
- **THEN** `invalid` fires with "already exists", and both tags keep their data

### Requirement: A tag that the app refused stays refused
With `keepInvalidTags`, a tag that the app refused, by `__isValid` set to a reason through `replaceTag()` or in a listener of `edit:beforeUpdate`, SHALL stay refused with that reason, and out of `tagify.value` and the original field of normal mode, when other tags are removed or edited. It SHALL be checked by Tagify's own rules again once its text is edited, and SHALL become valid when `replaceTag()` is called with `__isValid: true`.

#### Scenario: Another tag is removed (#1683)
- **WHEN** a field with `keepInvalidTags: true` holds `a` and `b`, the app refuses `b` through `replaceTag()`, and the × of `a` is clicked
- **THEN** `b` is still refused, with the app's reason as its title, and the original field is empty

#### Scenario: A duplicate that the app refused too
- **WHEN** the app refuses a kept duplicate through `replaceTag()`, and the tag it duplicates is removed
- **THEN** the duplicate is still refused, with the app's reason

#### Scenario: Refused at the end of an edit
- **WHEN** a listener of `edit:beforeUpdate` sets `__isValid` to a reason
- **THEN** the edited tag is refused with that reason

#### Scenario: Another tag removed during its edit
- **WHEN** text is typed in a tag that the app refused, another tag is removed, and Escape is pressed
- **THEN** the tag has its text from before the edit, and is still refused with the app's reason

#### Scenario: Edited to another text
- **WHEN** a tag that the app refused is edited to a text that Tagify refuses as a duplicate, and the tag it duplicates is then edited
- **THEN** the tag is valid

### Requirement: A refused tag that becomes valid keeps its data
With `keepInvalidTags`, a refused tag that becomes valid SHALL keep all its data: its `value`, its text, its `class` and `title`, and every other property, in `tagify.value`, in the original field and on screen. While it is refused, its marks SHALL be on its element only and SHALL not change its data. A typed edit SHALL keep every property it does not change. A refused tag that becomes valid while it is being edited SHALL get its text from before the edit. When the tag element is itself a web component, what the component changed on its own tag SHALL stay, unless the template gives an allowed tag other children than a refused one, and data that the app set with `getSetTagData()` since the tag was rendered need not show on it.

#### Scenario: The duplicated tag is removed (#1642)
- **WHEN** with `tagTextProp: 'name'` and `keepInvalidTags: true`, `{ value: '1', name: 'Ann', role: 'admin', class: 'vip', title: 'The boss' }` is added to a field that holds a tag with `value` `1`, and the × of the first tag is clicked, in normal or mix mode
- **THEN** the second tag is valid, shows `Ann`, has the class `vip` and the title `The boss`, and the original field holds all its data

#### Scenario: A tag refused through `replaceTag()`
- **WHEN** `replaceTag()` is called with the data of a tag and `__isValid` set to a reason, and then again with `__isValid: true`
- **THEN** the tag first has the reason as its title, then is valid with its own `class` and `title`

#### Scenario: A duplicate corrected by an edit
- **WHEN** a kept duplicate with a `class` and a `title` is edited to a text that is allowed
- **THEN** it is valid and still has that `class` and `title`

#### Scenario: The duplicated tag is removed while the duplicate is edited
- **WHEN** with `tagTextProp: 'name'`, a blacklisted name is being typed in a kept duplicate, and the tag it duplicates is removed
- **THEN** the edit ends, and the tag is valid with its name from before the edit, on screen, in `tagify.value` and in the original field

#### Scenario: Edited later in a full field
- **WHEN** a kept duplicate became valid, and is edited while the field holds `maxTags` tags
- **THEN** the edit is saved

#### Scenario: `replaceTag()` ends the edit of a duplicate
- **WHEN** the tag `a` of `a, b` is edited to `b`, `replaceTag()` is called with that tag only, and the other `b` is then removed
- **THEN** the edited tag is first refused, then valid, with the text `b`

#### Scenario: The refused tag is a web component (#1785)
- **WHEN** the template makes the tag a web component that keeps the text of its field in an attribute of the tag, a kept duplicate gets `127` in that field, and the tag it duplicates is removed, in normal or mix mode
- **THEN** the duplicate is valid without the marks of the refusal, and its field still holds `127` and the focus

### Requirement: A refused tag that becomes valid stays the same element
With `keepInvalidTags`, a refused tag that becomes valid while it is not being edited SHALL keep its element, unless its template gives a valid tag another kind of element, and SHALL look as its template shows a valid tag. It SHALL keep the focus, and a click on its × that began before SHALL remove it.

#### Scenario: The duplicate has the focus (#1715)
- **WHEN** a field with `keepInvalidTags` and `a11y.focusableTags` holds `a` and a kept duplicate of it, the text of the first is deleted, and the duplicate is clicked
- **THEN** the first tag is removed, and the second is valid and has the focus

#### Scenario: A click on its × ends the edit that makes it valid (#1716)
- **WHEN** a field with `keepInvalidTags` holds `a` and a kept duplicate of it, the first is changed to `az`, and the × of the second is clicked
- **THEN** the only tag is `az`

#### Scenario: A custom template
- **WHEN** a custom template shows a refused tag with an attribute, an icon and a text that a valid one lacks, and the duplicate becomes valid
- **THEN** it has exactly the attributes and children that the template gives a valid tag

#### Scenario: It becomes valid while its removal waits
- **WHEN** the × of a kept duplicate is clicked, the first tag is edited while the `beforeRemoveTag` hook waits, and the hook then agrees
- **THEN** the duplicate leaves the page, `tagify.value` and the original field

### Requirement: A refused tag that is removed does not come back
With `keepInvalidTags`, a kept refused tag that is being removed SHALL go, also when the reason of its refusal is gone before it has left the page. Tags removed by one `removeTags()` call that is not silent SHALL all leave `tagify.value` and the original field.

#### Scenario: A tag and its duplicate removed together (#1681)
- **WHEN** a field with `keepInvalidTags: true` holds `a` and a kept duplicate of it, and both are removed by one `removeTags()` call, or by a click on each × before the first tag has faded out
- **THEN** no tag is left, the original field is empty, and `remove` fires twice

#### Scenario: Another duplicate stays
- **WHEN** a field with `keepInvalidTags: true` holds `a`, `b` and a kept duplicate of `a`, and `removeTags(['a', 'b'])` is called
- **THEN** the duplicate is a valid tag, and `tagify.value` and the original field hold only `a`

### Requirement: The text of an open edit is not saved
While a tag is edited, also after a refusal, `tagify.value` and the original field SHALL hold its text from before the edit (#1675). Escape SHALL leave nothing of the typed text in them.

#### Scenario: Another tag changes during the edit
- **WHEN** an edit of `Ann` to `Annz` was refused, `y` is typed after it, and another tag is removed
- **THEN** `tagify.value` and the original field hold `Ann`

#### Scenario: Escape after more typing
- **WHEN** more text is typed after the refusal, and Escape is pressed
- **THEN** the tag, `tagify.value` and the original field hold `Ann`

#### Scenario: Enter on the tag itself
- **WHEN** with `a11y.focusableTags` an edit of `cc` was refused, the tag gets the focus, and Enter and then Escape are pressed
- **THEN** `edit:start` has fired once, and the tag and `tagify.value` hold `cc`

#### Scenario: `replaceTag()` ends the edit
- **WHEN** `a` is edited to `ax`, and `replaceTag(tagElm)` is called without data
- **THEN** `tagify.value` and the original field hold `ax`

#### Scenario: Removed by its value
- **WHEN** the user types on after a refusal, and `removeTags()` is called with the value that `tagify.value` holds for the tag
- **THEN** the tag is removed

### Requirement: An edit of a tag without the `tagTextProp` property is saved
With `tagTextProp`, when the user edits the text of a tag whose data lacks that property, the new text SHALL be saved in that property, and the rest of the data SHALL stay (#1700). When the text is not changed, the data SHALL stay as it was, whatever text the template shows.

#### Scenario: The text is changed
- **WHEN** with `tagTextProp: 'name'`, `x` is typed at the end of the tag `{ value: 'Ann', id: 7 }`, and the edit is confirmed with Enter or a click outside
- **THEN** the tag shows `Annx`, and the original field holds `{ value: 'Ann', id: 7, name: 'Annx' }`

#### Scenario: Select mode, typed before the edit starts
- **WHEN** in select mode the value gets the focus with Tab, `x` is typed at its end, its text is clicked, and the focus leaves the field
- **THEN** the original field holds `{ value: 'Ann', id: 7, name: 'Annx' }`

#### Scenario: The text is not changed
- **WHEN** a custom template shows the property `nick`, and the edit of `{ value: '7', nick: 'Ann' }` is confirmed with the text as it was
- **THEN** the original field holds the same data, and no `edit:updated` fires

#### Scenario: The text is refused
- **WHEN** the edit to `Annx` is refused, and `replaceTag(tagElm)` then ends the edit
- **THEN** the tag shows `Ann`, and the original field holds the data without a `name`

#### Scenario: The empty tag of `addEmptyTag()`
- **WHEN** `addEmptyTag()` is called, `Ann` is typed, and Enter is pressed
- **THEN** the original field holds `{ value: 'Ann', name: 'Ann' }`

#### Scenario: The name of a whitelist item typed in the empty tag
- **WHEN** the whitelist is `[{ value: 'Ann', name: 'Bob' }, { value: '1', name: 'Ann' }]`, `addEmptyTag()` is called, `Ann` is typed, and Enter is pressed with no list open
- **THEN** the original field holds `{ value: '1', name: 'Ann' }`

#### Scenario: `tagify.value` during a refused edit
- **WHEN** the edit to `Annx` is refused and still open
- **THEN** the entry in `tagify.value` has no `name`

### Requirement: Text typed after Ctrl+B in an edit is saved
While a tag is being edited, its text SHALL be plain text, and what is typed after Ctrl+B SHALL be saved as any other text (#1717).

#### Scenario: Ctrl+B during an edit
- **WHEN** in normal or select mode the text of the tag `Ann` is clicked to edit it, Ctrl+B is pressed at its end, `x` is typed, and Enter is pressed
- **THEN** the tag is `Annx`

### Requirement: A refused tag whose `value` is its text gets a new `value` with a new text
With `tagTextProp`, when the user edits a refused tag whose `value` came from its text, its `value` SHALL become that of the whitelist item with the new text, or else the new text (#1709). A `value` came from the text when it equals the `tagTextProp` text, or, after a refused edit, when that edit took it from the text. An edit SHALL NOT change any other `value`, nor that of an allowed tag.

#### Scenario: A typed tag is corrected
- **WHEN** with `tagTextProp: 'name'`, `keepInvalidTags: true` and `blacklist: ['foo']`, `foo` is typed and refused, and the tag is edited to `Cid`
- **THEN** the tag is allowed, and the original field holds `{ value: 'Cid', name: 'Cid' }`

#### Scenario: A typed tag is corrected to the text of a whitelist item
- **WHEN** with `enforceWhitelist` and the whitelist item `{ value: '2', name: 'Bob' }`, the refused `foo` is edited to `Bob`
- **THEN** the tag is allowed, and the original field holds `{ value: '2', name: 'Bob' }`

#### Scenario: A typed tag is corrected twice
- **WHEN** with `editTags: { keepInvalid: false }`, the refused `foo` is edited to `Bob`, a whitelist item that is refused too, and then to `Cid`
- **THEN** the tag is allowed, and the original field holds `{ value: 'Cid', name: 'Cid' }`

#### Scenario: The `value` is not the text, or the tag is allowed
- **WHEN** the refused `{ value: '9', name: 'foo' }` or `{ value: '9' }` is edited to `Cid`, and the allowed `{ value: 'Ann', name: 'Ann' }` to `Anna`
- **THEN** the original field holds `{ value: '9', name: 'Cid' }`, and `{ value: 'Ann', name: 'Anna' }`

#### Scenario: An id that was typed as the text
- **WHEN** the allowed `{ value: '9', name: 'Ann' }` is edited to `9`, which is refused and kept, and then to `Cid`
- **THEN** the original field holds `{ value: '9', name: 'Cid' }`

#### Scenario: The app refuses a tag that was allowed
- **WHEN** a typed tag was corrected to the whitelist item `{ value: '2', name: 'Bob' }` and allowed, `replaceTag()` then marks it as refused, and the user edits it to `Bobby`
- **THEN** the original field holds `{ value: '2', name: 'Bobby' }`

### Requirement: The tag of `addEmptyTag()` is saved once its text is confirmed
The tag of `addEmptyTag()`, also with a given `value`, SHALL NOT be in `tagify.value` or the original field until the user confirms its text and the text is allowed. A text confirmed unchanged SHALL be checked and saved as a typed one. Escape SHALL remove the tag (#1742).

#### Scenario: A refused text
- **WHEN** the field holds `a`, `addEmptyTag({ value: 'x' })` is called, and the text is replaced with `a` and confirmed with Enter
- **THEN** the edit stays open, and the field holds only `a`

#### Scenario: The given text is confirmed
- **WHEN** Enter is pressed without typing
- **THEN** the field holds `a` and `x`

#### Scenario: Escape
- **WHEN** Escape is pressed, also after a refusal
- **THEN** the tag is gone, and the field holds only `a`

### Requirement: Data set during an edit is saved
What the app sets on a tag with `getSetTagData()` while the tag is edited, apart from its text, SHALL be kept however the edit ends, in `tagify.value`, in the original field, and on screen where the template shows it and the tag is rendered again (#1786). When the user ends the edit by going to a field inside the tag, that field SHALL keep the focus and its text.

#### Scenario: A field of the tag, after a refusal
- **WHEN** the tag `{ value: 'a', quantity: '3' }` has a field whose number the app saves with `getSetTagData()`, `x` typed after its text is refused, `8` is typed in that field, and the text is corrected to `ay`
- **THEN** the original field holds `{ value: 'ay', quantity: '38' }`

#### Scenario: The typed text is dropped
- **WHEN** the same is done, and instead of the correction Escape is pressed, or the old text is typed again
- **THEN** the tag shows `38`, and the original field holds `{ value: 'a', quantity: '38' }`

#### Scenario: The number was typed before the edit (#1793)
- **WHEN** `8` is typed in that field, the text of the tag is edited to `ay`, and the field is clicked, in normal, mix or select mode
- **THEN** the field has the focus and holds `38`

#### Scenario: The user goes on in that field
- **WHEN** the text is corrected and the field in the tag is clicked, which ends the edit, and `9` is typed there
- **THEN** the field has the focus and holds `389`

#### Scenario: A refused text that is taken back
- **WHEN** with `editTags: { keepInvalid: false }` the app sets `quantity` to `38` while a text is typed that is then refused, in normal or select mode
- **THEN** the tag has its old text and the `quantity` `38`

#### Scenario: The edited duplicate becomes allowed
- **WHEN** the app sets `quantity` on a kept duplicate whose refused edit is open, and the tag it duplicates is removed
- **THEN** the tag is valid, with its text from before the edit and that `quantity`

### Requirement: A refused tag may be marked with several classes
`classNames.tagNotAllowed` SHALL accept several classes separated by spaces, also names that are no valid CSS selector. A refused tag SHALL have all of them, and SHALL behave as with one class: it is not saved, it can become allowed, and then it loses them. A tag that has only some of these classes SHALL count as allowed, and SHALL keep them after an edit.

#### Scenario: The duplicated tag is removed (#1803)
- **WHEN** with `keepInvalidTags: true` and `tagNotAllowed: 'rounded bg-red/50 bold'`, `{ value: 'a', class: 'rounded' }` is added twice, and the × of the first tag is clicked, in normal or mix mode
- **THEN** the second tag is allowed and saved, has the class `rounded`, and has neither `bg-red/50` nor `bold`

#### Scenario: The duplicated tag is edited
- **WHEN** in the same field the first tag is edited to `ab`
- **THEN** both tags are allowed and saved, and both have the class `rounded`

#### Scenario: A refused tag is corrected while its removal waits
- **WHEN** with two classes, the `beforeRemoveTag` hook has not yet answered for a refused tag that is being taken away, and its value is replaced by an allowed one
- **THEN** the tag stays once the hook agrees
