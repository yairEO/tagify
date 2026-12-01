# validation

validation 1.1 | adds no tag, fires "invalid" with the reason and leaves the input empty
validation 1.2 | a value that does not match `pattern` given as a string
validation 1.3 | #74 #30 given as
validation 1.4 | the attribute wins over the setting
validation 1.5 | #50 a typed duplicate fires "invalid", is shown marked, and is then removed
validation 1.6 | #59 with `duplicates` a typed duplicate becomes a tag
validation 1.7 | #13 a tag beyond the maximum fires "invalid", is shown marked, and is then removed
validation 1.8 | #152 the scope has the class `tagify--hasMaxTags` only while the maximum is reached
validation 1.9 | #78 a kept duplicate stays marked after 1.5 s, and the field holds only the valid tag
validation 1.10 | without it a refused tag is shown for about one second
validation 1.11 | is marked, with the reason as its title
validation 1.12 | #816 #401 removing the original of a kept duplicate makes the duplicate valid
validation 1.13 | removing a tag makes a tag kept for `maxTags` valid
validation 1.14 | #459 editing the original of a kept duplicate makes the duplicate valid
validation 1.15 | #1074 with `createInvalidTags: false` a value that does not match `pattern` creates no tag and stays in the input
validation 2.1 | #1303 with an enforced whitelist, a refused value never becomes a tag element and fires no "invalid"
validation 2.2 | the third parameter of addTags() skips a refused value
validation 2.3 | #702 a string returned by `validate` refuses the tag, with the string as the reason
validation 2.4 | decides whether the tag is valid
validation 2.5 | a value that `transformTag` empties is refused as empty and removed
validation 2.6 | #932 a value that `transformTag` turns into a duplicate is refused as a duplicate
validation 2.7 | #174 the blacklist ignores case
validation 2.8 | a duplicate that differs in case is refused unless
validation 2.9 | #818 a value of the initial value outside it is kept marked
validation 2.10 | #736 a typed value that matches only the `name` of an item is refused and removed when the field loses focus
validation 2.11 | a tag gets the properties of its whitelist item, from the initial value, typed and from addTags()
validation 2.12 | #129 a chosen suggestion whose whitelist value ends with a space stays a valid tag
validation 2.13 | #154 a value refused for `maxTags` is valid once there is room, and the whitelist is left unchanged
validation 2.14 | #842 that does not match `pattern` leaves edit mode, marked with the reason
validation 2.15 | #832 that was kept for `maxTags` leaves edit mode, still marked with the reason
validation 3.1 | #474 replaceTag() with `__isValid` set to a reason marks the tag and takes it out of the value
validation 3.2 | a refused text is marked in the input while it is typed, and Enter shows it as a tag for a moment
validation 3.3 | `data-blacklist` refuses its values
