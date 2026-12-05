# keyboard

keyboard 1.1 | #1475 #121 Tab adds the typed text and keeps the focus, and on an empty input moves to the next field
keyboard 1.2 | #1480 moves to the next field when nothing is typed
keyboard 1.3 | #1331 Enter adds the typed text, empties the input and leaves no tag in edit mode
keyboard 1.4 | Tab on a highlighted suggestion completes the text, and a second Tab adds the tag, keeping the focus
keyboard 1.5 | Enter right after Tab completed a suggestion adds it
keyboard 1.6 | with `autoComplete.tabKey: false`, one Tab adds the highlighted suggestion
keyboard 1.7 | #1348 Tab in a field whose list opened on the click throws nothing
keyboard 1.8 | with nothing typed, leaves a field whose list is open
keyboard 1.9 | #638 Tab with no highlighted suggestion and nothing typed adds nothing and moves to the next field
keyboard 1.10 | Tab with no highlighted suggestion adds the typed text and moves to the next field
keyboard 1.11 | #733 Tab on a suggestion with "<" and ">" completes its exact text, and Enter adds it
keyboard 1.12 | #732 with `mapValueTo`, Tab completes the mapped text, and Enter adds the item with its value
keyboard 1.13 | #1351 with \`autoComplete.rightKey\`, ArrowRight adds the suggestion
keyboard 1.14 | completes the suggested text
keyboard 1.15 | #1251 #1103 with `dropdown.position: "manual"`, Enter and Tab add the typed text
keyboard 2.1 | #1155 Enter on suggestions that arrived right after the first Enter adds the highlighted one, once
keyboard 2.2 | #1032 Backspace in one field removes nothing from another field
keyboard 2.3 | #591 ArrowLeft moves the caret inside the typed text
keyboard 2.4 | Backspace after ArrowLeft removes the tag right before the input
keyboard 2.5 | ArrowLeft and ArrowRight move the empty input between the tags, keeping the focus
keyboard 2.6 | moves it between the two tags
keyboard 2.7 | leaves it after the last tag
keyboard 2.8 | Escape closes the list and keeps the typed text and the focus
keyboard 2.9 | Escape with no list leaves the field, which adds the typed text
keyboard 2.10 | #539 Enter during an IME composition adds no tag; after it, Enter adds the composed text
keyboard 2.11 | the `beforeKeyDown` hook is called after the "keydown" event, with the key event and the instance
keyboard 2.12 | does nothing: no tag, and the typed text and the focus stay
keyboard 2.13 | when it rejects ${key} only, ${key} does nothing
keyboard 2.14 | when it rejects ${key} in an open list, the key does nothing and nothing is thrown
keyboard 2.15 | #803 with `a11y.focusableTags`, the tags can be focused, and Backspace on one removes it and focuses the next
keyboard 3.1 | with `a11y.focusableTags`, Backspace on the last tag removes it and focuses the input
keyboard 3.2 | with `a11y.focusableTags`, Enter on a focused tag starts editing it
keyboard 3.3 | by default, Tab and Shift+Tab skip the tags and their buttons
keyboard 3.4 | the input, the × buttons and the list have their roles and labels
keyboard 3.5 | #1295 Backspace and removeTags() in an empty field with `enforceWhitelist` throw and log nothing
