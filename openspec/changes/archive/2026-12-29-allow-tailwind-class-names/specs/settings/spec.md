## ADDED Requirements

### Requirement: A name in `classNames` may be any class
Every name in `classNames` SHALL accept any class without a double quote, also one that is not a valid CSS selector after a dot.

#### Scenario: Tailwind classes (#1821)
- **WHEN** Tagify is created on a field with the value `a,b`, with classes such as `px-2.5`, `hover:bg-red-500` and `2xl:p-4` first in the names it looks for
- **THEN** it loads both tags, a double click edits a tag, the × removes one, and the arrow keys with Enter choose a suggestion
