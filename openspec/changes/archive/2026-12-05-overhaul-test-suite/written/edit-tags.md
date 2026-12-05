# edit-tags

edit-tags 1.1 | #289 #155 an edit confirmed with Enter gives both update events the new value and the index of the tag
edit-tags 1.2 | an edit ended by a click outside saves the text and fires "edit:beforeUpdate", "edit:updated" and "change" once each
edit-tags 1.3 | Escape restores the text and fires neither
edit-tags 1.4 | an edit confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated", with
edit-tags 1.5 | #1450 a double-click puts only that tag in edit mode, with the focus in its text
edit-tags 1.6 | one click puts the tag in edit mode
edit-tags 1.7 | #381 with `editTags: false` neither a double-click nor a click edits a tag
edit-tags 1.8 | a tag with `editable: false` cannot be edited, and the other tags still can
edit-tags 1.9 | with `editTags: { clicks: 3 }` one click edits nothing and a double-click edits the tag
edit-tags 1.10 | #288 a tag whose text is deleted while editing is removed
edit-tags 1.11 | #691 a tag emptied while editing can be added again, and is not removed later as a duplicate
edit-tags 1.12 | #1035 an edit into a duplicate fires "invalid" and keeps the tag in edit mode
edit-tags 1.13 | #161 with `editTags: { keepInvalid: false }` an edit into a duplicate fires "invalid" and restores the tag
edit-tags 1.14 | an edit into a blacklisted value marks the tag while typing, stays in edit mode on Enter, and Escape restores it
edit-tags 1.15 | with `editTags: { keepInvalid: false }` an edit into a blacklisted value fires "invalid" and restores the tag
edit-tags 2.1 | #972 #839 #196 #1288 a tag can be edited when `maxTags` is reached
edit-tags 2.2 | #1062 #221 #619 an edit that changes only the case is no duplicate
edit-tags 2.3 | #460 a character typed and deleted again while editing leaves the tag valid
edit-tags 2.4 | #746 an edit keeps the other properties of the tag
edit-tags 2.5 | #232 `transformTag` applies to an edited tag
edit-tags 2.6 | #1019 an edit that `transformTag` makes valid leaves a valid tag
edit-tags 2.7 | #1268 a suggestion chosen while editing goes through `transformTag`
edit-tags 2.8 | #987 #926 a suggestion clicked while editing replaces the tag once
edit-tags 2.9 | #503 Enter while editing chooses the highlighted suggestion
edit-tags 2.10 | #617 a click outside while suggestions show saves the typed text and closes the list
edit-tags 2.11 | #850 #816 a kept invalid tag edited into a valid value becomes valid
edit-tags 2.12 | #519 a kept duplicate edited into a new value becomes valid
edit-tags 2.13 | #612 with `trim: false` a space typed at the start of a tag is kept
edit-tags 2.14 | #377 `tagify.value` already holds the new value in "edit:updated"
edit-tags 2.15 | #1367 editTag() puts the tag in edit mode, and the edit is saved with Enter
edit-tags 3.1 | #1149 without an argument edits the last tag, with the caret at the end
edit-tags 3.2 | called while Tagify's input has the focus, puts the caret at the end of the tag
edit-tags 3.3 | #300 a double-click on a tag lets its text be typed in
edit-tags 3.4 | #1282 Escape in the empty tag removes it
edit-tags 3.5 | #1312 a click on the empty tag itself removes it and closes the suggestions
edit-tags 3.6 | #1331 #1329 with `a11y.focusableTags`, Enter on a focused tag edits it
edit-tags 3.7 | #1127 #291 a double-click on the empty input or on the padding of the field edits nothing and logs no error
edit-tags 3.8 | on the only tag, replaces it and fires one "change" and no "edit:…" event
edit-tags 3.9 | on a tag that is being edited, ends the edit and leaves the new data, after
edit-tags 3.10 | removing a tag that makes a kept duplicate valid fires no "edit:…" event
edit-tags 3.11 | "edit:keydown" fires for every key and "edit:input" for every typed character, with the index, the old and the new text
edit-tags 3.12 | an edit into a value outside the whitelist marks the tag, fires "invalid" on Enter and stays in edit mode
edit-tags 3.13 | an edit into another value of the whitelist is saved
edit-tags 3.14 | Backspace in the empty input puts the last tag in edit mode
edit-tags 3.15 | the caret is at the end of the tag that Backspace put in edit mode
edit-tags 4.1 | setTagTextNode() shows the text literally and changes no data, and getTagTextNode() gives the text element
edit-tags 4.2 | the browser's undo while editing restores the text and the validity of the tag
