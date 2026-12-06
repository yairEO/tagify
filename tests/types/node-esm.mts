// An ES module resolved the way Node resolves it (the "import" entry of package.json)
import Tagify from '@yaireo/tagify'
import type { TagData } from '@yaireo/tagify'
import FromEsmFile from '@yaireo/tagify/dist/tagify.esm.js'

const tagify = new Tagify(document.querySelector('input')!, { whitelist: ['a'] })
const tags: TagData[] = tagify.value
const same: typeof Tagify = FromEsmFile

export { tags, same }
