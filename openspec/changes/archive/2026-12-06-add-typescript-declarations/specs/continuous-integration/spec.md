# Spec Delta

## ADDED Requirements

### Requirement: The type declarations are compiled on every run
The workflow SHALL have a job `types` that runs `pnpm run test:types`, beside the test jobs and without a browser.

#### Scenario: A declaration that no longer matches the type tests
- **WHEN** a pull request changes `src/tagify.d.ts` so that a file of `tests/types/` no longer compiles
- **THEN** the job `types` fails
