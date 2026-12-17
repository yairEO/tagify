// `pnpm run test:fix "<title>"`: everything that proves a fix, the check most likely to fail first. It stops at the first
// failure. `<title>` is the `-g` of Playwright, a regular expression, and has to match every test the fix adds or changes.
// Several titles are joined with `|`, which the Volta wrappers of Windows break on when it is typed in one.
// `--from=repeat` or `--from=all` resumes a run that was cut off at that step: the build always runs, the steps before it do not.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../..', import.meta.url)))

const built = ['dist', 'index.html', 'docs/examples/dist']
const projects = ['chromium', 'firefox', 'webkit', 'dist'].map(name => `--project=${name}`)
const playwright = 'node_modules/@playwright/test/cli.js'
const args = process.argv.slice(2)
const title = args.filter(arg => !arg.startsWith('--from=')).join('|')
const steps = ['rules', 'repeat', 'all']
const from = args.find(arg => arg.startsWith('--from='))?.slice('--from='.length) || 'rules'
const skips = name => steps.indexOf(name) < steps.indexOf(from)

const run = (command, ...args) => spawnSync(command, args, { stdio: 'inherit' }).status === 0
const step = (what, ...args) => {
    console.log(`\n== ${what}`)
    const passed = run(process.execPath, ...args)
    if (!passed) console.error(`\nFAILED: ${what}`)
    return passed
}

if (!title || !steps.includes(from)) {
    console.error(`Give the title of the tests of the fix, and optionally the step to resume at: pnpm run test:fix "#1482" ["#1366" …] [--from=${steps.slice(1).join('|')}]`)
    process.exit(1)
}

// which code this output proves, so that an output file left from an earlier run shows itself
const commit = spawnSync('git', ['log', '-1', '--format=%h %s']).stdout.toString().trim()
console.log(`${commit}, ${new Date().toISOString()}${from == 'rules' ? '' : `, resumed at "${from}"`}`)

// the build below overwrites these files, and they are restored at the end
if (!run('git', 'diff', '--quiet', 'HEAD', '--', ...built)) {
    console.error(`These files have changes, which this command would discard. Restore them first: git restore ${built.join(' ')}`)
    process.exit(1)
}

process.on('SIGINT', () => {}) // Ctrl+C ends the step that runs, and then the files are still restored

const passed = (skips('rules') || step('the rules of the test files', 'tests/support/check-tests.mjs'))
    && step('build', 'node_modules/rollup/dist/bin/rollup', '-c', '--silent')
    && (skips('repeat') || step(`"${title}", 20 times in each browser and against the build`, playwright, 'test', '-g', title, ...projects, '--repeat-each=20', '--retries=0', '--reporter=dot'))
    && step('all tests, in each browser and against the build', playwright, 'test', ...projects, '--retries=0', '--reporter=dot')

const restored = run('git', 'restore', '--', ...built)
console.log(passed ? `\nThe fix is proven${from == 'rules' ? '' : `, together with the run that reached "${from}"`}` : '\nThe fix is not proven')
process.exit(passed && restored ? 0 : 1)
