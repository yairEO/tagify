# mix-mode Specification

## Purpose

Defines how tags are removed from a mix-mode field: by the keyboard, by the × button, and when Tagify takes back a tag it refused; what fires, and what the original field holds afterwards.

## Requirements

### Requirement: Every removed tag fires one remove event
In mix mode, each tag that leaves the field SHALL fire exactly one `remove` event, whether the × button, a method, or the browser's own editing (Backspace, Delete, a deleted selection) removed it (decision 13 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`). When the browser removed the element of a tag of `tagify.value`, `e.detail` SHALL hold the tag's `index` in the value before the removal and its `data`.

#### Scenario: Backspace directly after a tag
- **WHEN** the field holds `hello [[kenny]] and [[stan]] end`, the caret is directly after `kenny`, and Backspace is pressed
- **THEN** `kenny` is no longer a tag, the original field is `hello  and [[{"value":"stan"}]] end`, and one `remove` has fired

#### Scenario: Delete directly before a tag
- **WHEN** the caret is directly before `stan` and Delete is pressed
- **THEN** `stan` is no longer a tag, and one `remove` has fired

#### Scenario: A selection across two tags
- **WHEN** the field holds `one [[a]] two [[b]] three [[c]] four`, the text from inside `one` to inside `three` is selected, and Backspace is pressed
- **THEN** only `c` is left, and `remove` has fired for `a` and then `b`

#### Scenario: A remove listener inserts at the caret (#1366)
- **WHEN** a `remove` listener calls `tagify.injectAtCaret(e.detail.data.value)`, and Backspace removes the tag `Dave` of `some text [[{"value":"Dave"}]] and more`
- **THEN** the input shows `some text Dave and more`, with no tag

#### Scenario: A key pressed while a removed tag is hiding
- **WHEN** `removeTags()` removes the tag `DEF` of `ABC [[DEF]] end`, a key is typed during its 300 ms transition, and another after it
- **THEN** one `remove` has fired

#### Scenario: A key pressed while a refused tag is shown
- **WHEN** a duplicate is refused in a field with `duplicates: false`, a key is typed while the refused tag is shown, and another after it is gone
- **THEN** no `remove` has fired

### Requirement: A kept invalid tag removed by the browser fires remove
In mix mode with `keepInvalidTags`, a kept invalid tag is not in `tagify.value`. When the browser removes it, one `remove` SHALL fire, and `e.detail` SHALL be what its × gives: the `tag` element and its `index`.

#### Scenario: Backspace directly after a tag kept by keepInvalidTags
- **WHEN** `keepInvalidTags` is set, a duplicate `a` is kept as an invalid tag, the caret is at the start of the text after it, and Backspace is pressed
- **THEN** the kept tag is gone, and one `remove` has fired

### Requirement: Deleting next to a tag
In mix mode, a deletion SHALL change only what the user deleted. When it leaves nothing before a tag, it SHALL add no line break (#1751). When it takes the last text after the last tag, that tag SHALL stay in `tagify.value` and in the field (#1752). With nothing but a zero-width space between the caret and the tag after it, Delete SHALL remove that tag and fire one `remove` event; not with `backspace: false`, nor a readonly tag.

#### Scenario: Delete between two tags
- **WHEN** the field holds `[[a]][[b]] z`, the caret is right after `a`, and Delete is pressed
- **THEN** the field holds `a` and ` z` without a line break, and one `remove` event fires, for `b`

#### Scenario: The last text between two tags
- **WHEN** the field holds `[[a]]w[[b]]`, and Delete or Backspace deletes `w`
- **THEN** the field holds `a` and `b` without a line break, and no `remove` event fires

#### Scenario: The last text after the last tag
- **WHEN** the field holds `x [[a]]z`, the caret is right after `a`, and Delete is pressed
- **THEN** the field holds `x ` and `a`, and `tagify.value` holds `a`

### Requirement: Backspace removes a tag that starts a line
In mix mode, Backspace with the caret directly after a tag SHALL remove that tag in every engine, also when the tag is the first thing on its line (#1482).

#### Scenario: A tag on its own line
- **WHEN** `kenny` is chosen from the list, Enter makes a new line, `stan` is chosen from the list, Enter makes a new line, and Backspace is pressed three times
- **THEN** the line break, the space after `stan` and the tag `stan` are gone, `tagify.value` holds `kenny` only, and the original field does not contain `stan`

#### Scenario: A readonly tag at the end
- **WHEN** the field holds `[[b]] and ` and then a readonly tag `sig`, the caret is directly after `b`, and Backspace is pressed
- **THEN** `b` is gone and `sig` stays

#### Scenario: Delete right after a readonly tag
- **WHEN** the field holds a readonly tag `ro`, then ` and `, then the tag `x`, the caret is directly after `ro`, and Delete is pressed
- **THEN** the space after `ro` is gone, and both tags stay

#### Scenario: A tag that is still hiding
- **WHEN** `removeTags()` removes the tag `DEF` of `ABC [[DEF]] end`, and Backspace is pressed with the caret directly after it during its 300 ms transition
- **THEN** one `remove` fires for it, with `index` 0

#### Scenario: A beforeKeyDown hook that answers later
- **WHEN** `hooks.beforeKeyDown` answers 50 ms after each key, the field holds `ABC [[DEF]]` and a no-break space, the caret is after the space, and Backspace is pressed
- **THEN** the space is gone and `DEF` stays: the key acts on what was before the caret when it was pressed

### Requirement: A kept refused tag is checked again when the user deletes another tag
In mix mode with `keepInvalidTags: true`, when a tag is deleted with the keyboard or a cut, or is replaced by what is typed, pasted or added over it, the kept refused tags SHALL be checked again. One that is allowed now SHALL be in `value` and in the original field as a tag, with all its data (#1842). The list of a tag that is being typed SHALL stay as it is.

#### Scenario: Backspace deletes the first of two equal tags
- **WHEN** a field holds the tag `ann` and a kept duplicate of it with the `id` 7, and Backspace is pressed right after the first
- **THEN** the duplicate is no longer marked as refused, and the field holds it as a tag with its `id`

#### Scenario: A paste over the first tag
- **WHEN** the first of the two tags is selected and text is pasted over it
- **THEN** the duplicate is allowed, and the field holds it as a tag with its `id`

### Requirement: A refused tag leaves the original field
In mix mode, a refused tag that Tagify shows for a moment and then removes SHALL also be removed from the original field when it disappears. It fires `invalid` and then `add` (decision 55).

#### Scenario: A duplicate chosen from the list
- **WHEN** the field holds the tag `a`, `duplicates` is `false`, and `a` is chosen from the list again
- **THEN** after the refused tag has disappeared, the original field holds one tag, and `invalid` fired with the message `already exists`

#### Scenario: addTags() with a value outside the whitelist
- **WHEN** `enforceWhitelist` is set and `addTags(['zzz'])` is called
- **THEN** after the refused tag has disappeared, and after a blur, the original field does not contain `zzz`

#### Scenario: A kept invalid tag removed with its × (keepInvalidTags)
- **WHEN** `keepInvalidTags` is set, a duplicate `a` is kept as an invalid tag, and its × is clicked
- **THEN** the original field holds one tag, and one `change` has fired, with that value

### Requirement: A tag starts only where mixTagsAllowedAfter allows it
In mix mode, the pattern character SHALL start a tag only at the start of the text, after a tag or a line break, or after a character that the setting `mixTagsAllowedAfter` matches, when it is typed as when it is pasted with `pasteAsTags` (decision 12 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`). Anywhere else it SHALL be plain text: it opens no list, and the `input` event carries no `prefix`. `mixTagsAllowedAfter: null` SHALL allow every character. When several pattern characters before the caret may start a tag, the last one SHALL count.

#### Scenario: An e-mail address is typed (#1345)
- **WHEN** `mail test@test.com now` is typed
- **THEN** no list opens and no tag is made

#### Scenario: A value after an e-mail address
- **WHEN** `a@b.com @` is typed
- **THEN** the list opens with the whole whitelist

#### Scenario: Two pattern characters
- **WHEN** the pattern is `/@|#/`, `enforceWhitelist` is on, and `@zzz #` is typed
- **THEN** the list opens for `#`, with the whole whitelist

#### Scenario: Between two tags
- **WHEN** the caret is between two adjacent tags and `@` is typed
- **THEN** the list opens

#### Scenario: A letter left before the caret by a removed tag
- **WHEN** the field holds `a[[kenny]]b`, Backspace removes the tag, and `@` is typed
- **THEN** no list opens

#### Scenario: A whitelisted value is pasted after a letter
- **WHEN** `pasteAsTags` is on, the field holds `abc`, and `@kenny` is pasted at its end
- **THEN** the field holds `abc@kenny`, with no tag

#### Scenario: One pasted value after a letter and one after a space
- **WHEN** `pasteAsTags` is on and `a@kenny @stan` is pasted
- **THEN** only `stan` is a tag

### Requirement: Enter breaks the line unless the list can take it
In mix mode, Enter SHALL choose from the suggestions list when a value is being typed and its list is open. While a value is typed it SHALL do nothing when that list is about to be drawn, is loading (`loading(true)`), or is turned off (`dropdown.enabled: false`), which leaves Enter to the program. In every other case it SHALL make exactly one line break at the caret, or in the place of the selected text and tags (#1805), also when `hooks.beforeKeyDown` answers later, and a pattern character typed on the new line SHALL open the list. The line break SHALL go into the field also in a shadow root (#1795). When that hook rejects, or answers once the user went on to another place in the page, Enter SHALL make no line break, there or in the field, and SHALL leave the focus and the caret where they are.

#### Scenario: Nothing matches the typed value
- **WHEN** `enforceWhitelist` is on, `meet @ noon` is typed, then Enter, then `x`
- **THEN** the field holds `meet @ noon`, a line break, and `x`

#### Scenario: The list was closed with Escape
- **WHEN** `hi @ke` is typed, Escape closes the list, and Enter is pressed
- **THEN** a line break follows `hi @ke`, and there is no tag

#### Scenario: A suggestion is highlighted
- **WHEN** the list is open with `kenny` highlighted and Enter is pressed
- **THEN** `kenny` becomes a tag, and there is no line break

#### Scenario: The list is turned off
- **WHEN** `dropdown.enabled` is `false`, `hi @ke` is typed, Enter is pressed, and the program calls `addTags(['kenny'])`
- **THEN** the field holds `hi ` and the tag `kenny`, with no line break

#### Scenario: A hook that answers later
- **WHEN** `hooks.beforeKeyDown` resolves 50 ms after the key, `hi` is typed, and Enter is pressed
- **THEN** the field gets one line break

#### Scenario: The field is in a shadow root
- **WHEN** the field in a shadow root holds `one two`, `x` is typed after `one `, then Enter, then `y`
- **THEN** the field holds `one x`, a line break, and `ytwo`, and nothing is added to the page

#### Scenario: The user clicked another field before the hook answered
- **WHEN** Enter is pressed, another field is clicked, `hooks.beforeKeyDown` resolves, and `y` is typed
- **THEN** the other field holds `y`, and no line break is made

#### Scenario: Text is selected
- **WHEN** the field holds `one two`, `e t` is selected, Enter is pressed, and `y` is typed
- **THEN** the field holds `on`, a line break, and `ywo`

#### Scenario: Ctrl or Cmd is held
- **WHEN** `e t` is selected in `one two`, and Ctrl+Enter or Cmd+Enter is pressed
- **THEN** the selected text stays

#### Scenario: Text is selected only after the key
- **WHEN** Enter is pressed at a caret, `two` is selected, and only then `hooks.beforeKeyDown` resolves
- **THEN** `two` stays, with a line break before it

#### Scenario: A readonly tag is selected with text
- **WHEN** the field holds `one `, a readonly tag and ` two`, the text from after `on` to before `wo` is selected, Enter is pressed, and `y` is typed
- **THEN** the field holds `on`, a line break, `y`, the readonly tag, and `wo`

#### Scenario: The selection ends inside a tag
- **WHEN** the field holds `one [[a]] two`, the mouse selects from after `on` into the tag, and Enter is pressed
- **THEN** the field holds `on`, a line break, the tag `a`, and ` two`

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

### Requirement: The "no match" item makes a tag of the typed mention
In mix mode, choosing the item of `dropdownItemNoMatch` SHALL make a tag of the mention that is being typed, in its place, and SHALL leave the rest of the text as it is. When no mention is being typed it SHALL add nothing (#1741).

#### Scenario: A mention after some text
- **WHEN** `@zzz` is typed after `Hello dear `, and the "no match" item is chosen with a click or Enter
- **THEN** the original field holds `Hello dear [[{"value":"zzz","prefix":"@"}]]`

#### Scenario: No mention
- **WHEN** the app calls `dropdown.show('zzz')`, and the "no match" item is clicked
- **THEN** the text stays as it is, and there is no tag

### Requirement: A value that is no longer typed is forgotten
In mix mode, once typing or deleting leaves the caret where no tag starts, or Enter has broken the line, what was typed before SHALL stay plain text: the `input` event carries no `prefix`, and `addTags()` puts its tag in the field without replacing that text. A caret moved without typing does not end the value.

#### Scenario: The pattern character is deleted
- **WHEN** `hi @` is typed, Backspace deletes the `@`, and `addTags(['stan'])` is called at the caret saved with `setStateSelection()`
- **THEN** the field holds `hi ` and the tag `stan`

#### Scenario: Enter after an unfinished value
- **WHEN** `enforceWhitelist` is on, `@zzz` is typed, Enter is pressed, and `addTags(['stan'])` is called at the caret saved with `setStateSelection()`
- **THEN** the field holds `@zzz`, a line break, and the tag `stan`

### Requirement: A delimiter typed after a value makes it a tag in its place
In mix mode with the setting `delimiters`, a delimiter typed after a value SHALL replace the typed value by its tag, whether or not the list is open. The delimiter SHALL stay as text after the tag, with the caret after it. A delimiter typed right after the pattern character SHALL make no tag.

#### Scenario: The list is open (#1249)
- **WHEN** `delimiters` is `,`, the list is open for `hi @foo`, and `,x` is typed
- **THEN** the field holds `hi `, the tag `foo`, and `,x`

#### Scenario: A space right after the pattern character
- **WHEN** `delimiters` is a space, and `hi @ joe` is typed
- **THEN** the field holds `hi @ joe`, there is no tag, and neither `add` nor `remove` fires

### Requirement: A tag added by a method goes to the caret, or to the end of the text
`addTags()`, `addMixTags()` and `injectAtCaret()` without a range SHALL put the tags at the caret of the focused field, or else at the caret saved last, each only when it is in the input and not in the text of a tag being edited, and SHALL NOT throw. Otherwise they SHALL put the tag at the end of the text, on its line, before the line break that ends the content (decision 47, #709).

#### Scenario: The caret of a focused field
- **WHEN** a field holds `hello world`, the caret is placed after `hello ` without opening the list, `addMixTags(['x'])` is called and `Z` typed
- **THEN** nothing throws, the field is `hello [[{"value":"x"}]] Zworld` (a no-break space after the tag), and `add` fires once

#### Scenario: A field that never had the focus
- **WHEN** a field holds `hello` and `addTags(['x', 'y'])` is called, then `Z` typed
- **THEN** the field is `hello[[{"value":"x"}]] [[{"value":"y"}]] Z`, with no line break before the tags

#### Scenario: The caret moved after an earlier add
- **WHEN** a field holds `hello world`, `addTags(['x'])` is called with the caret after `hello `, then the caret is placed after `wor` and `addTags(['y'])` is called
- **THEN** the field is `hello [[{"value":"x"}]] wor[[{"value":"y"}]] ld`, with a no-break space after each tag

#### Scenario: A tag being edited
- **WHEN** the tag `a` of `hello [[a]] world` is being edited, also after the suggestions were shown for it, and `addTags(['x'])` is called
- **THEN** `x` is a tag of its own in the input, not inside `a`

### Requirement: A Node as `mixMode.insertAfterTag` follows each tag
A Node given as `mixMode.insertAfterTag` SHALL follow each new tag as its own copy (decision 42).

#### Scenario: Two tags
- **WHEN** `insertAfterTag` is the text node `--`, the field holds `hello`, and `addTags(['x', 'y'])` is called
- **THEN** the field is `hello[[{"value":"x"}]]--[[{"value":"y"}]]--`

### Requirement: Each added tag fires one `add` with its element, index and data
In mix mode every added tag SHALL fire `add` once, with `detail.tag` the tag element, `detail.index` its index in `tagify.value` and `detail.data` its data, and no `detail.tags`. `injectAtCaret()` SHALL fire no `add`.

#### Scenario: Two values given to `addTags()`
- **WHEN** `addTags(['x', 'y'])` is called on a field that never had the focus
- **THEN** `add` fires twice: for `x` with index 0 and for `y` with index 1, each with its element

#### Scenario: A suggestion chosen with a click
- **WHEN** `@ra` is typed and the suggestion `randy` is clicked
- **THEN** `add` fires once with the element of `randy`, index 0 and its data

### Requirement: `parseMixTags()` replaces the content and its tags
`parseMixTags()` SHALL replace the tags of the field with those of the text, keep a tag that ends the text, and fire no `add`, `remove` or `change`.

#### Scenario: A field with other tags
- **WHEN** a field holds `old [[x]] text` and `parseMixTags('new [[{"value":"a"}]] text')` is called
- **THEN** the tags are `a` alone, in the input, `tagify.value` and the field, and no event fires

#### Scenario: The same text again, with duplicates allowed
- **WHEN** a field with `duplicates: true` holds `[[a]] and [[b]]` and `parseMixTags()` gets the same text
- **THEN** the tags are `a` and `b`, once each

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

### Requirement: A tag stays in the field until its removal is agreed
In mix mode, a tag that `removeTags()` was asked to remove SHALL stay in the original field until the `beforeRemoveTag` hook resolves, whatever updates the field meanwhile, and SHALL stay there when the hook rejects. A refused tag without `keepInvalidTags` SHALL be left out of the field, whatever the hook answers, until an edit makes it valid. A tag emptied while it was edited SHALL stay in the field with its old value, as any other tag (#1628).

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
- **THEN** the original field still holds the tag with its old value

### Requirement: Pasted mentions respect maxTags
In mix mode with `pasteAsTags`, a pasted mention SHALL become a tag only while the field holds fewer than `maxTags` tags. Selected tags that the paste replaces SHALL not count. A mention beyond the limit SHALL stay in the field as it was pasted, and SHALL fire `invalid` with its `data` and the `message` "number of tags exceeded", unless `skipInvalid` is on.

#### Scenario: A mention pasted into a full field (#1619)
- **WHEN** `maxTags` is `1`, the field holds the tag `aa`, and `hi @bb ` is pasted at its end
- **THEN** the only tag is `aa`, the text `hi @bb ` follows it, and `invalid` has fired once, for `bb`

#### Scenario: More mentions than the limit in one paste (#1619)
- **WHEN** `maxTags` is `1` and `@aa @BB @cc ` is pasted into an empty field
- **THEN** the only tag is `aa`, the text ` @BB @cc ` follows it, and `invalid` has fired for `bb` and for `cc`

#### Scenario: A mention replaces the selected tag
- **WHEN** `maxTags` is `1`, the field holds only the tag `aa`, everything is selected, and `@bb ` is pasted
- **THEN** the only tag is `bb`, and no `invalid` has fired

#### Scenario: A part of a tag is selected
- **WHEN** `maxTags` is `1`, the selection starts in the text before the tag `aa` and ends inside it, and `@bb ` is pasted
- **THEN** the only tag is `aa`, `@bb` stays text, and `invalid` has fired for `bb`

#### Scenario: A tag in its source form
- **WHEN** `maxTags` is `1`, the field holds the tag `aa`, and `[[bb]] ` is pasted at its end
- **THEN** the only tag is `aa`, and the text `[[bb]] ` follows it

#### Scenario: With skipInvalid
- **WHEN** `skipInvalid` is on, `maxTags` is `1`, the field holds the tag `aa`, and `@bb ` is pasted at its end
- **THEN** the only tag is `aa`, the text `@bb ` follows it, and no `invalid` has fired

### Requirement: Pasted mentions are compared with the tags that stay
Whether two values are the same SHALL follow `dropdown.caseSensitive`, also when a mix-mode value is loaded. In mix mode with `pasteAsTags` and duplicates not allowed, a pasted mention SHALL become a tag only when no tag of the field, and no tag before it in the same paste, has its value. Selected tags that the paste replaces SHALL not count. A refused mention SHALL stay in the field as it was pasted.

#### Scenario: A mention repeated in one paste (#1629)
- **WHEN** `@aa @AA ` is pasted into an empty field
- **THEN** the only tag is `aa`, the text ` @AA ` follows it, and no `invalid` has fired

#### Scenario: A mention pasted over the same selected tag (#1630)
- **WHEN** the field holds `x [[aa]] y`, everything is selected, and `x @aa y` is pasted
- **THEN** the only tag is `aa`, between `x ` and ` y`

#### Scenario: The data of the whitelist item holds nested arrays
- **WHEN** the whitelist item is `{ value: 'dd', area: [[0, 0], [5, 5]] }` and `@dd ` is pasted
- **THEN** the only tag is `dd`, with that `area`

#### Scenario: An error while the paste is read
- **WHEN** everything is selected in a field with the tag `aa`, and `transformTag` throws for the second of two pasted mentions
- **THEN** the field and `tagify.value` are as before the paste

#### Scenario: A source form takes the last room
- **WHEN** `maxTags` is `2`, the field holds the tag `aa`, and `[[bb]] @cc ` is pasted at its end
- **THEN** the tags are `aa` and `bb`, the text ` @cc ` follows them, and `invalid` has fired for `cc`

#### Scenario: Values that differ only in case
- **WHEN** `dropdown.caseSensitive` is `true` and `[[{"value":"a"}]] and [[{"value":"A"}]]` is loaded
- **THEN** the tags are `a` and `A`

### Requirement: The text after a mix-mode tag is kept
In mix mode, the text after a tag SHALL be kept when it holds the end of a source form (`]]`), both when a value is loaded and when text is pasted with `pasteAsTags`.

#### Scenario: Pasted
- **WHEN** `@aa b]] c` is pasted into an empty field
- **THEN** the tag `aa` is followed by the text ` b]] c`

#### Scenario: Loaded
- **WHEN** `parseMixTags()` gets `[[{"value":"b"}]] three]] four`
- **THEN** the field holds the same text

### Requirement: A saved tag is loaded with its data
In mix mode, a tag that Tagify wrote in the field SHALL be loaded with the same data, also when its JSON holds the interpolators, or when one character of an interpolator stands right before or after it. The same SHALL hold for its source form pasted with `pasteAsTags`, when its data holds no whitelisted mention. After 100 broken tags (`[[{` that starts no saved tag), the rest of a text MAY be split at every interpolator.

#### Scenario: Nested arrays (#1646)
- **WHEN** `x [[{"value":"bb","area":[[0,0],[5,5]]}]] y` is loaded
- **THEN** the only tag is `bb`, with that `area`, and the field holds the same text

#### Scenario: A tag between brackets
- **WHEN** `x [[[{"value":"aa"}]]] y` is loaded
- **THEN** the only tag is `aa`, between `x [` and `] y`

#### Scenario: Braces as interpolators
- **WHEN** `mixTagsInterpolator` is `['{{', '}}']` and `{{{"value":"aa"}}} x` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text

#### Scenario: An unfinished tag before a tag
- **WHEN** `[[{"value":"aa"} x [[{"value":"bb"}]] y` is loaded
- **THEN** the only tag is `bb`, and the text before it is kept

#### Scenario: Pasted
- **WHEN** `x [[{"value":"bb","area":[[0,0],[5,5]]}]] y` is pasted with `pasteAsTags`
- **THEN** the only tag is `bb`, with that `area`

### Requirement: What is no tag data between the interpolators is the text of a tag
In mix mode, what stands between the interpolators SHALL be the data of a tag only when it is a JSON object. Anything else, other JSON (`null`, a boolean, a number, a string or an array) included, SHALL be the text of the tag, whole, also when it holds a delimiter, when it is loaded and when it is pasted with `pasteAsTags`. When nothing or only white space stands there, it SHALL make no tag, and SHALL stay in the text with its interpolators.

#### Scenario: Loaded (#1657)
- **WHEN** `a [[null]] [[true]] [["homer"]] [[1]] b` is loaded
- **THEN** nothing throws, and the tags are `null`, `true`, `"homer"` (with its quotes) and `1`

#### Scenario: The text is in the whitelist
- **WHEN** the whitelist is `[{ value: 'null', id: 7 }]` and `[[null]]` is loaded
- **THEN** the tag has that `id`

#### Scenario: Pasted
- **WHEN** `x [[null]] y` is pasted with `pasteAsTags`
- **THEN** the only tag is `null`

#### Scenario: Text that holds a delimiter
- **WHEN** the settings are `delimiters: ','` and `mixTagsInterpolator: ['{{', '}}']`, and `{{[1,2]}} {{a, b}} c` is loaded
- **THEN** the tags are `[1,2]` and `a, b`

#### Scenario: Nothing between the interpolators
- **WHEN** `array[[]] [[{"value":"aa"}]] [[ ]] y` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text

### Requirement: An interpolator that belongs to no tag stays text
In mix mode, a `]]` before the first tag, and a `[[` that starts no tag, also one with nothing after it, SHALL stay in the text as they are, when a value is loaded and when text is pasted with `pasteAsTags`.

#### Scenario: The end of a tag before the first tag (#1654)
- **WHEN** `see array[0]] here [[{"value":"aa"}]] y` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text

#### Scenario: The start of a tag with nothing after it (#1647)
- **WHEN** `x [[[[{"value":"aa"}]] array[[` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text

#### Scenario: Pasted
- **WHEN** `@aa array[[` is pasted with `pasteAsTags`, and `aa` is in the whitelist
- **THEN** the tag `aa` is followed by the text ` array[[`

### Requirement: Every edit of the text is saved
In mix mode, the original field SHALL hold every edit the user makes in the text, without waiting for another key, also when the field holds `maxTags` tags, and also the line break of Enter (#1664). By default `change` SHALL fire on the blur. The text typed in a tag SHALL be saved when the edit is confirmed, and not when Escape ends it.

#### Scenario: Text typed once `maxTags` is reached
- **WHEN** a field with `maxTags: 1` holds the tag `a` and the text ` w`, and `Y` is typed before the `w`
- **THEN** the original field holds the tag `a` and ` Yw`, and one `change` fires on the blur

#### Scenario: Enter
- **WHEN** Enter is pressed before the `w` of the text ` w`, and no other key
- **THEN** the original field holds a line break before the `w`, and one `change` fires on the blur

#### Scenario: An edit that is dropped
- **WHEN** `Q` is typed in the tag `a`, and Escape is pressed
- **THEN** the original field holds the tag `a`, and no `change` with the typed text fires

### Requirement: Paste and undo in a form field inside a tag are for that field
In mix mode, a paste in an `<input>` or `<textarea>` inside a tag (a custom template) SHALL go into that field, without `beforePaste` and without a `paste` event. Undo and redo SHALL work on what the user did in that field, and SHALL NOT bring back a step of the text from before Tagify changed that text (#1672). The same SHALL hold for such a field, or an editable element, in the open shadow root of a web component inside a tag (#1679), or of a tag that is itself a web component (#1758).

#### Scenario: Paste
- **WHEN** `12` is cut and pasted in an `<input>` inside a tag
- **THEN** the `<input>` holds `12` and keeps the focus, the text and the tags do not change, and no `paste` fires

#### Scenario: Undo stops at a change of Tagify's
- **WHEN** ` hi ` and `@k` are typed, the suggestion `kenny` is chosen, `12` is typed in an `<input>` inside its tag, and undo is pressed several times
- **THEN** the `<input>` is empty, and the text still holds ` hi ` and the tag

#### Scenario: A checkbox inside a tag
- **WHEN** in the same field a checkbox inside the tag is clicked, and undo is pressed
- **THEN** the text still holds ` hi ` and the tag

#### Scenario: Paste in a web component
- **WHEN** `12` is cut and pasted in an `<input>`, or an element with `contenteditable`, in the open shadow root of a web component inside a tag
- **THEN** that element holds `12` and keeps the focus, the text and the tags do not change, and no `paste` fires

### Requirement: Backspace edits the tag right before the caret
In mix mode with `backspace: 'edit'`, Backspace SHALL edit the tag right before the caret, and no other (#1687). With no tag there, with a readonly one, or with text selected, it SHALL edit nothing and act as with `backspace: true`. After a tag with `editable: false` it SHALL change nothing. Delete SHALL edit no tag.

#### Scenario: Right after an edit
- **WHEN** the field holds `[[a]] w [[b]] z`, `a` is edited to `ac` and confirmed with Enter, and Backspace is pressed
- **THEN** the tag `ac` is edited, with the caret at its end

#### Scenario: Delete after a tag
- **WHEN** the caret is right after `a`, and Delete is pressed
- **THEN** the space after `a` is deleted, and no edit starts

#### Scenario: No tag before the caret
- **WHEN** the caret is at the end of the text, and Backspace is pressed
- **THEN** the last character is deleted, and no edit starts

#### Scenario: Selected text after a tag
- **WHEN** the two characters right after `a` are selected, and Backspace is pressed
- **THEN** they are deleted, and no edit starts

#### Scenario: A readonly tag
- **WHEN** the caret is right after a readonly tag, and Backspace is pressed
- **THEN** the tag stays, and no edit starts

#### Scenario: A late hook
- **WHEN** the caret is after the space that follows a tag, Backspace is pressed, and the `beforeKeyDown` hook resolves after the space is deleted
- **THEN** no edit starts

#### Scenario: The caret at the end of the field
- **WHEN** the field ends with a tag, `setRangeAtStartEnd(false, tagify.DOM.input)` puts the caret at its end, and Backspace is pressed
- **THEN** that tag is edited

#### Scenario: In a shadow root
- **WHEN** the field is in a shadow root, and Backspace is pressed right after an edit of the first of two tags
- **THEN** the first tag is edited

### Requirement: Backspace in Chrome on Android deletes one thing
In mix mode in Chrome on Android, one Backspace SHALL delete one character or one tag, whether or not the keyboard reports which key was pressed (#1692). When Chrome deletes nothing right after a tag, Tagify SHALL do what the `backspace` setting says with that tag (#628).

#### Scenario: The character after a tag
- **WHEN** the field holds `z [[a]][[b]]x w`, and Backspace is pressed after `x`
- **THEN** only `x` is deleted, both tags stay, and with `backspace: 'edit'` no edit starts

#### Scenario: Right after a tag
- **WHEN** the field holds `z [[a]]x`, and Backspace is pressed right after `a`
- **THEN** the text is `z x`, and one `remove` fires

#### Scenario: Chrome deletes nothing
- **WHEN** Backspace is pressed right after a tag, and the input does not change
- **THEN** Tagify removes the tag with one `remove` and puts the caret in its place; with `backspace: 'edit'` it opens the tag; with `backspace: false`, and for a readonly tag, the tag stays

#### Scenario: Chrome deletes nothing, and `beforeRemoveTag` keeps the tag
- **WHEN** the same happens, and the hook opens a dialog and rejects once it is answered
- **THEN** the dialog keeps the focus, and the tag stays

#### Scenario: A program deletes the character
- **WHEN** `x` is typed right after a tag, and `document.execCommand('delete')` deletes it, which fires no `beforeinput`
- **THEN** the tag stays

### Requirement: A pasted mention respects the case of the whitelist text
In mix mode with `pasteAsTags` and `dropdown.caseSensitive` enabled, a pasted mention SHALL match only whitelist text of the same case.

#### Scenario: Two entries differ only in case
- **WHEN** the whitelist is `[{ value: 'aa', id: 1 }, { value: 'AA', id: 2 }]` and the user pastes `@AA `
- **THEN** the tag has value `AA` and id `2`

#### Scenario: The only entry differs in case
- **WHEN** the whitelist contains only `aa` and the user pastes `@AA `
- **THEN** the text `@AA` remains in the field and no tag is added

### Requirement: Typing goes on after an inserted tag
In mix mode, text typed after a mention was pasted with `pasteAsTags`, or after `addTags()`, `addMixTags()` or `injectAtCaret()` put the caret after what they inserted, SHALL go right after it, on the same line, in the page and in the original field, wherever in the field it was inserted (#1723).

#### Scenario: A mention pasted into an empty field
- **WHEN** `pasteAsTags` is on, `@aa` is pasted into an empty field, and `Z` is typed
- **THEN** the field is the tag `aa` and then `Z`, on one line

#### Scenario: A mention pasted right before another tag
- **WHEN** the field starts with the tag `cc`, `@aa` is pasted before it, and `Z` is typed
- **THEN** `Z` is between `aa` and `cc`

#### Scenario: A mention pasted before the text of a new line
- **WHEN** Enter breaks the line before `yo`, `@aa` is pasted there, and `Z` is typed
- **THEN** the new line is the tag `aa` and then `Zyo`

#### Scenario: `addTags()` on an empty field without the focus
- **WHEN** `insertAfterTag` is empty, `addTags(['x'])` is called on an empty field that never had the focus, and `Z` is typed
- **THEN** the field is the tag `x` and then `Z`, on one line

### Requirement: Text typed before a tag that starts a line stays on that line
In mix mode, text typed right before a tag that is the first thing on its line SHALL go on that line, before the tag, and the line break SHALL stay: in a loaded value, after Enter, after a pasted line break, and before a tag chosen from the list there (#1809). Loading a value while the field has the focus SHALL leave the caret at the start of the text.

#### Scenario: A loaded value
- **WHEN** the field holds `one`, a line break, `[[a]] two`, the caret is right before the tag, and `y` is typed
- **THEN** the field holds `one`, a line break, `y`, the tag `a`, and ` two`

#### Scenario: Enter before a tag
- **WHEN** the field holds `one [[a]] two`, the caret is right before the tag, Enter is pressed, and `y` is typed
- **THEN** the field holds `one `, a line break, `y`, the tag `a`, and ` two`

#### Scenario: Backspace right after that Enter
- **WHEN** Enter is pressed right before the tag of `one [[a]] two`, and then Backspace
- **THEN** the field holds `one [[a]] two` again

#### Scenario: A pasted line break
- **WHEN** `x` and a line break are pasted right before the tag of `one [[a]] two`, and `y` is typed
- **THEN** the field holds `one x`, a line break, `y`, the tag `a`, and ` two`

#### Scenario: A tag chosen from the list on a loaded line
- **WHEN** the field holds `one` and a line break, `@` is typed on the second line, `a` is chosen, and `y` is typed right before the tag
- **THEN** the field holds `one`, a line break, `y`, and the tag `a`

#### Scenario: A value loaded while the field has the focus
- **WHEN** the field has the focus, `loadOriginalValues()` loads `one`, a line break, `[[a]] two`, and `y` is typed
- **THEN** the field starts with `yone`

### Requirement: injectAtCaret keeps the content of a div around a tag
`injectAtCaret()` with a `<div>` that holds a tag as a direct child SHALL put its text and its tags in the field, without the `<div>`, and without a `<br>` that ends it. The page and the original field SHALL agree, and text typed next SHALL go right after them (#1732).

#### Scenario: A div that ends with a tag
- **WHEN** a `<div>` with `text ` and the tag `x` is injected at the end of `hi `, and `Z` is typed
- **THEN** the field is `hi `, a line break, `text `, the tag `x` and `Z`

#### Scenario: Into an empty field
- **WHEN** the same `<div>` is injected into an empty field
- **THEN** the field is `text ` and the tag `x`, without a line break before them and without an error

### Requirement: Delete near a readonly tag
In mix mode, Delete SHALL delete the character after the caret, and leave the caret in its place, wherever the readonly tags of the field are (#1690). Right before a readonly tag it SHALL change nothing. With `backspace: false`, Delete right after a tag changes nothing either.

#### Scenario: Right after a tag, with a readonly tag later
- **WHEN** the field holds `x [[a]] w ` and then a readonly tag `ro`, the caret is right after `a`, and Delete is pressed
- **THEN** the space after `a` is gone, and typed text lands right after `a`

#### Scenario: Right after the last tag, a readonly one
- **WHEN** the field holds `x `, a readonly tag `ro` and ` z`, the caret is right after `ro`, and Delete is pressed
- **THEN** the space after `ro` is gone, and typed text lands right after `ro`

#### Scenario: Right before a readonly tag
- **WHEN** the caret is right before a readonly tag, also in a shadow root, and Delete is pressed
- **THEN** nothing changes, and the tag is the same element

### Requirement: Readonly tags in deleted text
In mix mode, a readonly tag SHALL stay in the field and in `value`, at the place of the deletion, when selected text that holds it is deleted, cut or typed over, also when the field is in a shadow root (#1753). It is the same element, unless a program deleted it without a `beforeinput` event, and it fires no `remove`. This holds for each of several readonly tags with the same value, which `duplicates: true` allows (#1779). The caret is then right before the tag: typing the pattern there SHALL open the list (in a shadow root, in Chromium and WebKit, it opens none anywhere in the field: #1780), Backspace SHALL delete the text before the tag, and undo SHALL NOT add the tag twice (#1760).

#### Scenario: The whole field in a shadow root
- **WHEN** a field in a shadow root holds `x [[a]] `, a readonly tag `ro` and ` z`, everything is selected, and Backspace or Delete is pressed
- **THEN** the field and `value` hold `ro` alone, and `remove` fires for `a` alone

#### Scenario: A part of the text in a shadow root
- **WHEN** a field in a shadow root holds `x `, a readonly tag `ro` and ` z`, the two spaces and the tag are selected, and Backspace is pressed
- **THEN** the field is `x`, `ro` and `z`
- **AND** after a character is typed and undo is pressed twice, `ro` is there once

#### Scenario: Typing the pattern after the deletion
- **WHEN** a field in a page holds `x `, a readonly tag `ro` and ` z`, everything is selected, Backspace or Delete is pressed, and `@k` is typed
- **THEN** the list opens, and the field holds `@k` and then `ro`

#### Scenario: Backspace again
- **WHEN** the field holds `xy `, a readonly tag `ro` and ` z`, the two spaces and the tag are selected, and Backspace is pressed twice
- **THEN** the field is `x`, `ro` and `z`

#### Scenario: Undo of text typed over a readonly tag
- **WHEN** everything in a field with a readonly tag `ro` is selected, `q` and `w` are typed, and undo is pressed
- **THEN** `qw` is no longer in the field, and `ro` is there once, as the same element

#### Scenario: A line made with Enter
- **WHEN** Enter splits `ab ` and a readonly tag `ro` after `a`, the second line is selected, Backspace is pressed, and `q` is typed
- **THEN** `q` is on the second line, before `ro`

#### Scenario: One of two equal readonly tags
- **WHEN** a field with `duplicates: true` holds `x `, a readonly tag `ro`, ` y `, another readonly tag `ro` and ` z`, the space before the second tag is selected together with that tag, and Backspace is pressed
- **THEN** the field holds `x `, `ro`, ` y`, `ro` and ` z`, and no `remove` fires
- **AND** the same happens when the field was loaded from `x [[ro]] y [[ro]] z` and `ro` is a readonly item of the whitelist

### Requirement: A deletion of tags asks the hook first
In mix mode, when the program gives a `beforeRemoveTag` hook, a key or a cut that would delete tags, Enter over a selection included (#1805), SHALL ask it once, with all those tags except readonly ones and tags already being removed (#1766). When the hook rejects, nothing SHALL be deleted. When it resolves, the deletion SHALL happen, and undo SHALL bring the tags back if the user did nothing in between. An answer that comes after the user went on SHALL NOT move the caret or the focus, nor delete text typed meanwhile, and then Enter SHALL make no line break.

#### Scenario: Delete before a tag, and the hook rejects
- **WHEN** the field holds `x [[a]] z`, the caret is right before `a`, Delete is pressed, and the hook rejects
- **THEN** the hook was asked once, and the field and `tagify.value` still hold `a`

#### Scenario: A cut selection with two tags
- **WHEN** the field holds `x [[a]] y [[b]] z`, the text from after `x` to before `z` is cut, and the hook resolves
- **THEN** the hook was asked once, with `a` and `b`, the field holds `xz`, and two `remove` events fire

#### Scenario: Text typed before the answer
- **WHEN** Delete is pressed right before `a`, `q` is typed, and only then the hook resolves
- **THEN** `a` is gone, and `q` stays

#### Scenario: Enter over a selection with tags
- **WHEN** the field holds `x [[a]] y [[b]] z`, the text from after `x` to before `z` is selected, and Enter is pressed
- **THEN** the hook is asked once, with `a` and `b`; when it resolves, the field holds `x`, a line break, and `z`; when it rejects, nothing changes

#### Scenario: A dialog answers for Enter
- **WHEN** Enter is pressed over a selection with a tag, a button takes the focus, and the hook resolves
- **THEN** the selected text and tags are gone, without a line break, and the button still has the focus

#### Scenario: Text typed over the selection before the answer for Enter
- **WHEN** Enter is pressed over a selection with a tag, `q` is typed, and only then the hook resolves
- **THEN** `q` is in the place of the selection, and there is no line break

### Requirement: A field with nothing visible left is empty
In mix mode, when everything in the field was deleted, the original field SHALL hold an empty string, and Tagify's element SHALL have the class `tagify--empty`, so that the placeholder shows after the blur (#1767).

#### Scenario: The only tag is removed
- **WHEN** the field holds only `[[a]]`, and Backspace right after it, or Delete before it, removes it
- **THEN** the original field holds an empty string, and the placeholder shows once the field loses the focus

### Requirement: The caret stays where it is when a tag is removed
In mix mode, when a tag is removed, the caret or the selected text SHALL stay at the same characters (#1776).

#### Scenario: The caret in the text after the tag
- **WHEN** the field holds `x [[a]] zabcdef [[b]] w`, the caret is after `za`, `removeTags('a')` is called, and `Q` is typed
- **THEN** the field holds `x  zaQbcdef [[b]] w`

#### Scenario: Text selected around the tag
- **WHEN** the text from after `x` to after `za` is selected, `removeTags('a')` is called, and `Q` is typed
- **THEN** only the selected text is replaced: the field holds `xQbcdef [[b]] w`

#### Scenario: Typing after Backspace removed a tag
- **WHEN** the field holds `x [[a]] z`, Backspace is pressed right after the tag, and `Q` is typed
- **THEN** the field holds `x Q z`

### Requirement: Typing a tag works in a shadow root
In mix mode, with the field in a shadow root, typing the pattern SHALL open the list, and a chosen suggestion or a typed delimiter SHALL put the tag in the place of the typed text, as in a page. A tag added by a method SHALL go to the caret (#1780).

#### Scenario: A suggestion is chosen
- **WHEN** the field in a shadow root holds `one two`, `@k` is typed after `one `, and `kenny` is chosen with Enter or a click
- **THEN** the field holds `one `, the tag `kenny`, and `two`

#### Scenario: A delimiter is typed
- **WHEN** `delimiters` is `,` and `@foo,` is typed after `one `
- **THEN** the field holds `one `, the tag `foo`, and `,two`

#### Scenario: The field is clicked
- **WHEN** the field is clicked, `@k` typed, and ArrowDown and Enter pressed
- **THEN** the second suggestion is the tag

#### Scenario: The list is closed
- **WHEN** `@ke` is typed after `one ` and the list is turned off, or was closed with Escape, and `addTags(['kenny'])` is called
- **THEN** the field holds `one `, the tag `kenny`, and `two`

#### Scenario: Tags are added at two places
- **WHEN** `addTags(['a'])` is called with the caret at the end, then the caret is placed after `one ` and `addTags(['b'])` is called
- **THEN** `b` is after `one `, and `a` after `two`

### Requirement: Escape closes the list for one value only
In mix mode, after Escape closed the list of a typed value, the list SHALL stay closed while that value is typed on, and SHALL open for another value, also one that starts with the same letter.

#### Scenario: Another value with the same first letter
- **WHEN** Escape closes the list of `hi @ke`, and ` and @ke` is inserted
- **THEN** the list opens

### Requirement: addTags replaces the value typed last
In mix mode, while the caret is in the value being typed or right after it, `addTags()` and `addMixTags()` SHALL put the tag in the place of the whole value, whether or not the list is open. The caret is that of the focused field, or the one saved when the focus left it, also when the end of the value is selected (#1780: also in a shadow root). Once the caret is elsewhere in the field, or back inside a value with a space, they SHALL put the tag at the caret and leave the value as text, which ends it until the user types on in it. A suggestion picked from the list SHALL replace its value wherever the caret is.

#### Scenario: Typed after the field got the focus again
- **WHEN** `dropdown.enabled` is `false`, the field loses the focus and gets it again, ` @ke` is typed after `one`, and `addTags(['kenny'])` is called
- **THEN** the field holds `one ` and the tag `kenny`

#### Scenario: A button clicked right after the typing
- **WHEN** `hi @ke` is typed, and a click on a button of the page calls `addMixTags([{ value: 'stan' }])`
- **THEN** the field holds `hi ` and the tag `stan`

#### Scenario: The caret is inside the value
- **WHEN** `hi @ke` is typed, the caret is moved to before the `e`, the field loses the focus, and `addMixTags([{ value: 'stan' }])` is called
- **THEN** the field holds `hi ` and the tag `stan`

#### Scenario: The caret left the value
- **WHEN** `hi @ke` is typed, the caret is moved to before the `@`, and `addMixTags([{ value: 'stan' }])` is called, with the focus in the field or after it was lost
- **THEN** the field holds `hi `, the tag `stan` and the text `@ke`, and `add` fires once

#### Scenario: The user goes back to the value
- **WHEN** after that the caret is put after `@ke` and `n` is typed
- **THEN** the list opens for `ken`

#### Scenario: A sentence after the pattern character
- **WHEN** `hi @all, see you at noon` is typed, the caret is moved to after `see `, and a button calls `addMixTags([{ value: 'stan' }])`
- **THEN** the tag `stan` is between `see ` and `you`, and all the text is still there

#### Scenario: The same value twice
- **WHEN** `hi @ke @ke` is typed, the caret is put right after the first one, and a button calls `addMixTags([{ value: 'stan' }])`
- **THEN** the field holds `hi @ke`, the tag `stan` and ` @ke`

#### Scenario: Enter after the tag
- **WHEN** `hi @ke` is typed, the caret is moved to before the `@`, `addMixTags([{ value: 'stan' }])` is called, and Enter is pressed
- **THEN** there is a line break between the tag and `@ke`

### Requirement: Backspace after a paste before a tag deletes the pasted text
In mix mode, Backspace in the input with the caret right after a text and right before a tag SHALL delete the last character of the text and leave the tag, whatever the `backspace` setting says (#1828). When a tag, or a field inside one, has the focus, the key SHALL stay with it.

#### Scenario: Text is pasted right before a tag
- **WHEN** the field holds `one `, a tag and ` two`, `new` is pasted right before the tag, and Backspace is pressed
- **THEN** the field holds `one ne`, the tag and ` two`

#### Scenario: With `backspace: false`
- **WHEN** the same is done with `backspace: false`
- **THEN** the field holds the same

### Requirement: `backspace: false` keeps tags, not text
In mix mode with `backspace: false`, Backspace and Delete with the caret in a text SHALL delete the character before or after it, and SHALL leave a tag right before or after the caret, also when the field is in a shadow root (#1831). Delete right after a tag, or at the end of a text node, changes nothing.

#### Scenario: In a text in a shadow root
- **WHEN** a field in a shadow root, with `backspace: false`, holds `one`, `xy` is typed after it and Backspace is pressed
- **THEN** the field holds `onex`

#### Scenario: Next to a tag in a shadow root
- **WHEN** that field holds `one `, a tag and ` two`, and Backspace is pressed right after the tag, or Delete right before it
- **THEN** nothing changes

### Requirement: `loadOriginalValues()` takes an array
In mix mode, `loadOriginalValues()` with an array SHALL replace the content with one tag for each item that is not empty, with no text between them, and SHALL fire no `change`. A string SHALL get the data of its whitelist item, and an object SHALL keep its data. An item that is refused SHALL stay as text (#1817).

#### Scenario: Strings, one of them already in the field
- **WHEN** a field with the whitelist `[{ value: 'a', id: 1 }]` holds `old [[a]] text` and `loadOriginalValues(['a', 'z[0]'])` is called
- **THEN** the content is the tags `a`, with `id: 1`, and `z[0]`

#### Scenario: An empty array
- **WHEN** a field holds `old [[x]] text` and `loadOriginalValues([])` is called
- **THEN** the field is empty

### Requirement: A refused tag is saved as plain text
In mix mode, a tag that is shown as refused SHALL be written to the original field as plain text, its `prefix` followed by its text, and not as a tag (#1682). Once it becomes allowed it SHALL be written as a tag, with its data. While the refused edit of an allowed tag is still open, the field SHALL hold that tag as it was before the edit. An allowed tag SHALL be written as a tag, also when its own `class` is that of a refused one.

#### Scenario: A reload
- **WHEN** a field with `blacklist: ['bad']` and `keepInvalidTags: true` holds `Ask `, `@bad` is typed and chosen, and the value of the field is loaded again
- **THEN** the field holds `Ask @bad`, that text is shown, and there is no tag

#### Scenario: A kept duplicate whose first tag is removed
- **WHEN** a field with `keepInvalidTags: true` holds the tag `a` and a kept duplicate of it, and the first is removed
- **THEN** the field holds the duplicate as a tag, with all its data

#### Scenario: A refusal by the app
- **WHEN** the app refuses the tag `ann`, whose `prefix` is `@`, by `__isValid` set to a reason through `replaceTag()`
- **THEN** the field holds `@ann` as text

### Requirement: The saved text ends where the user's text ends
In mix mode, the original field SHALL hold no line break at its end that Tagify put there (#1471). Loading a saved text and changing it again SHALL add no empty line. When the saved text is again what it was at the load or at the last `change`, `change` SHALL NOT fire, unless undo brought tags back: that fires no `add`, and a page that keeps its own list reads `change`.

#### Scenario: Typed text
- **WHEN** the field holds `abc`, and `d` is typed at its end
- **THEN** the original field holds `abcd`

#### Scenario: Enter at the end
- **WHEN** the field holds `abc`, and Enter is pressed at its end
- **THEN** the original field holds `abc` and one line break

#### Scenario: Saved and loaded again
- **WHEN** a field that holds `hi ` and a tag is loaded from its own value and its tag is replaced, twice
- **THEN** the original field holds `hi ` and the last tag, without a line break

#### Scenario: Text deleted again
- **WHEN** `d` is typed in a field and deleted, and the field loses the focus
- **THEN** no `change` fires

#### Scenario: Tags that undo brought back
- **WHEN** all of a field with tags is deleted, undo brings it back, and the field loses the focus
- **THEN** `change` fires once, with the text that was there before

### Requirement: Zero-width spaces alone are no change
In mix mode, `change` SHALL NOT fire when the saved text differs only by zero-width spaces from what it was at the load or at the last `change`, unless undo brought tags back. This SHALL NOT change what is saved: the zero-width spaces stay in the original field.

#### Scenario: A letter typed and deleted
- **WHEN** a field where a tag comes first, starts a line or follows another tag gets a letter that is deleted again, and loses the focus
- **THEN** no `change` fires

#### Scenario: Text before a tag typed again
- **WHEN** the field holds `h ` and a tag, `h ` is deleted and typed again, and the field loses the focus
- **THEN** no `change` fires

#### Scenario: Another text
- **WHEN** a letter is typed in such a field and stays, and the field loses the focus
- **THEN** `change` fires once, with the saved text
