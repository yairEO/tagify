# recipes

recipes 1.1 | README: Basic Usage Examples, a whitelist of strings and numbers lists
recipes 1.2 | README: Basic Usage Examples, a whitelist object keeps its properties on the tag and in the value
recipes 1.3 | `window.TAGIFY_DEBUG = false` silences the warnings of Tagify
recipes 1.4 | README: Adding tags dynamically, addTags() with strings adds a tag for each
recipes 1.5 | README: Output value, a "change" listener on the original field gets the value as a string, once
recipes 1.6 | README: Modify original input value format, ${title} is written to the field as "cat,dog"
recipes 1.7 | README: Ajax whitelist, with a `.catch` for the aborted requests, shows the loaded suggestions and a click adds one
recipes 1.8 | README: Persisted data, a field with the same `id` gets back the whitelist and the tags
recipes 1.9 | README: Edit tags, a tag with `editable: false` cannot be edited, another one can
recipes 1.10 | README: Validations, a tag shows the loading state while an async check runs, and the check 
recipes 1.11 | README: Validations, the `texts` setting changes the reason given for a duplicate
recipes 1.12 | NOT WRITTEN: readme mark, and Notes give no corrected code for this recipe: `TEXTS` is set on each instance when it is created and the prototype is never read, so no correction of the prototype line works; the working forms are the `texts` setting (recipes 1.11) and `tagify.TEXTS = {…}` (R54)
recipes 1.13 | README: Drag & Sort, updateValueByDOMTags() takes the order of the tag elements
recipes 1.14 | README: DOM Templates, `dropdownItemNoMatch` renders the item shown when nothing matches
recipes 1.15 | README: Example of overriding the `tag` template, the tags are built by it and can still be edited and removed

recipes 2.1 | README: Suggestions list, the settings of the example show five items on focus and keep the list open after a click
recipes 2.2 | README: Example for a suggestion item alias, `searchBy` finds an item by its alias
recipes 2.3 | README: Example whitelist, `searchKeys` finds an item by its nickname
recipes 2.4 | README: Mixed-Content, the prefixes "@" and "#" open the suggestions and the tags are written to the textarea between
recipes 2.5 | README: HTML input & textarea attributes, the `pattern` attribute validates the typed tags
recipes 2.6 | README: Events, Example 1, listeners added with a chain of on() run, and off() removes one
recipes 2.7 | README: Events, Example 2, the `callbacks` setting gets "dropdown:show" and "change" with their details
recipes 2.8 | README: Events, "dropdown:noMatch" can set `suggestedListItems` to a default item
recipes 2.9 | README: Hooks, `beforeRemoveTag` asks before a tag is removed
recipes 2.10 | README: Settings, dropdown.mapValueTo as a
recipes 2.11 | FAQ: Dynamic whitelist, a whitelist set on the instance is suggested
recipes 2.12 | FAQ: tags/whitelist data structure, addTags(
recipes 2.13 | FAQ: Save changes (Ex. to a server), a "change" listener on the original field saves its name and value
recipes 2.14 | FAQ: Submit on `Enter` key, Enter submits the form when no text is typed
recipes 2.15 | FAQ: Disable the automatic whitelist (suggestions) filtering, a `filterListItems` that returns the whitelist lists every item

recipes 3.1 | FAQ: Double-click tag fires both "edit" & "click" custom events, a click handler that waits 400 ms does its work after a single click and not after a double-click
recipes 3.2 | FAQ: Manualy open the suggestions dropdown, dropdown.show.call(tagify
recipes 3.3 | FAQ: Render your own suggestions dropdown, a list with the position "manual" moved into an element of the page filters and adds
recipes 3.4 | NOT WRITTEN: readme mark, and Notes give no corrected code for this recipe: `e.detail` of `input` is an object, and with `e.detail.textContent.length` and `slice(0, maxChars)` the caret goes to the start, so the same typing gives `onmlabcdef`; "No small correction makes it work"
recipes 3.5 | FAQ: Always show dropdown, a click opens the list and typing filters it while the input keeps the focus
recipes 3.6 | FAQ: Limit the length of a tag value (minimum & maximum), `pattern: /^.{0,20}$/` refuses a tag of 21 characters
recipes 3.7 | FAQ: *Mixed mode* initial value, the [[…]] of the textarea become tags
recipes 3.8 | FAQ: Random colors for each tag, `transformTag` gives every tag a color of its own as `--tag-bg`
recipes 3.9 | FAQ: Format input value for server side, `originalInputValueFormat` writes the field as an array of the values
recipes 3.10 | FAQ: Scroll all tags within one line, instead of growing vertically, the tags stay in one row and the field scrolls
recipes 3.11 | FAQ: propagate `change` event, the "change" of the field reaches listeners on the field, its form and the document
recipes 3.12 | FAQ: Manually update tag data after it was added, replaceTag() in the "add" listener gives a tag
recipes 3.13 | FAQ: Ajax Whitelist with "enforceWhitelist" setting enabled, the loaded whitelist plus the tags keeps the tags valid and a loaded suggestion can be added
recipes 3.14 | FAQ: Custom (multiple) tag validation & AJAX, the "add" events of a paste are collected into one batch after 200 ms
recipes 3.15 | FAQ: Custom (multiple) tag validation & AJAX, removeAllTags() and addTags() of the transformed tags replace them with one "change"

recipes 4.1 | FAQ: Make tags from pasted multi-line text,
recipes 4.2 | NOT WRITTEN: readme mark, and Notes give no corrected code for this recipe: neither `TEXT` nor `TEXTS` is read from the prototype (see recipes 1.12); the working form of the same comment is `myTagify.TEXTS = {…}` (recipes 4.3)
recipes 4.3 | FAQ: Change automatic title tooltips for invalid tags, `TEXTS` set on the instance gives the reason and the title of a duplicate
recipes 4.4 | FAQ: Create a submenu for the suggestions dropdown, the items are listed in their groups and a click adds one
recipes 4.5 | FAQ: Hide placeholder if tags exist,
