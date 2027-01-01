# Design

## Cause

`fixCaretBetweenTags()` (`src/parts/helpers.js`) puts a zero-width space before a tag that is first, starts a line or follows another tag, because the caret needs a place there. `parseMixTags()` (`src/tagify.js`) saves the field before that, so the loaded text has none. The next `update()` saves it, and `triggerChangeEvent()` (`src/parts/events.js`) sees another text.

`keepPlaceBeforeTag()` puts one before a tag when the text before it is deleted. It stays there when the text is typed again.

## Decision

`triggerChangeEvent()` compares the two texts without their zero-width spaces, in mix mode only. No earlier decision covers the character: `scenarios.md` of `overhaul-test-suite` says "not decided whether that is intended". The maintainer chose this on 2027-01-01, from three fixes measured in the three engines:

| | compare without it | do not save it | save it from the load on |
|---|---|---|---|
| a letter typed and deleted | no `change` | no `change` | no `change` |
| text before a tag deleted and typed again | no `change` | `change` | `change` |
| the saved text | as before | without it, but one stays when the user types right before such a tag | with it from the load on, before any edit |
| one that the user's text holds | stays | lost right before a first tag | stays |

After undo brought tags back, `state.lastOriginalValueReported` is `null`, which equals no text, so `change` still fires (decision 57).

The other modes compare as before: there, a zero-width space is part of a tag's value, and Tagify adds none.

## Recorded, not coded

- An edit that only adds or removes a zero-width space of the user's own text, or in the data of a tag, fires no `change` in mix mode, so a page that saves on `change` gets it only with the next change. The field holds it at once. The maintainer knew this limit when choosing.
- The saved text still differs from the loaded one by these spaces. A page that compares the field's value itself, without `change`, sees a difference.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
