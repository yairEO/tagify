# Design

## Context

Every tag is made by `createTagElem` (`src/tagify.js`), which gives the `tag` template a copy of the tag's data with the text, `title` and `value` escaped. Every suggestion is made by `createListHTML` (`src/parts/suggestions.js`). Both templates write the other properties with `getAttributes`, which takes them from `getCustomAttributes`.

Measured on 2026-12-15 on `origin/next` (bc9be03), in Chromium, Firefox and WebKit: the new tests fail through every way in, with the default templates and with custom ones. The tags then hold `<img onerror>` elements and `onclick` and `onmouseover` attributes.

## Decisions

1. **Fix the data the templates get, not the templates.** Apps copy the default templates, as the README shows, and print `tagData.class` themselves. Escaping in `templates.js` would leave those apps open.
2. **Leave out only names that are dangerous** (`/^$|[\s"'<>\/=]|^on/i`). The pattern suggested in #1567, `/^[a-zA-Z][\w-]*$/`, lets `onmouseover` through, and drops `_id` and `xml:lang`, which are harmless.
3. **Leave out every name that starts with `on`**, not only the handlers the browser knows. A handler the check missed would be a hole; a lost `online` attribute is a nuisance, and the data is kept.
4. **Merge the extra data of a refused tag before escaping.** It was spread after the escaped properties, so its `class` and `title` replaced them raw.
5. **`dropdown.escapeHTML: false` still turns off only the escaping of a suggestion's text.** Its `class` and attributes are always escaped.
6. **`getAttributes` does not escape again what `createTagElem` escaped.** The copy for the template holds the escaped properties under a symbol, which data from JSON cannot have, and a property is left as it is only while it equals its escaped text. Otherwise the reason of a refused tag showed entities in a template that leaves the title to `getAttributes`. This also repairs the `value` attribute, which was escaped twice.
7. **A `dropdownItem` template still sees that `mapValueTo` gave nothing.** Only the default template falls back to `value`, so it escapes it there.

Decisions 6 and 7, the empty name in decision 2, and rows 5 and 6 of `proposal.md` come from a review of the pull request on 2026-12-15.

## Left out

- **`id` and `style` in tag data** are still written. Neither runs script, and apps may use them.
- **What an app's own template prints itself**, other than the properties above. The README says which properties are escaped, and its example of `dropdownItemNoMatch` now escapes the typed text.

## Not verified

- **Desktop browsers**: everything ran in Playwright's builds.

## Release notes

> **Security**
> - Tag data can no longer run script through a tag's `class`, its other properties, or the reason a tag was refused (#1567).
>
> **Breaking changes**
> - A property of a tag or of a whitelist item is not written as an attribute when its name starts with `on` (also `online`) or cannot be an attribute name. It is still in the tag's data.

## Open Questions

None. The maintainer accepted decisions 1 to 3 on 2026-12-15. Decision 4 and the text of suggestions were found while testing, after that, and are for the review of the pull request.
