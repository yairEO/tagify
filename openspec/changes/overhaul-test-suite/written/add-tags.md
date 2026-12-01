# add-tags

add-tags 1.1 | #56 each Enter empties the input
add-tags 1.2 | #1343 typing a delimiter adds one tag, once
add-tags 1.3 | #63 leaving the field
add-tags 1.4 | #323 leaving the field while suggestions show adds the typed text once and closes the list
add-tags 1.5 | #1277 #75 with a space among the `delimiters`, a space adds the tag at once
add-tags 1.6 | #1026 with a space as the only delimiter, a space adds the tag at once
add-tags 1.7 | #201 #10 text typed and deleted again adds no tag
add-tags 1.8 | #1309 focusing the border of the field and leaving it adds nothing
add-tags 1.9 | addTags() splits a string at the delimiters and trims the parts
add-tags 1.10 | #1391 addTags() with the numbers 0 and 1 adds the tags "0" and "1"
add-tags 1.11 | #829 Enter adds the typed text once when no suggestion is highlighted
add-tags 1.12 | #246 Enter while the suggestions are loading adds the typed text once
add-tags 1.13 | #551 a whitelist item without a value breaks nothing
add-tags 1.14 | #724 with `tagTextProp`, a typed tag gets the text in that property too
add-tags 1.15 | get their item of a long whitelist, also those beyond
add-tags 2.1 | #868 with `duplicates` and `tagTextProp`, the same whitelist value added twice gives two tags with its item
add-tags 2.2 | #661 a chosen suggestion with a comma stays one tag, with its properties in the field
add-tags 2.3 | #877 with `userInput: false` only a suggestion adds a tag
add-tags 2.4 | #93 a tag of the initial value gets the `class` of its whitelist item
add-tags 2.5 | the `class` of a tag is set on its element and kept in the field
add-tags 2.6 | #998 new tags go before the input, and elements that others added to the field stay after it
add-tags 2.7 | #595 adding and removing tags leaves no non-breaking space in the field
add-tags 2.8 | #239 a delimiter of two spaces keeps the commas and single spaces inside the tags
