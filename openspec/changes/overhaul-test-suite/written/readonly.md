# readonly

readonly 1.1 | <tags> has the attribute, nothing is editable and the X buttons are hidden
readonly 1.2 | #89 a read-only field shows no input and no placeholder, and typing adds nothing
readonly 1.3 | after setReadonly(true), typing in the field adds nothing
readonly 1.4 | a paste adds no tag
readonly 1.5 | #984 #943 Backspace removes nothing from a read-only field
readonly 1.6 | #1195 Enter, Backspace and Delete on a tag of a read-only field neither edit nor remove it
readonly 1.7 | a double-click on a tag does not edit it
readonly 1.8 | turned off again, tags can be added, removed and edited
readonly 1.9 | #1454 setReadonly(false) without a `dropdown` setting lets a tag be typed
readonly 1.10 | #1221 setDisabled(false) without a `dropdown` setting lets a tag be typed
readonly 1.11 | #671 setReadonly(true) ends an edit and keeps the tags from being edited, and setReadonly(false) undoes it
readonly 1.12 | #1328 setReadonly(true) and setDisabled(true) leave the focus where it is
readonly 1.13 | #920 #854 a disabled field takes no input and opens no suggestions
readonly 1.14 | #1002 after setDisabled(true) the field cannot be focused, also not with Tab
readonly 1.15 | #853 a read-only select field shows its value
readonly 2.1 | #1067 a click on a read-only select field opens no suggestions
readonly 2.2 | #943 a read-only tag is removed neither by keys nor by removeTags()
readonly 2.3 | #125 Backspace in the input and removeTags() leave a read-only last tag
readonly 2.4 | #950 `readonly: false` makes no read-only tag, `readonly: true` does
readonly 2.5 | a read-only tag cannot be edited while the others can
readonly 2.6 | a read-only tag cannot be removed while the others can
readonly 2.7 | typing changes neither the input nor the suggestions
readonly 2.8 | a paste adds nothing
readonly 2.9 | a suggestion can still be chosen
readonly 2.10 | a tag can still be removed with its X
readonly 2.11 | a double-click does not edit a tag
readonly 2.12 | #536 a read-only field shows its text and tags, and typing changes nothing
readonly 2.13 | #683 of two fields, only the read-only one is locked
readonly 2.14 | #711 after setReadonly(false) a tag can be removed with its X
readonly 2.15 | after setReadonly(true), typing opens no suggestions and changes nothing
readonly 3.1 | the `readonly` setting makes a field read-only without the attribute
