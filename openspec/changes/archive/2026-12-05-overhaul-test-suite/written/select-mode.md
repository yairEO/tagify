# select-mode

select-mode 1.1 | creating it on a field with a value gives the scope its class, one tag, and fires no "change"
select-mode 1.2 | #1147 without a `dropdown` setting, a click opens the list and a click on an item selects it, once
select-mode 1.3 | #1432 a click on ${title} opens the list, without a warning
select-mode 1.4 | reaching the field with Tab focuses its input and opens the list
select-mode 1.5 | #1142 choosing twice in an empty field fires "change" twice, never with an empty value
select-mode 1.6 | a click on the text of the value, then on another item, fires no "edit:…" event, and "change" once
select-mode 1.7 | Enter on the highlighted option selects it, and fires "add" once
select-mode 1.8 | ArrowDown moves the highlight to the next option, and Enter selects it
select-mode 1.9 | Escape closes the list and keeps the value
select-mode 1.10 | text that matches no option becomes the value on
select-mode 1.11 | Enter right after the typing, while the clock stands still, selects the text
select-mode 1.12 | text that matches no option is discarded on
select-mode 1.13 | #903 #390 with `enforceWhitelist`, Tab on text that matches nothing discards it and moves to the next field
select-mode 1.14 | #1437 clicking a field with an empty whitelist throws nothing
select-mode 1.15 | a second click on the empty input, within 500 ms of the focus and after Escape, throws nothing and opens the list again
select-mode 2.1 | with `backspace: "edit"`, Backspace in the empty field while the list is open throws nothing
select-mode 2.2 | #1296 #313 Tab while the list is open moves to the next field and closes the list
select-mode 2.3 | #394 #390 Tab after a selection moves to the next field, which keeps the focus
select-mode 2.4 | #903 with `enforceWhitelist`, Tab after a selection moves to the next field
select-mode 2.5 | Backspace with the list open, after reaching the value with Tab, clears the selection
select-mode 2.6 | deleting the whole text of the value and leaving the field clears the selection
select-mode 2.7 | #1400 #894 Backspace while filtering deletes one character and lists the items again
select-mode 2.8 | #1341 Backspace in the text of the value deletes one character each and filters the list
select-mode 2.9 | #1401 after shortening the value, ArrowDown and Enter select another item
select-mode 2.10 | #1081 emptying the value and choosing another item leaves the field valid
select-mode 2.11 | #1340 a click outside closes the list and keeps the value
select-mode 2.12 | #1056 the selection stays after a click outside
select-mode 2.13 | #561 the window losing and getting back the focus after a selection keeps it, and the list closed
select-mode 2.14 | #775 the list reopened on the value lists every item
select-mode 2.15 | #1192 the selection 0 stays after a click outside, and the field stays valid
select-mode 3.1 | #1001 with `tagTextProp` and `enforceWhitelist`, the tag shows the label and the field keeps the value
select-mode 3.2 | #1080 of two items with the same text, the one clicked is selected, also after the blur
select-mode 3.3 | #786 with `tagTextProp`, the tag shows that property and the field keeps the value
select-mode 3.4 | #866 an item found by typing, beyond the first ones listed, is selected with all its properties
select-mode 3.5 | #1129 with `dropdown.enabled: 2`, the list opens at the second typed character, not on the click
select-mode 3.6 | #958 with `enforceWhitelist`, after removeAllTags() the field can be typed in again
select-mode 3.7 | #911 the X button empties the field and brings back the placeholder
select-mode 3.8 | #1113 a `beforeRemoveTag` hook that rejects keeps the value when the X button is clicked
select-mode 3.9 | #1314 with `editTags: false`, a click on the value opens the list
select-mode 3.10 | with `userInput: false`, nothing can be typed, and an item can still be chosen
select-mode 3.11 | #900 removing the field from the page in a "change" listener throws and logs nothing
select-mode 3.12 | addTags() with several values keeps only the last, and fires "change" once
