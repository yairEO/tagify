// `pnpm run test:fix "<title>"`: everything that proves a fix, the check most likely to fail first. It stops at the first
// failure. `<title>` is the `-g` of Playwright, a regular expression, and has to match every test the fix adds or changes.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../..', import.meta.url)))

const built = ['dist', 'index.html', 'docs/examples/dist']
const projects = ['chromium', 'firefox', 'webkit', 'dist'].map(name => `--project=${name}`)
const playwright = 'node_modules/@playwright/test/cli.js'
const [title] = process.argv.slice(2)

const run = (command, ...args) => spawnSync(command, args, { stdio: 'inherit' }).status === 0
const step = (what, ...args) => {
    console.log(`\n== ${what}`)
    const passed = run(process.execPath, ...args)
    if (!passed) console.error(`\nFAILED: ${what}`)
    return passed
}

if (!title) {
    console.error('Give the title of the tests of the fix: pnpm run test:fix "#1482"')
    process.exit(1)
}

// the build below overwrites these files, and they are restored at the end
if (!run('git', 'diff', '--quiet', 'HEAD', '--', ...built)) {
    console.error(`These files have changes, which this command would discard. Restore them first: git restore ${built.join(' ')}`)
    process.exit(1)
}

process.on('SIGINT', () => {}) // Ctrl+C ends the step that runs, and then the files are still restored

const passed = step('the rules of the test files', 'tests/support/check-tests.mjs')
    && step('build', 'node_modules/rollup/dist/bin/rollup', '-c', '--silent')
    && step(`"${title}", 20 times in each browser and against the build`, playwright, 'test', '-g', title, ...projects, '--repeat-each=20', '--retries=0', '--reporter=dot')
    && step('all tests, in each browser and against the build', playwright, 'test', ...projects, '--retries=0', '--reporter=dot')

const restored = run('git', 'restore', '--', ...built)
console.log(passed ? '\nThe fix is proven' : '\nThe fix is not proven')
process.exit(passed && restored ? 0 : 1)
