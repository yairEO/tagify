# Proposal

## Why

Tagify builds tags and suggestions as HTML strings. The text of a tag is escaped, but other parts of its data are not, so data that a user controls can run script in the page (#1567):

- `class` is written raw into the `class` attribute.
- The name of each property is written raw as an attribute name. A name with a space or `>` breaks out, and a plain `onmouseover` is an event handler, however well its value is escaped.
- A value that is not a string (an array) is not escaped.
- For a refused tag, `class` and the reason that `validate` returns are written raw. When the reason repeats the typed text, typing is enough for the attack.

The data reaches Tagify from a saved value (JSON in normal mode, `[[{…}]]` in mix mode), from `addTags()`, from a paste into a mix-mode field with `pasteAsTags`, and from a whitelist made of what other users saved. An app that shows one user's saved tags to another has a stored XSS, with the default settings.

No test carried a mark for it. The mark of `the `value` attribute of a tag is its value, also with "&" and an apostrophe` goes: the fix of the double escaping (`design.md`, decision 6) repairs it.

## What Changes

| # | Source | What it does |
|---|---|---|
| 1 | `getCustomAttributes`, `src/tagify.js` | Leaves out a property whose name is empty, holds white space, a quote or one of `<` `>` `/` `=`, or starts with `on`. Escapes every value as a string |
| 2 | `createTagElem`, `src/tagify.js` | Escapes `class`, and escapes the data of a refused tag (`class`, the reason) like that of any tag |
| 3 | `createListHTML`, `src/parts/suggestions.js` | Escapes the `class` of a suggestion, and its text also when it is not a string |
| 4 | `dropdownItem`, `src/parts/templates.js` | Escapes `value` when it shows it because `mapValueTo` gives nothing |
| 5 | `extend`, `src/parts/helpers.js` | Skips a `__proto__` key, which changed `Object.prototype` for the whole page |
| 6 | `autocomplete.suggest`, `src/tagify.js` | Completes nothing when the text of a suggestion is not a string, where it threw an error |

Tests in `tests/templates.spec.js`: six attacks through each of six ways in, with the default templates and with an app's own; the text of a suggestion; and the names that stay attributes.

**Breaking, for v5**: a property whose name starts with `on` (also `online`), or that cannot be an attribute name, is no longer written as an attribute. It stays in the tag's data. The line for the release notes is in `design.md`.

## Capabilities

### New Capabilities

- `template-escaping`: which parts of the data of a tag or a suggestion are escaped or left out when it is written as HTML.

### Modified Capabilities

None.

## Impact

- **Source**: `src/tagify.js`, `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the section on overriding the `tag` template says what `getAttributes` leaves out and what is already escaped.
- **Records**: a row in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.
- **Depends on** nothing open.
