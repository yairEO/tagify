// `pnpm run check:tests`: the rules of the test files that no test run checks. Exits 1 when one is broken. CI runs it too.
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../..', import.meta.url)))

// each row: a call that is not used in a test, and what is used instead
const banned = [
    [/\bwaitForTimeout\b/, 'wait for a state, not for a time'],
    [/\.only\(/, 'it skips every other test'],
    [/\.fill\(/, 'type with t.type(), so that Tagify gets the key events'],
    [/\btest\.fixme\b/, 'mark a known defect with test.fail(), which still runs the test'],
]
let failed = false

for (const file of fs.readdirSync('tests').filter(name => name.endsWith('.spec.js')))
    fs.readFileSync(`tests/${file}`, 'utf8').split('\n').forEach((line, index) => {
        for (const [call, instead] of banned)
            if (call.test(line)) {
                failed = true
                console.error(`tests/${file}:${index + 1}: ${line.trim()}\n  ${instead}`)
            }
    })

// every row of the catalogue of scenarios still has its test: a renamed or deleted test shows here
for (const scope of [[], ['deferred']]) {
    const { status, stdout, stderr } = spawnSync(process.execPath,
        ['openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs', ...scope], { encoding: 'utf8' })

    if (status) {
        failed = true
        console.error(stderr + stdout.split('\n').filter(line => /^  |[1-9]\d* missing/.test(line)).join('\n'))
    }
}

if (!failed) console.log('The test files follow the rules, and every scenario has its test')
process.exit(failed ? 1 : 0)
