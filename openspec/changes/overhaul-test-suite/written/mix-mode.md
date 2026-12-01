# mix-mode

mix-mode 1.1 | #292 tags given as values and as JSON objects become tags in their order, and no "change" fires
mix-mode 1.2 | #114 #170 #728 #588 #453 #328 Enter replaces the typed pattern by the tag, and the text typed next lands after it
mix-mode 1.3 | #812 #332 a click on a suggestion closes the list and keeps the focus in the input
mix-mode 1.4 | #1169 #1109 a suggestion chosen in the middle of the text with
mix-mode 1.5 | text typed before, between and after tags is kept in the field
mix-mode 1.6 | #317 Enter makes one line break, and the input grows
mix-mode 1.7 | Enter in the text between two tags makes one line break there
mix-mode 1.8 | #906 #805 Enter twice makes two line breaks
mix-mode 1.9 | #1038 #851 #1055 the remove button updates the field at once, and fires "remove" and "change" once
mix-mode 1.10 | #266 #411 the remove button of the second of two tags with ids leaves the first and its text
mix-mode 1.11 | #422 #335 Backspace directly after a tag removes it and fires "remove" once
mix-mode 1.12 | Delete directly before a tag removes it and fires "remove" once
mix-mode 1.13 | #1366 a "remove" listener can put the value of a tag removed with Backspace in its place
mix-mode 1.14 | Backspace on a selection across two tags removes both tags and the text between
mix-mode 1.15 | adds the tag at the caret of the focused field, and fires "add" once
mix-mode 2.1 | adds the tag where the caret was when the field lost the focus
mix-mode 2.2 | #709 adds a tag at the end of a field that never had the focus
mix-mode 2.3 | #1036 injectAtCaret() puts a tag at the end of a field that never had the focus
mix-mode 2.4 | #1301 #1148 addMixTags() and then addTags() add both tags in that order
mix-mode 2.5 | #1372 open again for the pattern character typed right after a tag
mix-mode 2.6 | the pattern character opens the suggestions only after a character of `mixTagsAllowedAfter`
mix-mode 2.7 | with \`pasteAsTags\`, a whitelisted value after the pattern character becomes a tag:
mix-mode 2.8 | without `pasteAsTags` (the default in mix mode), the pasted text is inserted as it is at the caret
mix-mode 2.9 | #1480 Enter on a suggestion makes the tag and no line break
mix-mode 2.10 | #874 a click on a suggestion replaces the pattern character "#" by the tag
mix-mode 2.11 | a pattern of two characters opens the list for each, and each tag keeps its own prefix
mix-mode 2.12 | #134 the "input" event reports the prefix and the value typed after it:
mix-mode 2.13 | #186 without `enforceWhitelist`, the typed text is offered and Enter makes a tag of it
mix-mode 2.14 | #429 with an empty whitelist and `duplicates`, the typed text is offered and Enter makes a tag of it
mix-mode 2.15 | #444 the typed text comes first and highlighted, so Enter makes a tag of it and not of a longer match
mix-mode 3.1 | #425 a value with a space becomes one tag
mix-mode 3.2 | #324 with the default `dropdown.enabled`, the list opens only after two characters
mix-mode 3.3 | #687 a value that is the start of a whitelisted one opens the list without an error
mix-mode 3.4 | #404 a suggestion clicked after the caret was moved back into the typed text still replaces it
mix-mode 3.5 | #1334 ArrowDown without the pattern character opens no list
mix-mode 3.6 | #1329 Enter at the end of the text makes a line break and edits no tag
mix-mode 3.7 | #185 with `duplicates: false`, a whitelisted value that is a tag already is not offered
mix-mode 3.8 | #339 with \`duplicates: ${setting}\`, a repeated tag in the initial value
mix-mode 3.9 | with `enforceWhitelist`, a value outside the whitelist opens no list and becomes no tag
mix-mode 3.10 | a value outside the whitelist in the initial value, with \`enforceWhitelist: ${enforce}\`
mix-mode 3.11 | a tag whose text differs from its value shows the text, also when chosen from the suggestions
mix-mode 3.12 | #258 `transformTag` changes the tag made of a suggestion
mix-mode 3.13 | #1214 an edited tag of a mix field is accepted
mix-mode 3.14 | #487 tags made before and after the text keep the order of the text
mix-mode 3.15 | #532 #451 after ${how}, the text typed lands after the last tag
mix-mode 4.1 | #470 #362 #330 Backspace deletes a tag just made of a suggestion, and the caret stays in the input
mix-mode 4.2 | #430 #384 Backspace after the second of two adjacent tags removes only it, and the next presses the first
mix-mode 4.3 | #516 after Backspace deleted a tag with a space, a suggestion chosen next becomes a tag
mix-mode 4.4 | #329 Backspace deletes only the characters typed after a tag and its text
mix-mode 4.5 | #837 Backspace at the end of the last line leaves the earlier lines untouched
mix-mode 4.6 | #713 #658 Backspace at the start of the input changes nothing
mix-mode 4.7 | #778 #678 typing and deleting fast after the text never removes a tag
mix-mode 4.8 | #762 Delete at the end of the input deletes nothing
mix-mode 4.9 | #475 with `backspace: false`, Backspace after a tag does not remove it
mix-mode 4.10 | NOT WRITTEN: differs from the row
mix-mode 4.11 | #234 after deleting all the content, the suggestions are offered again
mix-mode 4.12 | #237 a tag with a space in its value is one tag, after its text
mix-mode 4.13 | #378 a tag with an id and a prefix loads without an error and keeps its data
mix-mode 4.14 | #385 text without tags stays as it is
mix-mode 4.15 | #392 tags on two lines keep the line break
mix-mode 5.1 | #896 repeated tags on three lines stay, and text typed at the end lands there
mix-mode 5.2 | #621 with `mixTagsInterpolator` "{{ }}", values in it become tags, numbers too
mix-mode 5.3 | #707 #279 with `mixTagsInterpolator` "{{ }}", the field is written with it
mix-mode 5.4 | #1137 the space after a tag at the start is kept as a text node
mix-mode 5.5 | #982 the spaces at both ends of the text are kept
mix-mode 5.6 | #1231 two adjacent tags have a U+200B before each, so the caret can go between them
mix-mode 5.7 | loadOriginalValues() replaces the content, and fires no "change"
mix-mode 5.8 | parseMixTags() and getMixedTagsAsString() are inverse
mix-mode 5.9 | removeAllTags() clears the text too, and fires one "change"
mix-mode 5.10 | insertAfterTag() puts a text node right after the tag
mix-mode 5.11 | `originalInputValueFormat` gets each tag and writes what it returns
mix-mode 5.12 | without `pattern`, "@" opens the suggestions
mix-mode 5.13 | a `pattern` given as a string works like the regular expression
mix-mode 5.14 | is what follows a tag made of a suggestion
mix-mode 5.15 | is what follows a tag made of a suggestion
mix-mode 6.1 | #434 a space and Backspace after two tags with a prefix in their template keep the tags and open no list
mix-mode 6.2 | #1000 content wrapped in an element by the browser stays in the field
mix-mode 6.3 | #986 bold and italic keys add no markup to the field and lose no text
mix-mode 6.4 | #1154 Backspace on all the selected text deletes it without an error

## Found while writing tests

- `mix-mode 4.10`: the row says Control+Z after Backspace brings the tag `a` back with its data, and passes in all engines; the test shows that in WebKit, in about 1 of 5 to 1 of 20 runs under load (3 of 15, 1 of 20), the tag element comes back without its data: `onMixTagsInput` throws `undefined is not an object (evaluating 'getSetTagData(node).value')` (events.js:651) and `tagify.value` stays `[]`. No wait cures it: the same steps pass 160 of 160 times when the test keeps a reference to the tag element, so the cause is likely that WebKit garbage-collects the JS wrapper of the detached tag (held only by its undo stack) and with it the `__tagifyTagData` property. Chromium and Firefox passed every run.
