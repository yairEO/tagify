# Proposal

## Why

Many utility classes, such as `px-2.5`, `hover:bg-red-500` or `p-[3px]`, are no valid CSS selector with a dot in front. With `classNames: { tag: 'px-2.5' }`, `new Tagify()` on a field with a value threw (#1821, and #737 for a colon).

## What Changes

- Every class name works in `classNames`, except one with a double quote.

It worked when the test "#1821 …" in `tests/templates.spec.js` passes in the three engines. No mark is removed: none recorded this.

## Breaking changes

Small: a class with a double quote, such as `content-["x"]`, worked in `dropdownItem` and `dropdownItemSelected` and has to be written `content-['x']` now, as in the other names. The `…Selector` properties of `settings.classNames` are still valid selectors for the same elements, but read `[class~="tagify__tag"]` where they were `.tagify__tag`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `settings`: a new requirement, "A name in `classNames` may be any class".

## Impact

- **Source**: `generateClassSelectors()` in `src/tagify.js`, one line, and the quotes of `class` in the `dropdownItem` template, `src/parts/templates.js`. `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1821.
