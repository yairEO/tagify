# deferred

deferred 1.1 | that was kept for `maxTags` fires "invalid" with the reason "number of tags exceeded"
deferred 1.2 | an edit confirmed with Enter gives both update events the data from before the edit as `previousData`
deferred 1.3 | text pasted into a tag being edited is inserted as plain text at the caret
deferred 1.4 | #208 a whitelist item that holds a comma, clicked in the suggestions
deferred 1.5 | with the delimiters comma, dot (escaped) and space, each of them ends a tag
deferred 1.6 | `dropdown.hide()` right after `dropdown.show()` leaves no list
deferred 1.7 | a key that ends the match before the list of the previous key was drawn leaves no list
deferred 1.8 | a string item of a list opened without typed text gives "dropdown:select" its data as an object
deferred 1.9 | "dropdown:show" and "dropdown:hide" carry the instance, whose list is in the document at "show" and out of it at "hide"
deferred 1.10 | "dropdown:updated" fires for every tag added and removed, also when the list never opened
deferred 1.11 | `dropdown.selectAll()` adds every item of the whitelist, beyond `maxItems`
deferred 1.12 | Backspace while the frame of the field has the focus never reaches the original field
deferred 1.13 | typed into and left, keeps the selection
deferred 1.14 | #725 Tab after typed text that matches no option selects it and moves to the next field
deferred 1.15 | with `enforceWhitelist`, Tab after a click on the text of the value moves to the next field and closes the list
deferred 2.1 | the focus stays in the field
deferred 2.2 | #1322 the X button removes the value, and the focus stays in the field
deferred 2.3 | #880 cannot be typed into, and Backspace removes the whole value
deferred 2.4 | a click on the text of the value opens the list
deferred 2.5 | Backspace after a click on the text of the value removes nothing
deferred 2.6 | a required field emptied with Backspace gets the class `tagify--invalid` and the title "empty"
deferred 2.7 | NOT WRITTEN: dropped by the maintainer
deferred 2.8 | Backspace on a selection across two tags fires "remove" for each of them
deferred 2.9 | #1482 Backspace on a new line after a tag on its own line removes the line break and then the tag
deferred 2.10 | #1411 loadOriginalValues() keeps angle brackets in the text as text
deferred 2.11 | with `pasteAsTags` and a `pattern` given as a string, a whitelisted value after the pattern character becomes a tag
deferred 2.12 | with `duplicates: false`, a second tag with the same value is refused and stays out of the field
deferred 2.13 | with `enforceWhitelist`, addTags() with a value outside the whitelist adds nothing, and leaves the field without it
deferred 2.14 | a list shown within 100 ms after the previous one closed can still choose a suggestion
deferred 2.15 | Enter after a pattern character that became no tag makes a line break
deferred 3.1 | with `pasteAsTags`, a pattern character that directly follows a letter makes no tag
deferred 3.2 | #366 with `duplicates: true`, a whitelisted value that is a tag already is still offered
deferred 3.3 | `mixMode.insertAfterTag` given as a Node is what follows a tag made of a suggestion
