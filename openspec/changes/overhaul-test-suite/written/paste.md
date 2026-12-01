# paste

paste 1.1 | #535 pasted text with delimiters becomes tags at once, and "paste" gives the pasted text
paste 1.2 | pasting a value next to an existing tag adds it, and fires "add" and "paste" once
paste 1.3 | pasting three lines into an empty field adds one tag per line
paste 1.4 | #267 pasted lines of e-mail addresses become one tag each, and a repeated one is refused
paste 1.5 | #160 with line breaks among the `delimiters`, pasted lines become one tag each
paste 1.6 | #668 text typed before a paste joins the pasted text in one tag
paste 1.7 | #376 an HTML paste becomes a tag of its plain text, with no markup
paste 1.8 | #631 #589 a paste without a whitelisted value is inserted as text, without an error
paste 1.9 | #505 pasted text joins the text typed before it
paste 1.10 | #1486 pasted mentions of whitelisted values
paste 1.11 | #826 a paste with a delimiter adds no tag, and the input stays editable
paste 1.12 | #1266 pasted text opens the matching suggestions, with
paste 1.13 | #141 an HTML paste puts only its plain text in the input
paste 1.14 | #804 a paste is prevented, and what `hooks.beforePaste` resolves with becomes the tags
paste 1.15 | `hooks.beforePaste` is called once with the event and an object of `tagify`, `pastedText` and `clipboardData`
paste 2.1 | a pasted duplicate is refused with "already exists", and the rest is added
paste 2.2 | a pasted blacklisted value is refused with "not allowed", and the rest is added
paste 2.3 | with `userInput: false` a paste is prevented and changes nothing
paste 2.4 | a paste into a read-only field changes nothing,
paste 2.5 | #895 a drop on the input is prevented and changes nothing
paste 2.6 | #1167 text pasted into a new empty tag is kept when the focus leaves it
paste 2.7 | #1429 in select mode, a pasted whitelisted value becomes the selected tag, and "paste" fires once
