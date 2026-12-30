## Cause and decision

`concatWithoutDups` uses a plain object as its seen-value dictionary. `applySettings` calls it when a saved whitelist exists; inherited properties are therefore treated as entries already seen. Issue #1820 demonstrates `constructor`.

Replace the dictionary initializer with `Object.create(null)`: one replaced source line and no new branches. Removing the check or its assignment would remove deduplication. A Set would change existing property-key coercion, including object values `1` and `"1"`. An own-property check on the existing object alone mishandles repeated `__proto__` values.

The independent blind outline by tagify_blind_outline recommends the same one-line change. No extra cases need source branches. The public helper and the single internal caller retain order, first-item precedence, primitive handling and missing-value semantics.

## Verification plan

The existing helper table gains inherited-name duplicate cases. A persistence integration test configures those names after saving an object whitelist, checks the merged metadata, rendered suggestions and `enforceWhitelist` acceptance. Baseline failures and final command results will be recorded in tasks.md.

## Not verified

The exact-engine focused run passed 12 tests across Chromium 160, Firefox 162 and WebKit 27.2 before rebasing onto the unrelated classNames update. All four final Chromium regressions failed on missing entries with this fix removed. The patch in reference/whitelist.patch records the source change. The full Windows proof is not green: tasks.md records six WebKit failures, the baseline comparison, and the one timeout not reproduced in isolation. Desktop Safari and iOS are not verified. No claim of a fully passing suite is made.

## Maintainer resolution

On 2026-12-30, the owner confirmed that the fix is correct and the Windows WebKit failures are not blockers. The complete [CI run](https://github.com/yairEO/tagify/actions/runs/52601409961) passed in all engines. The existing README wording already covers deduplication, so the added sentence was removed. The requirement belongs in persisted-data, and the completed change can now be archived.

## Open Questions

None.
