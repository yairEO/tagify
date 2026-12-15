# fix-dropdown-top-layer

The suggestions list in a modal dialog, a fullscreen element, a panel with a higher z-index or a clipping container: shown as a popover in the top layer and placed against the document wherever it is appended (#893, #1185, #963), and appended by default inside the dialog, popover or fullscreen element around the field (#1222). Replaces PR #1510. Two fix commits, and one with the records. A breaking change, for v5
