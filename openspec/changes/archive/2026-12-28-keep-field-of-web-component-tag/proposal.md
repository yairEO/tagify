# Proposal

## Why

A custom tag template may make the tag element itself a web component, with a field in its shadow root, for example a quantity. When the user changes the text of such a tag and then clicks its field, the field loses what was typed in it, and the focus (#1771). A plain field in a tag keeps both since #1697.

## What Changes

- The end of an edit keeps the element of such a tag when the user goes on to a field or a button in its open shadow root, in every mode, as it does for a plain field in a tag.
- What the web component changed on its own tag, such as `role`, `quantity="3"` or an icon, stays too, unless the template gives something else there for the new text.

It worked when the tests "#1771 …" in `tests/edit-tags.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None in the API. Line for the release notes: "A custom tag template can make the tag itself a web component: a field in its open shadow root keeps its text and gets the focus when it is clicked while the tag is edited."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: the requirement "A field inside the tag keeps the focus", which covers every mode.

## Impact

- **Source**: `onShadowRootBlur` and `onEditTagBlur` in `src/parts/events.js`; `editTag`, `onEditTagDone` and `swapTagElm` in `src/tagify.js`; `askSuggestionClick` in `src/parts/suggestions.js`; `isInsideTag` and `applyDifference` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing. It does not describe what a field in a tag does when an edit ends.
- **Issues**: resolves #1771.
