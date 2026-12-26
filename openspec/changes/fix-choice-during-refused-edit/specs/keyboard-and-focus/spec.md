## ADDED Requirements

### Requirement: The input takes over from a refused edit
Once Tagify's input has the focus, a refused edit that is still open SHALL change nothing about the keys and clicks outside its tag, and text SHALL be typed outside that tag (#1670).

#### Scenario: Backspace after the tag in mix mode
- **WHEN** an edit of the first of two tags was refused and is still open, and Backspace is pressed directly after that tag
- **THEN** that tag alone is removed, and `remove` fires

#### Scenario: Backspace after the tag with `backspace: 'edit'`
- **WHEN** the same is done with `backspace: 'edit'`, and then Escape is pressed
- **THEN** Backspace goes on with the open edit, and Escape brings back the text from before it

#### Scenario: The input gets the focus without a click
- **WHEN** a mix-mode field holds only the tag `a`, its edit was refused with Enter, the input gets the focus, and ` @kenny` is typed and chosen
- **THEN** the tag `kenny` stands beside the tag `a`

### Requirement: Enter puts no line break in a tag
In mix mode, Enter in the text of an edited tag SHALL end the edit and put nothing in the tag (#1641).

#### Scenario: Corrected after two refusals
- **WHEN** the tag `Ann` is edited to `Annz`, then to `Annzz`, both refused, and then to `Annzzy`, each confirmed with Enter
- **THEN** the tag and the original field hold `Annzzy`, without spaces
