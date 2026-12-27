import fs from 'node:fs'
import path from 'node:path'
import { test, expect } from './support/fixtures'

const read = file => fs.readFileSync(path.resolve(__dirname, '../src', file), 'utf8')

// read as text, so that the project needs no Sass
test('#1702 tagify.scss forwards to tagify.css, which nests no at-rule: Sass before 1.97.3 compiles those wrongly', () => {
    expect(read('tagify.scss')).toContain('@forward "tagify.css";')
    expect(read('tagify.css')).not.toMatch(/^[ \t]+@/m)
})
