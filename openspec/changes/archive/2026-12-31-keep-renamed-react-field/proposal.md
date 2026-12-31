## Why

A form can submit a React Tags input under its old name after the parent changes an unrelated prop (#1838). This contradicts the existing requirement that a changed name renames the field.

## What changes

Keep the current field name, including its absence, through subsequent renders. No new API, default, or change to Tagify's value ownership. This restores the existing React prop contract; no known-defect mark is removed.
