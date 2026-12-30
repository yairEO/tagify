# persisted-data Specification

## Purpose

Defines what a field with the `id` setting saves in `localStorage` and restores when it is created again, how data of another version is removed, the methods `getPersistedData`, `setPersistedData` and `clearPersistedData`, and what happens when the browser refuses `localStorage`.

## Requirements

### Requirement: A field with an id gets back its tags and whitelist
With the setting `id`, Tagify SHALL save the value of the field and the whitelist in `localStorage` under `@yaireo/tagify/<id>/`, and a Tagify created again with the same `id` SHALL restore them, firing no `change` (#885, defect 23 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`). Without an `id`, nothing SHALL be read or written.

#### Scenario: The tags come back
- **WHEN** a field with the `id` `test1` gets the tags `a` and `b`, and the page is loaded again
- **THEN** the field has the tags `a` and `b`, and no `change` fires

### Requirement: What the page gives is kept
A value written in the original field SHALL win over the saved one. The saved whitelist SHALL be added after the `whitelist` setting, without duplicates. A field left without tags SHALL be restored empty.

#### Scenario: A value in the field wins
- **WHEN** the tags `a` and `b` were saved, and the field is loaded again with the value `x`
- **THEN** the only tag is `x`

#### Scenario: The whitelists are merged
- **WHEN** the whitelist `a, b` was saved, and Tagify is created again with the whitelist `b, c`
- **THEN** the whitelist is `b, c, a`

#### Scenario: An emptied field
- **WHEN** every tag is removed, and the page is loaded again
- **THEN** the field has no tag

### Requirement: Data of another version is removed
The stored version SHALL be `2`. When Tagify is created with an `id` whose stored version differs, it SHALL remove every entry of that `id` before it reads any.

#### Scenario: What Tagify 4 saved
- **WHEN** `localStorage` holds version `1` with the value `old` and the whitelist `old`, and Tagify is created with that `id`
- **THEN** there is no tag, the whitelist is empty, and no entry holds `old`

### Requirement: The persisted-data methods work under the id
`setPersistedData(data, key)` SHALL save `data` under the `id` and `key`. `getPersistedData(key)` SHALL return it. `clearPersistedData(key)` SHALL remove that entry, and `clearPersistedData()` every entry of the `id` and nothing else (defect 24).

#### Scenario: A custom key
- **WHEN** `setPersistedData({ a: 1 }, 'custom')` is called
- **THEN** `getPersistedData('custom')` returns `{ a: 1 }`

#### Scenario: Everything of the id is cleared
- **WHEN** another `id` and an unrelated key are in `localStorage` too, and `clearPersistedData()` is called
- **THEN** only the entries of the other `id` and the unrelated key remain

### Requirement: Tagify works when localStorage is refused
When reading `localStorage` or writing to it throws, a Tagify with an `id` SHALL work as without one: it SHALL be created, add and remove tags, and its three methods SHALL not throw. `getPersistedData` SHALL return `undefined`.

#### Scenario: A sandboxed frame or strict privacy settings
- **WHEN** reading `window.localStorage` throws a `SecurityError`, and Tagify is created with an `id`
- **THEN** tags can be added and removed, and nothing throws

#### Scenario: A full storage
- **WHEN** `localStorage.setItem` throws a `QuotaExceededError`
- **THEN** tags can be added and removed, and nothing throws

### Requirement: Saved tags are restored only on creation
After Tagify was created, a field that the page empties SHALL lose its tags and SHALL be saved as empty, whether Tagify notices the empty field itself or `loadOriginalValues()` is called without an argument. The saved tags SHALL not come back (#1819).

#### Scenario: A form reset
- **WHEN** a field with an `id`, created empty, gets the tags `a` and `b`, and its form is reset
- **THEN** the field has no tag, its value is empty, and the saved value is empty

#### Scenario: The page empties the field and loads it
- **WHEN** a field with an `id` has the tags `a` and `b`, its value is set to `''`, and `loadOriginalValues()` is called
- **THEN** the field has no tag, its value is empty, and the saved value is empty

### Requirement: Preserve allowed values when restoring a whitelist

When combining a configured object whitelist with a saved whitelist, the library SHALL retain allowed values that coincide with inherited JavaScript property names. Repeated values SHALL keep the configured item and its position.

#### Scenario: Inherited names remain available

- **GIVEN** a saved object whitelist and a configured whitelist containing `constructor`, `toString`, `valueOf`, `hasOwnProperty` and `__proto__`
- **WHEN** a field is created with the same persistence identifier
- **THEN** those configured entries remain present once, appear as suggestions and are accepted with whitelist enforcement enabled
- **AND** additional saved entries follow the configured ones
