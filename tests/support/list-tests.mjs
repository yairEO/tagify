// `pnpm run list:tests`: the tests this branch adds and removes, as the "## Tests" section of its pull request.
// `pnpm run list:tests <commit>` counts from another commit than the one where the branch left origin/next, for a branch
// that was made on top of another one. Uncommitted changes count too. A renamed test is one removed and one added.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
process.chdir(root)

function run(command, args, options) {
    const { status, stdout, stderr } = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 1e9, ...options })

    if (status) {
        console.error(stderr || stdout)
        process.exit(1)
    }

    return stdout
}

// every test in the folder `cwd`, as "file: describe › title". `chromium` and `fuzz` have all of them between them
function tests(cwd) {
    const found = new Set()

    const collect = (suite, file, titles) => {
        suite.specs.forEach(spec => found.add(`${file}: ${[...titles, spec.title].join(' › ')}`))
        suite.suites?.forEach(child => collect(child, file, [...titles, child.title]))
    }

    JSON.parse(run(process.execPath, [path.join(root, 'node_modules/@playwright/test/cli.js'),
        'test', '--list', '--reporter=json', '--project=chromium', '--project=fuzz'], { cwd })).suites.forEach(suite => collect(suite, suite.file, []))

    return found
}

const base = run('git', ['merge-base', process.argv[2] || 'origin/next', 'HEAD']).trim()
// inside the repository, so that the tests of `base` find node_modules, and ignored by git
const copy = path.join(root, `test-results/list-tests-${process.pid}`)
let before

try {
    // an index of its own: the one of the repository stays as it is
    const env = { ...process.env, GIT_INDEX_FILE: path.join(copy, 'index') }

    fs.mkdirSync(copy, { recursive: true })
    run('git', ['read-tree', base], { env })
    run('git', ['checkout-index', '--all', `--prefix=${path.relative(root, copy).replaceAll('\\', '/')}/`], { env })
    before = tests(copy)
}
finally {
    fs.rmSync(copy, { recursive: true, force: true })
}

const after = tests(root)
const added = [...after].filter(test => !before.has(test))
const removed = [...before].filter(test => !after.has(test))
// a tag in a title, such as <Tags>, would be read as HTML
const markdown = test => test.replaceAll('<', '\\<')

console.log(`## Tests\n\n${added.length} added, ${removed.length} removed.\n`)
added.forEach(test => console.log(`- ${markdown(test)}`))
removed.forEach(test => console.log(`- ~~${markdown(test)}~~`))
