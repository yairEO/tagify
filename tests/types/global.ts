// Tagify loaded with a <script> tag (README, "import from CDN"): `Tagify` is a global, and so are its types
/// <reference path="../../src/tagify.d.ts" />

window.TAGIFY_DEBUG = false

const tagifyFromScriptTag = new Tagify(document.querySelector('input')!, { maxTags: 3 })
const settingsForScriptTag: Tagify.Settings = { mode: 'select' }

tagifyFromScriptTag.addTags('a, b')
void settingsForScriptTag
