# remove-tags

remove-tags 1.1 | #422 removes the last tag, and "remove" gives its value, its index and the value without it
remove-tags 1.2 | #76 a second Backspace after the last tag is gone removes nothing and throws nothing
remove-tags 1.3 | #910 Backspace deletes typed spaces first, and removes a tag only in an empty input
remove-tags 1.4 | deletes a typed character and leaves the tags
remove-tags 1.5 | #188 with `backspace: false` removes no tag
remove-tags 1.6 | #794 with `duplicates`, the X of the last of two equal tags removes that one, and "remove" gives its index
remove-tags 1.7 | #570 removing a suggested tag that contains "&" empties the field and offers it again
remove-tags 1.8 | #418 the tag stays while the promise of the hook is pending, and after it is settled with
remove-tags 1.9 | is called with the tags to remove, as { node, idx, data }, and with { tagify }
remove-tags 1.10 | removeTags() without an argument removes the last tag
remove-tags 1.11 | removeTags() with a tag element removes that tag
remove-tags 1.12 | removeTags() with a value removes the tag of that value
remove-tags 1.13 | removeTags() with an array of a value and a tag element removes both, with one "change"
remove-tags 1.14 | with `silent` removes only the tag element: the value and the field keep it, and no event fires
remove-tags 1.15 | removeAllTags({ withoutChangeEvent: true }) empties the field without a "change" event
remove-tags 2.1 | #1444 with `focusInputOnRemove: false` the tag is removed, the input does not get the focus and the tags do not scroll
remove-tags 2.2 | #310 the X of a refused tag removes only that element, and the accepted tags stay out of the suggestions
remove-tags 2.3 | #423 a tag chosen from suggestions loaded on input can be removed at once
remove-tags 2.4 | #1417 an X button with several class names in `classNames.tagX` removes its tag
remove-tags 2.5 | #1127 a tag that is being hidden after its removal does not come back when an edit ends, and can be added again
remove-tags 2.6 | removeTags() takes the length of the hide transition as its third argument
