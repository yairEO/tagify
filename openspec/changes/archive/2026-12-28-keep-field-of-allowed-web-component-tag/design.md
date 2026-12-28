# Design

## Cause

`reCheckInvalidTags()` keeps the element of a refused tag that becomes allowed, and `updateElement()` makes its attributes and children the same as those of a newly rendered tag. What a web component wrote on its own tag is not in the template, so it was removed. The component does not write it again.

## Decision

As at the end of an edit (#1771): the template is rendered for the refused tag and for the allowed one, and only what differs between the two is changed (`applyDifference()`). Tagify also writes marks of a refusal on the element itself, the reason as the `title` and the class, which a template may leave out. The rendering of the refused tag gets both before it is compared, so that they go too.

Ordinary tags keep `updateElement()`: it also shows data that the app set since the tag was rendered, and it leaves a field that the user typed in alone.

Rejected: one way for all tags. An ordinary tag would stop showing such data, for example a badge, when it becomes allowed.

## Left alone

- A refused tag whose edit is open when it becomes allowed is still replaced, since the edit ends with its element. A web component then starts anew, as after Enter.
- Data that the app set with `getSetTagData()` since the tag was rendered is saved, but a web component does not show it when the tag becomes allowed. Before, the attributes were written again with that data. The component is expected to show its own changes.
- The same goes for what the template prints of Tagify's state, such as the number of tags: both renderings are made at the same moment, so they agree.
- A field that the component adds to its tag without a shadow root is still lost when the template prints something else in the tag for a refusal, such as the reason: the children are then updated as before.
- A `title` that the component wrote on its tag after the refusal is replaced by that of the template.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
