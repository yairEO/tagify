# Design

## Cause

Tagify puts a zero-width space before a first tag, since Chrome draws no caret there without it. It stays when the tag is deleted, and `postUpdate()` took it for text: `trim()` leaves it in place. The cause has nothing to do with #1766; the two are in one pull request, in a commit each.

## Decision

`getMixedTagsAsString()` gives `''` when only zero-width spaces and one last `<br>` are left. `postUpdate()` leaves the zero-width spaces out too: for `mixMode.integrated`, which has no original field, and, with an original field, for a tag that Tagify added, after which a no-break space stays. That space is still saved, as a space the user typed is, but the placeholder shows.

Rejected: to delete the zero-width space. The browser's undo needs it as the place of the tag (`fix-delete-between-tags`).

## Recorded, not coded

- While the field has the focus, the placeholder shows only in an input without any child (`src/tagify.css`), as before for deleted text. It comes back on the blur.
- A field with an empty line the user made (two `<br>`) keeps its line breaks.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
