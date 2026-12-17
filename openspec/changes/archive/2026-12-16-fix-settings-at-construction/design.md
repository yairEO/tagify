# Design

## Context

`applySettings` (`src/tagify.js`) merges `DEFAULTS` and the settings with `extend` (`src/parts/helpers.js`). `extend` copies a nested object one level deep, so an array inside it, such as `dropdown.searchKeys`, is still the one of `DEFAULTS`. The branch for a boolean `autoComplete` assigned `DEFAULTS.autoComplete` itself.

## Decisions

1. **Copy at the two places that write, and leave `extend` alone.** The whole library and its users (`tagify.helpers.extend`) call it, also on tag data, where a deeper copy would change which objects are shared.
2. **`delimiters: null` keeps an attribute as one item** (the maintainer, 2026-12-16): it means "do not split". Mix mode sets `delimiters` to `null` itself when it is not given, so reading the attributes after that without care would stop splitting there. Only the setting as it was passed tells the two apart. Any other empty value given for it (`undefined`, `''`) turns splitting off too.
3. **Items are trimmed only when `trim` is on** (the maintainer, 2026-12-16), as the typed text they are compared with is. Empty items are always dropped: `"a, b"` split by `,| ` has one between `a` and `b`.
4. **The browser parses the duration.** A regular expression for the first `<number>s|ms` was measured on 2026-12-16 against the duration each browser applies to a removed tag, for 25 cases in Chromium, Firefox and WebKit. It was wrong for 7: `.3S`, `1e3ms`, `1e-1s`, `calc(.3s * 2)`, `-1s`, `--card2scale .3s`, and a page with `* { transition: none !important }`. The computed `transition-duration` was right for all.
5. **Measured on a temporary element inside `<tags>`**, not on `<tags>`: setting and restoring its inline `transition` would leave a `style` attribute behind, lose a longhand the user wrote, and read the page's own `.tagify { transition: … !important }`.

## Left out

- **A `blacklist` given as a setting** is still compared untrimmed: it is an array, and the app decides what is in it.
- **A list of transitions, and a `transition-delay`**: the first duration counts, as before.

- **`delimiters: null` and tags that contain the word "null"**: `addTags('the null set')` gives `the` and `set`, since `normalizeTags` calls `split(null)`. It was so before, and concerns tags, not the attributes.

## Not verified

- **Desktop browsers**: everything ran in Playwright's builds.

## Release notes

> **Fixed**
> - `autoComplete: true` or `false` in one Tagify no longer changes the other Tagify inputs on the page (#1566).
> - `data-whitelist` and `data-blacklist` are now split by the `delimiters` setting (for example `',| '`), as tags are. Spaces around each item are removed, unless `trim` is `false` (#1566).
> - `--tag-hide-transition` accepts any CSS time value, such as `0`, `none` or `.3s`. Before, `0` made `new Tagify()` throw (#1566).
> - In mix mode, `tagTextProp` no longer leaks into the default `dropdown.searchKeys` of Tagify inputs created after it (#1566).

## Open Questions

None. The maintainer answered them on 2026-12-16.
