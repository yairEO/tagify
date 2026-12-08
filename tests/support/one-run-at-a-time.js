// One Playwright run at a time on a machine. Two runs at once share its processors and overload the browsers: on
// 2026-12-08 two agents each ran the suite and WebKit crashed in the middle of one of them. The global setup of
// playwright.config.js takes a lock, a folder in the system's temporary folder, before the first browser starts:
// a second run waits for the first to end. The lock records the process of the run that holds it; a lock whose
// process is gone (a run that was killed) is taken over. CI runs every job on its own machine, so there it does nothing.
const fs = require('fs')
const os = require('os')
const path = require('path')

const lock = path.join(os.tmpdir(), 'tagify-playwright-run.lock')
const owner = path.join(lock, 'pid')

// `process.kill` with the signal 0 only checks that the process exists; EPERM means it exists under another user
const running = pid => {
    try { process.kill(pid, 0); return true }
    catch (error) { return error.code == 'EPERM' }
}

// the process that holds the lock, or 0 when it is gone. A lock just created has no `pid` file for a moment: it
// counts as held until it is ten seconds old
const holder = () => {
    try {
        const pid = Number(fs.readFileSync(owner, 'utf8'))
        return running(pid) ? pid : 0
    }
    catch {
        try { return Date.now() - fs.statSync(lock).mtimeMs < 10000 ? -1 : 0 }
        catch { return -1 }
    }
}

module.exports = async () => {
    if (process.env.CI) return

    let told = false

    for (;;) {
        try {
            fs.mkdirSync(lock)
            fs.writeFileSync(owner, String(process.pid))
            break
        }
        catch (error) {
            if (error.code != 'EEXIST') throw error
        }

        const pid = holder()

        // gone: move the lock aside and remove it. Only one waiter can move it; the others try again
        if (!pid) {
            const stale = `${lock}.${process.pid}`
            try { fs.renameSync(lock, stale); fs.rmSync(stale, { recursive: true, force: true }) }
            catch {}
            continue
        }

        if (!told) {
            console.log(`Another Playwright run${pid > 0 ? ` (process ${pid})` : ''} is running on this machine; waiting for it to end. Lock: ${lock}`)
            told = true
        }

        await new Promise(resolve => setTimeout(resolve, 2000))
    }

    // the function that the global setup returns is the global teardown
    return () => fs.rmSync(lock, { recursive: true, force: true })
}
