# original-field

original-field 1.1 | #230 #82 the field holds the clean value as JSON, without the inner properties of the tags
original-field 1.2 | #1459 a click on the submit button right after the typing submits the new tag
original-field 1.3 | #235 removing the only tag empties the field and fires "change" once with ""
original-field 1.4 | #255 the field keeps the properties of the initial value, also after a removal
original-field 1.5 | #905 #898 resetting the form brings back the initial tags
original-field 1.6 | a value assigned to the field from outside becomes the tags, without "change"
original-field 1.7 | #605 a number of 23 digits
original-field 1.8 | #386 quotes in the initial value are kept in the tag
original-field 1.9 | #157 a number as the initial value becomes a tag
original-field 1.10 | keeps the properties of its whitelist item in the field
original-field 1.11 | #20 with `originalInputValueFormat` the field holds the formatted value, and the polling does not reload it
original-field 1.12 | #1179 loadOriginalValues() fires no "change", also when the field is left afterwards
original-field 1.13 | #1037 in mix mode, `originalInputValueFormat` decides what the textarea holds
original-field 1.14 | a comma-separated string with a space after the comma
original-field 1.15 | a JSON array of strings
original-field 2.1 | and in getCleanValue()
original-field 2.2 | gives no tags, the empty classes and no "change"
original-field 2.3 | becomes the text of the tags, never elements
original-field 2.4 | an edited tag keeps its other properties in the field
original-field 2.5 | addTags() and removeTags() write the field with the properties of the tags
original-field 2.6 | the field is empty when there are no tags
original-field 2.7 | a form submits the field under its name
original-field 2.8 | the `required` attribute of the field is set on the scope of its own Tagify only
original-field 2.9 | the scope has the class `tagify--empty` only while there is neither a tag nor typed text
original-field 2.10 | with the setting \`placeholder\` is
original-field 2.11 | the classes of the field are set on the scope
original-field 2.12 | a `readonly` field takes no typing and no editing
original-field 2.13 | a `disabled` field takes no pointer and no typing
original-field 2.14 | inside a <label>, the `for` of the label is emptied and the typing stays in Tagify\'s input
original-field 2.15 | #783 a `required` field without tags stops the submit of its form, and one with a tag lets it through
original-field 3.1 | #1393 #1374 without an `id`, nothing is read from or written to localStorage
original-field 3.2 | #885 the version, the whitelist and the value are saved under the `id`
original-field 3.3 | the value is restored when Tagify is created again
original-field 3.4 | the whitelist is restored when Tagify is created again
original-field 3.5 | getPersistedData() reads what setPersistedData() saved
original-field 3.6 | a field with another `id` does not get the saved value
original-field 3.7 | clearPersistedData() removes what was saved
original-field 3.8 | clearPersistedData() with a key removes only that entry
