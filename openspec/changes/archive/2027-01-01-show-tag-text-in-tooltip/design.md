# Design

## Cause

`createTagElem()` (`src/tagify.js`) gives the template a `title` made of `title` or `value`, and `onEditTagInput()` (`src/parts/events.js`) writes the same while the user edits. Neither looks at `tagTextProp`.

## Decision

Both take `title`, or else the property that `tagTextProp` names, or else `value`: the order in which the `tag` template chooses the text it shows. The template itself does not change, since it always gets a `title`. A custom template that prints `tagData.title`, as the README example does, gets the new tooltip too.

Rejected:

- To change the template only: custom templates copied from the README would keep the old tooltip, and so would a tag while it is edited.

## Evidence

The new test fails on `next` at d7f8a6a8 and passes with the patch, in Chromium, Firefox and WebKit.

## Recorded, not coded

- While the whole text of a tag is deleted in an edit, its tooltip is its `value`.

## Not verified

- How long a tooltip each browser shows: it is the browser's own.

## Open Questions

None.
