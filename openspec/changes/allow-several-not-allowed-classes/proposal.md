# Proposal

## Why

`classNames.tagNotAllowed`, the class of a refused tag, may be set to several classes, as utility classes need: `'border-red-500 text-red-700'`. Most of Tagify then no longer recognised a refused tag (#1803):

- a kept duplicate never became allowed, and was not saved, after the tag it duplicated was removed;
- a double click on any tag threw an error, and no edit started;
- the "remove" event of a refused tag told of an allowed one.

## What Changes

- Several classes work as one does, wherever Tagify marks a refused tag or looks for one.
- A refused tag is one that has all of these classes. Two places looked at the first class only, so a class that allowed tags have too made those tags count as refused.
- Class names that are no valid CSS selector, such as `bg-red-500/50`, work too.

It worked when the tests "#1803 …" in `tests/validation.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: a new requirement, "A refused tag may be marked with several classes".

## Impact

- **Source**: `hasClasses` and `toggleClasses` in `src/parts/helpers.js`; the places that use `tagNotAllowed` in `src/tagify.js` and `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing, it does not describe `classNames`.
- **Issues**: resolves #1803.
