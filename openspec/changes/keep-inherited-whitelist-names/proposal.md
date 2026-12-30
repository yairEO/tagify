## Why

Issue #1820 reports that restoring a saved whitelist drops configured object items whose values are inherited property names. The issue supplies the intended behaviour; no existing marked test or decision covers it.

## What Changes

Keep those items during the merge, retaining configured-item precedence and order. Add a browser regression for persisted whitelist entries, suggestions and enforced acceptance, and extend the existing helper cases. The test must fail on the original source and pass with the fix.

This repairs omitted allowed values; no valid configuration needs migration. Build output remains unchanged.

## Impact

- Source: `src/parts/helpers.js`, `concatWithoutDups`.
- Tests: `tests/helpers.spec.js`, `tests/original-field.spec.js`.
- Documentation: the existing persisted-data specification and archived plan.
