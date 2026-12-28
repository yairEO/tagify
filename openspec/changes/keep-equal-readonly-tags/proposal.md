# Proposal

## Why

In mix mode with `duplicates: true`, a field can hold two readonly tags with the same value. When the user deleted, cut or typed over text that held one of them, that tag was lost, and `remove` fired (#1779). A readonly tag must stay, as it does when no other tag has its value.

## What Changes

- A deleted readonly tag stays, also while another tag with its value is left in the field.
- The same for two tags that a field loads as text, `[[ro]] and [[ro]]`, with the data of one item of the whitelist.

It works when the tests "#1779 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None in the API. Loading a mix-mode field no longer writes the internal `__tagId` into the items of `whitelist`. That id let a program add the item a second time without `duplicates: true`; now the second tag is refused as a duplicate. The trimmed text of the tag no longer lands in the item either, and an entry of `tagify.value` is no longer the object that `transformTag` got.

Line for the release notes: "In mix mode with `duplicates: true`, a readonly tag is no longer lost when text around it is deleted while another tag has the same value."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: readonly tags in deleted text.

## Impact

- **Source**: `onMixTagsInput()` in `src/parts/events.js`, `parseMixTags()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change, it does not describe this.
- **Issues**: resolves #1779.
