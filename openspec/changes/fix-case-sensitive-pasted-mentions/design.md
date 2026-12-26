## Cause

In `src/tagify.js`, `convertPastedTextToMixTags` lowercased both the whitelist text and the pasted text. For two names that differ only in case, the first entry always won.

## Decision

Use the same comparison key for both strings, keeping the whitelist key precomputed. Preferring exact matches unconditionally would change which entry wins with the default settings.

## Not verified

No downstream application was tested.

## Open questions

None.
