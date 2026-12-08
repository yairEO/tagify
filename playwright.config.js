// @ts-check
const { defineConfig, devices } = require('@playwright/test')

// The projects are the ways to run the suite; the "test" scripts of package.json choose between them.
// The option `bundle` is defined in tests/support/fixtures.js
const chrome = devices['Desktop Chrome']
const withoutFuzz = { grepInvert: /@fuzz/ }

module.exports = defineConfig({
    testDir: './tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    // one run at a time on a machine: a second run waits for the first (tests/support/one-run-at-a-time.js)
    globalSetup: './tests/support/one-run-at-a-time.js',
    retries: process.env.CI ? 2 : 0,
    // locally: the HTML report in playwright-report/, which never opens by itself (`pnpm exec playwright show-report`).
    // In CI: failures as annotations, and a "blob" per job that the workflow merges into one HTML report for all jobs
    reporter: process.env.CI ? [['github'], ['blob']] : [['list'], ['html', { open: 'never' }]],
    use: {
        trace: 'on-first-retry',
    },

    projects: [
        // the sources of src/, loaded as ES modules: no build is needed
        { name: 'chromium', ...withoutFuzz, use: chrome },
        { name: 'firefox', ...withoutFuzz, use: { ...devices['Desktop Firefox'] } },
        { name: 'webkit', ...withoutFuzz, use: { ...devices['Desktop Safari'] } },

        // the minified bundle that gets published. It has to be built first: `pnpm run test:dist` does both
        { name: 'dist', ...withoutFuzz, use: { ...chrome, bundle: 'dist' } },

        // random sequences of actions (the tests tagged @fuzz): slow, and different on every run.
        // Never retried: a retry would use another random sequence and hide the one that failed
        { name: 'fuzz', grep: /@fuzz/, retries: 0, use: chrome },
    ],
})
