// Checks which rows of scenarios.md have a test.
//
//   node <the folder of this file>/check-scenarios.mjs              every area (not the deferred rows)
//   node <the folder of this file>/check-scenarios.mjs dropdown     one area
//   node <the folder of this file>/check-scenarios.mjs dropdown 2   one batch of it
//   node <the folder of this file>/check-scenarios.mjs deferred     the deferred rows (task group 10)
//
// A row is done when a file of the folder written/ (next to this file; one file per area) has a line for it:
//
//   dropdown 2.7 | <the title of its test, or a part of the title that is written literally in the spec file>
//   dropdown 2.8 | NOT WRITTEN: <why no test could be written>
//
// and when (1) that title is found in a file of tests/, and (2) every issue number of the row starts the title of a
// test: in tests/<area>.spec.js when the issue has rows in several areas (it then describes several behaviours),
// in any spec file otherwise. Exits 1 when a row of the chosen scope is not done.
// This file belongs to the change, not to the test suite: it is archived with it.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
// the root of the repository is the nearest folder above this file which has a package.json, so the file works from
// wherever its change is kept (it moves when the change is archived)
let root = here
while (!fs.existsSync(path.join(root, 'package.json')) && path.dirname(root) != root) root = path.dirname(root)
const testsFolder = path.join(root, 'tests')
const [onlyArea, onlyBatch] = process.argv.slice(2)
const cells = line => line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map(cell => cell.trim())

// ---- the rows of scenarios.md: { area, batch, row, numbers }
const rows = []
let area = '', batch = 0

for (const line of fs.readFileSync(path.join(here, 'scenarios.md'), 'utf8').split(/\r?\n/)) {
    const heading = line.match(/^### ([\w-]+), batch (\d+)/)

    if (heading) { area = heading[1]; batch = +heading[2]; continue }
    if (/^## /.test(line)) { area = ''; continue }

    if (area && /^\|\s*\d+\s*\|/.test(line)) {
        // a deferred row names, in its second column, the area whose spec file its test goes into
        const [row, second, third] = cells(line)
        const spec = area == 'deferred' ? second : area
        const issues = area == 'deferred' ? third : second

        rows.push({ area, batch, spec, row: +row, id: `${area} ${batch}.${row}`, numbers: [...issues.matchAll(/#(\d+)/g)].map(match => +match[1]) })
    }
}

const areas = [...new Set(rows.map(row => row.area))]

if (onlyArea && !areas.includes(onlyArea)) {
    console.error(`"${onlyArea}" is not an area of scenarios.md. The areas are: ${areas.join(', ')}`)
    process.exit(1)
}

// ---- written/*.md: row id -> title, or "NOT WRITTEN: reason". One file per area, so that areas written on different
// branches never edit the same file
const written = {}
const writtenFolder = path.join(here, 'written')

if (fs.existsSync(writtenFolder))
    for (const name of fs.readdirSync(writtenFolder).filter(name => name.endsWith('.md') && name != 'README.md'))
        for (const line of fs.readFileSync(path.join(writtenFolder, name), 'utf8').split(/\r?\n/)) {
            const match = line.match(/^([\w-]+ \d+\.\d+)\s*\|\s*(.+?)\s*$/)

            if (match) written[match[1]] = match[2]
        }

// ---- the spec files: their text, and the issue numbers that start the titles of their tests
const specs = {}

if (fs.existsSync(testsFolder))
    for (const name of fs.readdirSync(testsFolder).filter(name => name.endsWith('.spec.js'))) {
        const text = fs.readFileSync(path.join(testsFolder, name), 'utf8')
        const numbers = new Set()

        for (const [, title] of text.matchAll(/(?:test|describe)(?:\.\w+)*\(\s*[`'"]((?:#\d+ ?)+)/g))
            for (const [, number] of title.matchAll(/#(\d+)/g)) numbers.add(+number)

        specs[name] = { text, numbers }
    }

const areasOf = {}

for (const row of rows) for (const number of row.numbers) (areasOf[number] ||= new Set()).add(row.spec)

const inAnyTitle = number => Object.values(specs).some(spec => spec.numbers.has(number))

function problemOf(row) {
    const title = written[row.id]

    if (!title) return 'no line in written/'
    if (/^NOT WRITTEN:/.test(title)) return null
    if (!Object.values(specs).some(spec => spec.text.includes(title))) return `the title given in written/ is in no spec file: "${title}"`

    for (const number of row.numbers) {
        const own = specs[row.spec + '.spec.js']?.numbers.has(number)

        if (!own && areasOf[number].size > 1) return `#${number} starts no test title in tests/${row.spec}.spec.js (this issue has rows in ${areasOf[number].size} areas, so it needs a test in each)`
        if (!own && !inAnyTitle(number)) return `#${number} starts no test title`
    }

    return null
}

let missing = 0

// without an argument: every area except the deferred rows, which have their own tasks at the end
for (const name of onlyArea ? [onlyArea] : areas.filter(name => name != 'deferred')) {
    const batches = [...new Set(rows.filter(row => row.area == name).map(row => row.batch))].filter(number => !onlyBatch || number == +onlyBatch)

    if (!batches.length) {
        console.error(`"${name}" has no batch ${onlyBatch}`)
        process.exit(1)
    }

    for (const number of batches) {
        const list = rows.filter(row => row.area == name && row.batch == number)
        const problems = list.map(row => [row, problemOf(row)]).filter(([, problem]) => problem)
        const skipped = list.filter(row => /^NOT WRITTEN:/.test(written[row.id] || '')).length

        missing += problems.length
        console.log(`${name}, batch ${number}: ${list.length} rows, ${list.length - problems.length - skipped} tested, ${skipped} not written, ${problems.length} missing`)

        for (const [row, problem] of problems) console.log(`  ${row.id}: ${problem}`)
    }
}

process.exit(missing ? 1 : 0)
