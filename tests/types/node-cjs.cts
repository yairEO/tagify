// A CommonJS module (the "require" entry of package.json): the module itself is the class
import Tagify = require('@yaireo/tagify')
import FromMinFile = require('@yaireo/tagify/dist/tagify.min.js')

const tagify = new Tagify(document.querySelector('input')!, { whitelist: ['a'] })
const tags: Tagify.TagData[] = tagify.value
const same: typeof Tagify = FromMinFile

export = { tags, same }
