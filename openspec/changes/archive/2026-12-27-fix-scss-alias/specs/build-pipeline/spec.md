## ADDED Requirements

### Requirement: SCSS alias of the stylesheet
The published package SHALL contain `src/tagify.scss`, which gives the styles of `src/tagify.css` to an SCSS `@import` or `@use`, in every Dart Sass version from 1.74 on.

#### Scenario: Imported through a load path
- **WHEN** an app compiles `@import "@yaireo/tagify/src/tagify.scss"` with `node_modules` as a load path
- **THEN** the output is the same as that of `src/tagify.css`

#### Scenario: Loaded with `@use`
- **WHEN** an app compiles `@use "@yaireo/tagify/src/tagify.scss"` with `node_modules` as a load path
- **THEN** the output is the same as that of `src/tagify.css`
