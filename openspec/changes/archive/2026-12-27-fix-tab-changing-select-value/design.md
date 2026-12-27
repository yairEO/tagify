# Design

## Cause

Text can be typed in the value without an edit being open, for example right after a choice, or after Tab into it. So `onFocusBlur` (`src/parts/events.js`) compares, on every blur in select mode, the text in the tag with the value, and adds the text when they differ. Both sides were wrong:

- The text was that of the whole tag (`firstTagNode.textContent`), with the labels and buttons of a custom template.
- The value was `value[0][tagTextProp]`. The built-in template shows `value` when that property is missing, and a number is never `===` to a text.

## Decisions

- **Read the text with `getTagTextNode()`**, the element that the user can type in and that an edit reads. In a template without that element, the text is that of the element that loses the focus, when the user can type in it; with none, nothing is added. The first version saved nothing there, so text typed in such a template was lost (found by `/code-review`).
- **Compare with `tagTextProp`, else `value`, as a string, trimmed like the text**: what the built-in template and the one in the README show. Only while a value is selected: the first version compared an empty field too, and dropped the typed word "undefined" (found by `/code-review`).
- **Adding the text only after an `input` event** was rejected without a trial: it needs a new state for the same result.

## Left alone

A template that puts other text inside the element with the class `tagText`, such as `Ann (3)`, still has all of it saved: that element holds the text of the tag. The same for a template that prints another property there, such as `data.name`, without setting `tagTextProp`: Tab turns `{ value: 'us', name: 'United States' }` into `{ value: 'United States' }`. A click on the text, without typing, changes that value too, and so does a double click in normal mode, so comparing the text on Tab in another way would not be enough. Seen in the three engines.

By reading, not run: when a template has the element with the class `tagText` and another editable element, text typed in the other one is not saved on blur (before this change it was saved together with the text of the whole tag). In a template without the class `tagText` that has two editable elements, leaving the second saves its text as the value (before this change: the text of both).

## Not verified

Safari and Firefox on a real desktop.

## Open Questions

None.
