import { test as base, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import defaults from '../../src/parts/defaults'
import { UPDATE_DELAY } from '../../src/parts/constants'

const ROOT = path.resolve(__dirname, '../..')

// nothing listens on this address: every request to it is answered from the repository by serve(), so the tests need
// no server process and no port. A "*.localhost" host is a secure context, like the pages Tagify is normally used on
export const ORIGIN = 'http://tagify.localhost'

// CSS selectors of every class name Tagify uses, e.g. sel.tag is ".tagify__tag"
export const sel = Object.fromEntries(Object.entries(defaults.classNames).map(([key, value]) => [key, '.' + value]))

// the browser's own undo, and its redo keys. Tagify has no undo of its own: these test how it copes with the browser's.
// Each row of REDO: a redo key, and the engine in which that key redoes nothing (Playwright's WebKit redoes only with
// Shift). Type text for these tests with page.keyboard.insertText(), which is one step to undo: Chromium splits text
// typed key by key into steps by the time between the keys
export const UNDO = 'ControlOrMeta+z'
export const REDO = [{ key: 'ControlOrMeta+Shift+z' }, { key: 'Control+y', noRedoIn: 'webkit' }]
export const ALL_UNDO_KEYS = [UNDO, ...REDO.map(redo => redo.key)]

async function serve(route) {
    let file = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname))

    // the modules of src/ import each other without a file extension, which a browser cannot resolve by itself
    if (!path.extname(file)) file += '.js'

    if (file.startsWith(ROOT + path.sep) && fs.existsSync(file)) await route.fulfill({ path: file })
    else await route.fulfill({ status: 404, body: `not found: ${file}` })
}

const escapeRegExp = string => String(string).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// what mount() returns: the locators and actions tests need, so that no test has to know Tagify's markup.
// `index` is which instance of the page it drives: 0 unless `init` created several (see mount() and other())
export class TagifyDriver {
    constructor(page, index = 0) {
        const mine = `[data-test-instance="${index}"]`

        this.page = page
        this.index = index
        this.scope = page.locator(sel.namespace + mine)                   // the <tags> element
        this.input = this.scope.locator(sel.input)                        // where the user types
        this.tags = this.scope.locator(sel.tag)
        this.invalidTags = this.scope.locator(sel.tag + sel.tagNotAllowed)   // refused, but still shown (`keepInvalidTags`, or for a moment)
        this.original = page.locator(`:is(input, textarea)${mine}`)       // the field Tagify was created on
        this.dropdown = page.locator(sel.dropdown)                        // the suggestions (of whichever instance shows them)
        this.suggestions = this.dropdown.locator(sel.dropdownItem)
    }

    // the driver of another instance, when `init` returned an array of them: t.other(1) is the second
    other(index) {
        return new TagifyDriver(this.page, index)
    }

    // the tag element whose text is exactly `text`
    tag(text) {
        return this.tags.filter({ has: this.page.locator(sel.tagText, { hasText: new RegExp(`^${escapeRegExp(text)}$`) }) })
    }

    // the suggestion whose text is exactly `text`
    suggestion(text) {
        return this.suggestions.filter({ hasText: new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`) })
    }

    // puts a web component in the first tag, as a custom template may. `html` goes in its open shadow root; `isNested` puts
    // one more component around it. Locators find what is inside
    async addWebComponent(html, isNested) {
        await this.run((tagify, [html, isNested]) => {
            let parent = tagify.getTagElms()[0]
            for (const name of isNested ? ['x-outer', 'x-field'] : ['x-field'])
                parent = parent.appendChild(document.createElement(name)).attachShadow({ mode: 'open' })
            parent.innerHTML = html
        }, [html, isNested])
    }

    // waits until the suggestions list that just opened can be used. Tagify draws the list before it binds the list's
    // key and click listeners, so a key or a click that comes at once can get lost; "dropdown:show" fires after the
    // binding. `count` is which opening to wait for, counted since mount() or the last forgetEvents()
    async listReady(count = 1) {
        await expect
            .poll(() => this.run(tagify => tagify.testEvents.filter(event => event.type == 'dropdown:show').length))
            .toBeGreaterThanOrEqual(count)
    }

    // stops the clock of the page: from here on it moves only by `page.clock.runFor(…)`, so that the times between the
    // actions of a test cannot depend on how loaded the machine is. Needs `page.clock.install()` before mount()
    async pauseClock() {
        await this.page.clock.pauseAt(Date.now() + 60_000)
    }

    // lets the timers that are due run (among them Tagify's delayed update) and the clock go on, so that expectTags(),
    // events() and changes() can answer again
    async resumeClock() {
        await this.page.clock.runFor(1000)
        await this.page.clock.resume()
    }

    // real key presses, one character at a time (fill() would skip the keydown handlers).
    // Both type() and press() go to Tagify's input. While a tag is being edited, use `page.keyboard` instead.
    // `options` are those of pressSequentially(), e.g. { delay: 60 } for a pause between the characters
    async type(text, options) {
        await this.input.pressSequentially(text, options)
    }

    async press(key) {
        await this.input.press(key)
    }

    // a paste as Tagify sees it: a "paste" event that carries the text. `target` is where it happens: Tagify's
    // input unless given, e.g. the text of a tag that is being edited
    async paste(text, target = this.input) {
        await target.focus()
        await target.evaluate((node, text) => {
            const clipboardData = new DataTransfer()
            clipboardData.setData('text/plain', text)
            // Firefox ignores `clipboardData` here and reads the text from its own `dataType` and `data` members
            node.dispatchEvent(new ClipboardEvent('paste', { clipboardData, dataType: 'text/plain', data: text, bubbles: true, cancelable: true }))
        }, text)
    }

    // focuses Tagify's input and puts the caret somewhere in it, which mix mode needs all the time. `where` is one of:
    //   'start' | 'end'           the start or the end of the content
    //   { after: 'tag text' }     directly after the tag with that text  ({ before: … } likewise)
    //   { text: 'world', offset } inside the first piece of plain text that contains "world": `offset` characters after
    //                             where "world" starts. Without `offset`: directly after "world"
    async caret(where) {
        await this.page.evaluate(([index, where]) => {
            const tagify = window.tagifies[index]
            const input = tagify.DOM.input
            const range = document.createRange()
            const tagWithText = text => tagify.getTagElms().find(tag => tag.querySelector(tagify.settings.classNames.tagTextSelector)?.textContent == text)

            input.focus()

            if (where == 'start') range.setStart(input, 0)
            // in mix mode the content ends with a <br> that is not part of the text: the end is before it
            else if (where == 'end') input.lastChild?.nodeName == 'BR' ? range.setStartBefore(input.lastChild) : range.setStart(input, input.childNodes.length)
            else if (where.after != null || where.before != null) {
                const tag = tagWithText(where.after ?? where.before)

                if (!tag) throw new Error(`caret(): there is no tag with the text "${where.after ?? where.before}"`)

                where.after != null ? range.setStartAfter(tag) : range.setStartBefore(tag)
            }
            else {
                // only text of the input itself counts, not the text inside tags
                const node = [...input.childNodes].find(node => node.nodeType == Node.TEXT_NODE && node.data.includes(where.text))

                if (!node) throw new Error(`caret(): no plain text of the input contains "${where.text}"`)

                range.setStart(node, node.data.indexOf(where.text) + (where.offset ?? where.text.length))
            }

            range.collapse(true)
            getSelection().removeAllRanges()
            getSelection().addRange(range)
        }, [this.index, where])
    }

    // runs a function inside the page with the Tagify instance, e.g. t.run(tagify => tagify.addTags('a')).
    // Like `init` of mount(), the function cannot see variables of the test: pass those through `arg`
    run(fn, arg) {
        return this.page.evaluate(([index, fn, arg]) => new Function(`return (${fn})`)()(window.tagifies[index], arg), [this.index, fn.toString(), arg])
    }

    // starts recording every tag element that is added to the <tags> element from now on, also one that is removed again
    // at once (a refused tag is shown for a moment). addedTags() gives the texts of those tags, oldest first
    async watchTags() {
        await this.run(tagify => {
            const tagClass = tagify.settings.classNames.tag.split(' ')[0]

            tagify.testAddedTags = []
            new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
                if (node.classList?.contains(tagClass)) tagify.testAddedTags.push(node.textContent.trim())
            }))).observe(tagify.DOM.scope, { childList: true })
        })
    }

    addedTags() {
        return this.run(tagify => tagify.testAddedTags)
    }

    // Tagify writes the field and fires "change" UPDATE_DELAY ms after the last change, from a timer. A timer set
    // later with the same delay fires later, so after this wait that update has run.
    // While `page.clock` is paused no timer fires, and this (with events() and changes()) never answers: let the time
    // pass with `page.clock.runFor(…)`, and read with `t.run(tagify => tagify.testEvents)`, which does not wait
    settled(read) {
        return this.page.evaluate(([index, read, delay]) =>
            new Promise(resolve => setTimeout(() => resolve(new Function(`return (${read})`)()(window.tagifies[index])), delay)), [this.index, read.toString(), UPDATE_DELAY])
    }

    // the events Tagify fired since mount(), oldest first, as { type, data, message, value }: `data` is the tag's data,
    // `message` is the reason an "invalid" event gives, `value` is what "change" and "input" carry. Pass event names to
    // keep only those. It answers after Tagify's delayed update (see settled()): an event that is absent from the
    // answer did not fire, it is not merely late
    async events(...types) {
        const events = await this.settled(tagify => tagify.testEvents)

        return types.length ? events.filter(event => types.includes(event.type)) : events
    }

    // the value the original field had at each native "change" event it fired since mount(), oldest first.
    // The listener is added before Tagify is created, so this also sees a "change" fired during creation
    changes() {
        return this.settled(tagify => tagify.DOM.originalInput.testChanges)
    }

    // forgets the events and changes so far, for a test that first sets something up and then asserts what one action fires
    async forgetEvents() {
        await this.settled(tagify => { tagify.testEvents.length = tagify.DOM.originalInput.testChanges.length = 0 })
    }

    // the one assertion for "these are the tags now". It checks the three places that must agree: the tag elements,
    // `tagify.value`, and the value of the original field. It waits, because Tagify animates and debounces.
    // A tag that was refused but is still shown is not one of the tags: assert those with `invalidTags`
    async expectTags(...values) {
        await expect
            .poll(() => this.page.evaluate(index => {
                const tagify = window.tagifies[index]
                const { settings } = tagify
                const value = tagify.value.map(tag => tag.value)
                const refused = settings.classNames.tagNotAllowed.split(' ')[0]
                const texts = tagify.getTagElms()
                    .filter(tag => !tag.classList.contains(refused))
                    .map(tag => tag.querySelector(settings.classNames.tagTextSelector).textContent)
                // in mix mode, or with a custom format, the field holds something a test must check by itself
                const isJSON = settings.mode != 'mix' && !settings.originalInputValueFormat
                let field = value

                // something else may have just written the field, and Tagify has not read it yet: then it is not JSON
                try { if (isJSON) field = JSON.parse(tagify.DOM.originalInput.value || '[]').map(tag => tag.value) }
                catch (error) { field = tagify.DOM.originalInput.value }

                return { 'tag elements': texts, 'tagify.value': value, 'original field': field }
            }, this.index))
            .toEqual({ 'tag elements': values, 'tagify.value': values, 'original field': values })
    }
}

// marks the page as dirty once a test calls something that a later navigation does not undo
function keepsState(shared) {
    const { page } = shared
    const calls = [[page, 'route'], [page.context(), 'newCDPSession'], [page, 'setViewportSize'], [page, 'addInitScript'], [page, 'emulateMedia'],
        [page, 'exposeFunction'], [page.clock, 'install'], [page.mouse, 'down'], [page.keyboard, 'down']]

    for (const [object, name] of calls) {
        const original = object[name]
        object[name] = function (...args) { shared.dirty = true; return original.apply(this, args) }
    }
}

async function empty(page) {
    page.removeAllListeners('console')
    page.removeAllListeners('dialog')
    await page.mouse.move(0, 0)
    // about:blank, where a test that loaded nothing still is, has no storage
    await page.evaluate(() => { if (location.origin != 'null') { localStorage.clear(); sessionStorage.clear() } })
    // ends the timers of this test, so that none of their errors reaches the next one
    await page.goto('about:blank')
}

async function closeShared(shared) {
    const context = shared.page.context()
    shared.page = null
    await context.close()
}

export const test = base.extend({
    // which build the tests run against: 'src' (the ES modules of src/, as they are) or 'dist' (the bundle dist/tagify.js)
    bundle: ['src', { option: true }],

    // the page that the tests of a worker hand on to each other (see `page`)
    shared: [async ({}, use) => { await use({ page: null }) }, { scope: 'worker' }],

    // opening a page takes longer than most tests, so a test gets the page of the test before it, emptied. A page that
    // cannot be emptied is closed instead, and the next test opens a new one: see keepsState() and the end of this fixture
    page: async ({ browser, userAgent, shared }, use, testInfo) => {
        if (shared.page && shared.userAgent != userAgent) await closeShared(shared)

        if (!shared.page) {
            const page = await (await browser.newContext()).newPage()

            Object.assign(shared, { page, userAgent, errors: [], dirty: false })
            page.on('pageerror', error => shared.errors.push(error.message))
            await page.route(ORIGIN + '/**', serve)
            keepsState(shared)
        }

        const { page } = shared

        await use(page)

        const errors = shared.errors.splice(0)

        if (shared.dirty || errors.length || testInfo.errors.length || page.isClosed()) await closeShared(shared)
        else {
            // WebKit once did not answer here for 30 s (1 in about 7,000 tests): such a page is given up, not waited for
            const emptied = await Promise.race([
                empty(page).then(() => true, () => false),
                new Promise(resolve => setTimeout(resolve, 5000, false)),
            ])

            if (emptied) shared.errors.length = 0
            else closeShared(shared).catch(() => {})
        }

        // no test may leave an uncaught exception behind, whatever else it asserts
        expect(errors, 'uncaught errors in the page').toEqual([])
    },

    // mount(html, init?, arg?) puts `html` in an empty page, creates Tagify on its first <input> or <textarea> and returns a
    // TagifyDriver. `init` runs inside the page, so it can use functions as settings but cannot see variables of the test:
    // pass those through `arg`, e.g. mount('<input>', (el, mode) => new Tagify(el, { mode }), 'select').
    // `init` may create several instances and return them as an array: the driver is for the first, t.other(1) for the next.
    // The instances are `window.tagifies`, and `window.tagify` is the first. Events are recorded from then on (see events())
    mount: async ({ page, bundle }, use) => {
        await use(async (html, init = el => new Tagify(el), arg) => {
            await page.goto(ORIGIN + '/tests/support/harness.html')
            await page.addStyleTag({ url: `/${bundle}/tagify.css` })

            if (bundle == 'dist') await page.addScriptTag({ url: '/dist/tagify.js' })
            else await page.evaluate(async () => { window.Tagify = (await import('/src/tagify.js')).default })

            await page.evaluate(([html, init, arg]) => {
                document.body.innerHTML = html

                // before Tagify exists, so that a "change" fired while it is created is seen too (see changes())
                document.querySelectorAll('input, textarea').forEach(field => {
                    field.testChanges = []
                    field.addEventListener('change', () => field.testChanges.push(field.value))
                })

                window.tagifies = [].concat(new Function(`return (${init})`)()(document.querySelector('input, textarea'), arg))
                window.tagify = window.tagifies[0]

                window.tagifies.forEach((tagify, index) => {
                    // how a driver finds the elements of its own instance
                    tagify.DOM.scope.dataset.testInstance = tagify.DOM.originalInput.dataset.testInstance = index

                    tagify.testEvents = []
                    // "dblclick" is an event of Tagify that its own list of events leaves out
                    tagify.on([...new Set([...tagify.customEventsList, 'dblclick'])].join(' '), ({ type, detail }) =>
                        tagify.testEvents.push({ type, data: detail.data && tagify.getCleanValue([detail.data])[0], message: detail.message, value: detail.value }))
                })
            }, [html, init.toString(), arg])

            // Tagify finishes loading the initial value UPDATE_DELAY ms after it was created, and until then a change fires
            // no "change" event. Tests start after that, so none depends on it; a test about that moment acts inside `init`
            await page.evaluate(delay => new Promise(resolve => setTimeout(resolve, delay)), UPDATE_DELAY)

            return new TagifyDriver(page)
        })
    },
})

export { expect }
