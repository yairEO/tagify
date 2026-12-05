# deferred (second file)

The rows of the deferred batches 3 (rows 4 to 15), 4 and 5. The other rows of the deferred batches are in `deferred.md`.

deferred 3.4 | #1131 text and markup pasted into a tag being edited are inserted as plain text, and the tag keeps one value
deferred 3.5 | ArrowLeft in text typed after the tags moves the caret inside the text, and the input stays after the last tag
deferred 3.6 | a tag typed with the input between two tags is added there, in the DOM, in the value and in the field
deferred 3.7 | the "keydown" event gives a copy of the key event, not the event itself, with its key, type and target
deferred 3.8 | with `a11y.focusableTags`, Tab walks over each tag and its × button, then the input and the next field
deferred 3.9 | with `a11y.focusableTags`, Shift+Tab from the input walks back over each × button and tag to the previous field
deferred 3.10 | with `a11y.focusableTags`, Enter on the focused × button of a tag removes the tag
deferred 3.11 | Tab and Shift+Tab pressed 50 ms apart through three select fields focus one field after the other
deferred 3.12 | a click on the padding of a field that does not have the focus focuses the input, and the typed text lands in it
deferred 3.13 | with the default `onChangeAfterBlur: true`, the native "change" does not fire while the field has the focus, and fires once on blur
deferred 3.14 | in mix mode, "add" gives the tag element and the data of the tag, for a tag chosen from the list and for one added with addMixTags()
deferred 3.15 | "dropdown:show" gives a plain object, not the list element, and the list element is its `tagify.DOM.dropdown`
deferred 4.1 | #1513 "dropdown:show" and "dropdown:hide" read no property of the list element
deferred 4.2 | setRangeAtStartEnd() with `true` puts the caret at the start of the input
deferred 4.3 | a click on a <label for> that does not wrap the field focuses Tagify\'s input, and the typing lands there
deferred 4.4 | a submit refused for a `required` field without tags does not focus the hidden original field
deferred 4.5 | #1443 a select field made read-only by
deferred 4.6 | a select field after setDisabled(true) cannot be focused with Tab, and its value stays
deferred 4.7 | an empty field with the `disabled` attribute cannot be focused with Tab
deferred 4.8 | the setting `required: true` gives <tags> the `required` attribute
deferred 4.9 | the `value` attribute of a tag is its value, also with "&" and an apostrophe
deferred 4.10 | with a `max-width` on the tags, the text of a long tag of several words stays on one line and is cut with an ellipsis
deferred 4.11 | the `dir="rtl"` of the field makes the scope right to left
deferred 4.12 | FAQ: Single-row tags with horizontal scrollbar, 30 tags of
deferred 4.13 | FAQ: Render tags in one single line, 60 tags of
deferred 4.14 | FAQ: Writing to tagify textarea, parseMixTags() of a saved text on
deferred 4.15 | FAQ: Custom (multiple) tag validation & AJAX, a `validate` setting that accepts only "whatever" refuses another value with its message
deferred 5.1 | FAQ: Add a tag at *caret* position in *mixed mode*, the tag and a space go where the caret was, and the typing goes on after them
