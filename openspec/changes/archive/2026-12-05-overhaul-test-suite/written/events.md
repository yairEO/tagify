# events

events 1.1 | #848 adding three tags fires "add" for each and one "change", and removing them fires "remove" for each and one more "change"
events 1.2 | removeAllTags() and addTags() in one go on a field with tags fire it once, never with an empty value
events 1.3 | #925 focusing and leaving the field without a change fires no "change", only "focus" and "blur"
events 1.4 | #538 loadOriginalValues() replaces the tags without "change" and without "remove"
events 1.5 | addTags() in the same tick as the creation on a field with a value fires it once
events 1.6 | addTags() directly after loadOriginalValues() fires it once
events 1.7 | #537 #481 a native "change" bubbles from the field after an add and after the last tag is removed
events 1.8 | with `onChangeAfterBlur: false`, it fires after each tag while the field has the focus, and not again on blur
events 1.9 | #514 in mix mode, typing fires no "change", and leaving the field fires it once
events 1.10 | #1055 in mix mode with `onChangeAfterBlur: false`, typing fires it while the field has the focus
events 1.11 | a listener added with on() gets the value as a string equal to the field, and the instance
events 1.12 | #1362 an "add" listener added right after the creation is not called for the initial tags, only for a later one
events 1.13 | #1478 a "remove" listener added right after the creation on an empty field is never called
events 1.14 | #1371 every "add" listener is called once per tag, at once, and off("add") stops them all
events 1.15 | #137 inside a "remove" listener, the value and the field no longer hold the removed tag
events 2.1 | #700 with no hide transition, inside a "remove" listener, the value and the field no longer hold the removed tag
events 2.2 | #593 "remove" gives the index and the data of the removed tag
events 2.3 | #7 a value refused by `enforceWhitelist` fires "invalid", shows for a second, and fires no "remove" and no "change"
events 2.4 | "add" gives the instance, the data, the index and the element of the new tag
events 2.5 | "remove" gives the instance, the data, the index and the element of the removed tag
events 2.6 | "invalid" gives the instance, the data, the message, the refused element and the number of valid tags
events 2.7 | "click" on a tag gives its data, index, element, the instance and the event, and starts no edit
events 2.8 | a listener that changes the data of "add" or "click" changes neither the value nor the tags
events 2.9 | #746 data set on "edit:beforeUpdate" is saved with the edited tag
events 2.10 | #195 "edit:start" and "edit:updated" give the element, the index and the data of the tag
events 2.11 | #1272 an edit ended by a click on a button fires "edit:updated" before the button
events 2.12 | #302 choosing a suggestion 
events 2.13 | #572 "dropdown:select" gives the data of the whitelist item as an object, the suggestion element and the event, for a whitelist of 
events 2.14 | #951 in select mode, inside an "add" listener the field already holds the value and the tag is in the page
events 2.15 | #1402 in select mode, every loss of the focus fires one "blur"
events 3.1 | #469 #425 in mix mode, focusing and leaving the field fires "focus" and "blur" once each, without an error
events 3.2 | #504 in mix mode, "keydown" fires once per key, also while the list is open
events 3.3 | #1469 in mix mode, "add" fires for a tag chosen from the list and for one added with addMixTags()
events 3.4 | #819 the "input" event of a typed delimiter already sees the new tag
events 3.5 | #270 Backspace on the only typed character fires "input" with an empty value
events 3.6 | "input" gives the typed value, whether it is valid, and the input element
events 3.7 | a listener added with on("dblclick") gets the element, the index and the data of the tag
events 3.8 | a "dblclick" function in the `callbacks` setting is called
events 3.9 | every event name works as a `callbacks` function, exactly like a listener added with on()
events 3.10 | #830 "dropdown:scroll" in `callbacks` gives the scrolled percentage of the list
events 3.11 | "paste" gives the pasted text, the new tag elements, the event, the clipboard data and the instance
events 3.12 | "edit:input" gives the new text of the tag being edited, and its saved value
events 3.13 | "edit:keydown" gives each key pressed in the tag being edited
events 3.14 | "dropdown:show" fires once the list is in the page, and "dropdown:hide" once it left it
events 3.15 | "dropdown:updated" fires when a removed tag returns to the open list
events 4.1 | "dropdown:noMatch" fires once, with the typed text, when no suggestion matches
events 4.2 | one listener for two names is called for each of them
events 4.3 | off() with a function removes that listener, and off() with a name only the rest of that name
events 4.4 | on() and off() return the instance, so calls can be chained
events 4.5 | #1096 works under a Content-Security-Policy without "unsafe-eval"
