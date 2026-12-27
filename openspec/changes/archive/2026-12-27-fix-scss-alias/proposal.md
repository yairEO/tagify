# Proposal

## Why

The README says that an existing SCSS `@import "@yaireo/tagify/src/tagify.scss"` keeps working. With the Sass command line and a load path it fails with `Can't find stylesheet to import` (#1702).

The alias alone is not enough: Sass before 1.97.3 can't `@import` a file that forwards to `src/tagify.css`, and it compiles one rule of that file wrongly, in every app that passes `src/tagify.css` through Sass.

## What Changes

- The package ships `src/tagify.scss`, which forwards to `src/tagify.css`.
- One `@supports` rule of `src/tagify.css` moves out of the rules it was nested in. Browsers apply the same styles.
- The README names the oldest Sass version that can read the file.

It worked when the test titled `#1702` passes, and an app with the packed package installed compiles the `@import`. No mark is removed: none recorded this.

## Breaking changes

None.
