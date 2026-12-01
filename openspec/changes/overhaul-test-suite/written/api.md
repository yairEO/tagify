# api

api 1.1 | #1465 #1464 #1008 gives the field back with the JSON of the tags and its own tabIndex
api 1.2 | #1068 afterwards, a value assigned to the field stays as it was assigned
api 1.3 | #5 afterwards, the field can be made a new Tagify, which shows the old tags and takes new ones
api 1.4 | afterwards, typing and clicking in the page throws nothing and the suggestions list is gone
api 1.5 | afterwards, neither a `callbacks` function nor a listener added with on() is called again
api 1.6 | #33 removes every tag and empties the field, with one "change" and one "remove" without data
api 1.7 | #769 with `withoutChangeEvent: true`, removes the tags and fires no "change"
api 1.8 | #807 with an empty string, removes every tag
api 1.9 | without an argument, reads the field again
api 1.10 | replaces the tags with those of
api 1.11 | #200 ${name}() with a value removes that tag and fires "remove" once
api 1.12 | #502 with an array of values, removes each tag once and skips the empty value
api 1.13 | without an argument removes the last tag, with an element removes that tag, and removeTag is the same method
api 1.14 | #476 removing the only tags right after adding them leaves no tag and an empty field
api 1.15 | #162 with `duplicates: false`, the same tags can be added again after it
api 2.1 | #744 adds tags to a read-only field after removeAllTags()
api 2.2 | adds one object that is not in an array to an empty field
api 2.3 | #260 updateValueByDOMTags() takes the order of the tag elements into the value and the field
api 2.4 | #1160 returns the data of a tag, and merges new data into it
api 2.5 | #1311 without an element, returns the given data and prints one warning
api 2.6 | #1232 with `tagTextProp`, getTagElmByValue() returns the element of the value and nothing for the shown text
api 2.7 | getTagElms() returns an array of the tag elements, in order
api 2.8 | getTagElmByValue() finds a tag regardless of case, and nothing for an unknown value
api 2.9 | getTagIndexByValue() returns an array of the indexes of the tags with the value
api 2.10 | getLastTag() skips a read-only last tag
api 2.11 | getNodeIndex() gives the position of a tag among its siblings, and 0 without a node
api 2.12 | getCleanValue() leaves out the internal properties of the value, or of the given data
api 2.13 | isTagDuplicate() counts the tags with the value, case-insensitive unless asked, on
api 2.14 | getTagElmBeforeInput() gives the tag before the input, also after it moved, and nothing without tags
api 2.15 | repositionScopeInput() moves the input between the tags and back, and says whether it moved
api 3.1 | createTagElem() makes a tag element with the data, outside the page and outside the value
api 3.2 | #1315 setPlaceholder() changes the placeholder of the input
api 3.3 | loading() marks the component, and while it is on a click opens no list
api 3.4 | tagLoading() marks one tag and unmarks it, and does nothing without a tag
api 3.5 | setContentEditable() turns typing in the input off and on
api 3.6 | update() writes the field at once and fires "change" after, but not with `withoutChangeEvent`
api 3.7 | `whitelist` reads and replaces the whitelist, and takes only an array
api 3.8 | `userInput` reads and switches typing, as a boolean
api 3.9 | toggleClass() adds, removes and toggles a class of the component
api 3.10 | #524 injectAtCaret() puts a tag where the caret was when the field lost the focus
api 3.11 | #365 injectAtCaret() puts an emoji where the caret was when the field lost the focus
api 3.12 | #554 injectAtCaret() after a click on other text of the page leaves that text as it was
api 3.13 | #1466 injectAtCaret() with a range outside the field inserts nothing
api 3.14 | placeCaretAfterNode() puts the caret directly after a tag
api 3.15 | setRangeAtStartEnd() with `false` puts the caret at the end of the input
api 4.1 | #550 the hooks `beforeRemoveTag` and `suggestionClick` get the tags, the event and the instance
api 4.2 | on a field that is Tagify already, returns that instance and warns once
api 4.3 | without a field, returns an object whose every member returns the object, and warns once
api 4.4 | #1143 does not read `window.InstallTrigger` to tell whether the browser is Firefox
