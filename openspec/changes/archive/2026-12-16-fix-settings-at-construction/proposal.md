# Proposal

## Why

Three settings break while Tagify is created (#1566), and a fourth defect has the same cause as the first:

1. `autoComplete: false` (or `true`) changes the defaults of every instance on the page, created before or after.
2. `data-whitelist` and `data-blacklist` are split by the `delimiters` string as plain text, not as the regular expression it is. With `delimiters: ',| '` the whole attribute becomes one item.
3. `--tag-hide-transition: 0` makes `new Tagify()` throw, for every field on the page. So do `none` and `all .3s`.
4. Mix mode with a `tagTextProp` adds that property to the default `dropdown.searchKeys` of every later instance.

While planning, a fifth was found: `data-blacklist=".NET, PHP"`, which the demo page uses, does not refuse `PHP`, because the item keeps its leading space.

No test carries a mark for any of these.

## What Changes

| # | Source | What it does |
|---|---|---|
| 1 | `applySettings`, `src/tagify.js` | Gives the instance its own `autoComplete` and `dropdown.searchKeys` |
| 2 | `applySettings`, `src/tagify.js` | Reads the two attributes after `delimiters` became a RegExp, trims the items when `trim` is on, and drops empty ones |
| 3 | `getTransitionDuration`, new in `src/parts/helpers.js`, used by `getCSSVars` | Lets the browser parse the duration |
| 4 | `README.md` | Describes the two attributes, `delimiters: null`, the short form of `autoComplete`, and what `--tag-hide-transition` accepts |

We will know it worked when the tests titled `#1566`, which fail before the fix, pass in the three engines and against the bundle, with the rest of the suite.

Not a breaking change. The line for the release notes is in `design.md`.

## Capabilities

### New Capabilities

- `settings`: how the settings, the field's attributes and the CSS variables that Tagify reads are applied to one instance.

### Modified Capabilities

None.

## Impact

- **Source**: the files in the table, and a comment in `src/tagify.css`. `dist/` is rebuilt at the next release as usual.
- **Records**: a row in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and a sentence of the skill `tagify-internals`.
