## ADDED Requirements

### Requirement: A refused tag that is removed does not come back
With `keepInvalidTags`, a kept refused tag that is being removed SHALL go, also when the reason of its refusal is gone before it has left the page. Tags removed by one `removeTags()` call that is not silent SHALL all leave `tagify.value` and the original field.

#### Scenario: A tag and its duplicate removed together (#1681)
- **WHEN** a field with `keepInvalidTags: true` holds `a` and a kept duplicate of it, and both are removed by one `removeTags()` call, or by a click on each × before the first tag has faded out
- **THEN** no tag is left, the original field is empty, and `remove` fires twice

#### Scenario: Another duplicate stays
- **WHEN** a field with `keepInvalidTags: true` holds `a`, `b` and a kept duplicate of `a`, and `removeTags(['a', 'b'])` is called
- **THEN** the duplicate is a valid tag, and `tagify.value` and the original field hold only `a`
