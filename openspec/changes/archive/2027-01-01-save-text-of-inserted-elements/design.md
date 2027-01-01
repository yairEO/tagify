# Design

## Cause

`iterateChildren()` in `getMixedTagsAsString()` (`src/tagify.js`) had a branch for a tag, for `<b>`, `<i>`, `<u>` and elements with a `style`, and for `<div>` and `<p>`. Any other element matched none, and was left out without a sign.

## Decision

Any other element is read through its children, without a line break. The branches for `<b>`, `<i>`, `<u>`, styled elements, `<div>` and `<p>` stay as they are. Only text nodes are written as text: an HTML comment in such an element (Vue leaves them) is not.

An element with the data of a tag is saved as a tag, without the check that it is inside this Tagify's own element. In integrated mix mode, on an element without the class `tagify`, that check failed for every tag: on `next` they were not saved at all, and the first version of this patch saved them as text.

Rejected:

- One branch for all elements. It was the first version of this patch, and a checker found what it broke: the `<div style="direction: rtl">` that a browser puts around the text got a line break (#1000), and so did bold text in Firefox, which puts a `<br>` inside the `<b>`.
- A longer list of element names: the maintainer chose all. Any list leaves out some visible text.
- To leave out text that is not shown, such as the `<title>` of an icon, or what is in a `<style>` or a `<script>`: the maintainer chose to save everything (2027-01-01). It is shown after a reload.
- To save the elements as HTML: the value is plain text, and is escaped on load (#1411).

## Recorded, not coded

- Block elements other than `<div>` and `<p>` are saved without anything between them: `<ul><li>1</li><li>2</li></ul>` gives `12`. A `<select>` gives the text of all its options.
- A tag inside a `<b>`, `<i>`, `<u>` or styled element is saved as its text, as before.
- In Firefox, when a program makes the whole text a link or strikes it through with `execCommand()`, the browser puts a `<br>` in that element, and one line break too many is saved, once: after a reload the element is gone. On `next` the whole text was lost.
- Another Tagify inside the field: its tags are saved as tags of this one, and the text of its own field too. They were left out.
- A tag whose custom template lacks the class `tagify__tag` is saved as a tag. It was left out.
- A `<textarea>` in an added element gives its first text, and a button its label.
- The text of an element given as `mixMode.insertAfterTag` is now saved too.

## Evidence

- When all the text of an added element is deleted, or typed anew, no line break is left in the saved text, in the three engines. Two reviewers thought a `<br>` could stay in the element.
- The new tests fail on `next` at d7f8a6a8 and pass with the patch, in Chromium, Firefox and WebKit.

## Not verified

- Elements that a browser extension puts in the field: their text, if any, is now saved.

## Open Questions

None.
