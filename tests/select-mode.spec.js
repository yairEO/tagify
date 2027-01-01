import { test, expect, sel, UNDO, REDO } from './support/fixtures'

const active = new RegExp(sel.dropdownItemActive.slice(1))

// select mode: at most one tag, chosen from the list like in a <select>
const select = (el, settings) => new Tagify(el, { mode: 'select', whitelist: ['apple', 'banana', 'cherry'], ...settings })

// the text of the selected value. A click on it, not on the scope: with a short value the centre of the scope is the
// X button, and a click there removes the tag
const valueText = t => t.scope.locator(sel.tagText)

// the list listens to keys from a timer set when it opens, and "dropdown:show" is fired from a timer set after that one:
// once the event fired, a key reaches the list
const listListens = t => expect.poll(() => t.run(tagify => tagify.testEvents.some(event => event.type == 'dropdown:show'))).toBe(true)

const eventTypes = async (t, ...types) => (await t.events(...types)).map(event => event.type)
const editEvents = async t => (await eventTypes(t)).filter(type => type.startsWith('edit:'))

// the warnings and errors the page logs from now on. Firefox warns that `cloneEvent` reads deprecated properties of the
// event: that is not what these tests are about
function consoleProblems(page) {
    const messages = []

    page.on('console', message => {
        if (['warning', 'error'].includes(message.type()) && !/deprecated/i.test(message.text())) messages.push(message.text())
    })

    return messages
}

test('creating it on a field with a value gives the scope its class, one tag, and fires no "change"', async ({ mount }) => {
    const t = await mount('<input value="a">', select, { whitelist: ['a', 'b'] })

    await expect(t.scope).toHaveClass(new RegExp(sel.selectMode.slice(1)))
    await t.expectTags('a')
    expect(await t.changes()).toEqual([])
})

test('#1147 without a `dropdown` setting, a click opens the list and a click on an item selects it, once', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] }))

    await t.input.click()
    await expect(t.suggestions).toHaveCount(2)
    await t.suggestion('b').click()

    await t.expectTags('b')
    await expect(t.dropdown).toHaveCount(0)
    expect(await eventTypes(t, 'dropdown:select', 'add')).toEqual(['dropdown:select', 'add'])
    expect(await t.changes()).toEqual(['[{"value":"b"}]'])
    expect(await editEvents(t)).toEqual([])
})

test.describe('#1432 a click opens the list, without a warning', () => {
    // each row: the field, and what is clicked
    const cases = [
        ['an empty field', '<input>', t => t.input],
        ['a field with a value', '<input value="a">', valueText],
    ]

    for (const [title, html, target] of cases)
        test(`#1432 a click on ${title} opens the list, without a warning`, async ({ mount, page }) => {
            const messages = consoleProblems(page)
            const t = await mount(html, select, { whitelist: ['a', 'b'] })

            await target(t).click()

            await expect(t.suggestions).toHaveText(['a', 'b'])
            await t.events()
            expect(messages).toEqual([])
        })
})

test('reaching the field with Tab focuses its input and opens the list', async ({ mount, page }) => {
    const t = await mount('<button>before</button><input>', select, { whitelist: ['a', 'b'] })

    await page.getByRole('button', { name: 'before' }).focus()
    await page.keyboard.press('Tab')

    await expect(t.input).toBeFocused()
    await expect(t.suggestions).toHaveText(['a', 'b'])
})

test('#1437 clicking a field with an empty whitelist throws nothing', async ({ mount, page }) => {
    // it throws only when the click comes within 500 ms of the focus, so the clock of the page stands still
    await page.clock.install()

    const t = await mount('<input>', select, { whitelist: [] })

    await page.clock.pauseAt(Date.now() + 60_000)
    await t.input.click()
    await page.clock.runFor(300)
    await t.type('a')

    await expect(t.input).toBeFocused()
})

test('a second click on the empty input, within 500 ms of the focus and after Escape, throws nothing and opens the list again', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

    await page.clock.pauseAt(Date.now() + 60_000)
    await t.input.click()
    await page.clock.runFor(50)
    await t.press('Escape')
    await page.clock.runFor(200)
    await t.input.click()
    await page.clock.runFor(50)

    await expect(t.suggestions).toHaveCount(2)
})

test('#1400 #894 Backspace deletes one character while filtering', async ({ mount }) => {
    const t = await mount('<input>', select)

    await t.input.click()
    await t.type('app')
    await t.press('Backspace')

    await expect(t.input).toHaveText('ap')
})

test.describe('choosing another option', () => {
    async function chooseBanana(mount) {
        const t = await mount('<input value="apple">', select)

        await t.scope.click()
        await t.suggestion('banana').click()

        return t
    }

    test('#1142 replaces the selection and fires "change" once, with the new value', async ({ mount }) => {
        const t = await chooseBanana(mount)

        await t.expectTags('banana')
        expect(await t.changes()).toEqual(['[{"value":"banana"}]'])
    })

    test('fires no "edit:…" event: a selection is not an edit', async ({ mount }) => {
        const t = await chooseBanana(mount)

        await t.expectTags('banana')
        expect((await t.events()).map(event => event.type).filter(type => type.startsWith('edit:'))).toEqual([])
    })

    test('#1142 choosing twice in an empty field fires "change" twice, never with an empty value', async ({ mount, page }) => {
        // the pause after each selection: for 100 ms after the list closed, Tagify still counts it as open
        await page.clock.install()

        const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

        await t.input.click()
        await t.suggestion('a').click()
        await page.clock.runFor(300)
        await valueText(t).click()
        await t.suggestion('b').click()
        await page.clock.runFor(300)

        await t.expectTags('b')
        expect(await t.changes()).toEqual(['[{"value":"a"}]', '[{"value":"b"}]'])
    })

    test('a click on the text of the value, then on another item, fires no "edit:…" event, and "change" once', async ({ mount }) => {
        const t = await mount('<input value="a">', select, { whitelist: ['a', 'b'] })

        await valueText(t).click()
        await t.suggestion('b').click()

        await t.expectTags('b')
        expect(await editEvents(t)).toEqual([])
        expect(await t.events('dropdown:select')).toHaveLength(1)
        expect(await t.events('add')).toHaveLength(1)
        expect(await t.changes()).toEqual(['[{"value":"b"}]'])
    })
})

test.describe('the keyboard and the list', () => {
    test('Enter on the highlighted option selects it, and fires "add" once', async ({ mount }) => {
        const t = await mount('<input>', select)

        await t.input.click()
        await t.type('b')
        await expect(t.suggestions).toHaveText(['banana'])
        await expect(t.suggestion('banana')).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('banana')
        await expect(t.input).toHaveText('')
        expect((await t.events('add')).map(event => event.data.value)).toEqual(['banana'])
    })

    test('ArrowDown moves the highlight to the next option, and Enter selects it', async ({ mount }) => {
        const t = await mount('<input>', select)

        await t.input.click()
        await expect(t.suggestion('apple')).toHaveClass(active)
        await t.press('ArrowDown')
        await expect(t.suggestion('banana')).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('banana')
    })

    test('Escape closes the list and keeps the value', async ({ mount, page }) => {
        const t = await mount('<input value="a">', select, { whitelist: ['a', 'b'] })

        await valueText(t).click()
        await expect(t.suggestions).toHaveCount(2)
        await listListens(t)
        await page.keyboard.press('Escape')

        await expect(t.dropdown).toHaveCount(0)
        await t.expectTags('a')
    })
})

test.describe('typed text', () => {
    // each row: how the typing ends
    const endings = [
        ['Enter', (t, page) => t.press('Enter')],
        ['a click outside', (t, page) => page.mouse.click(700, 500)],
    ]

    for (const [ending, end] of endings)
        test(`text that matches no option becomes the value on ${ending}`, async ({ mount, page }) => {
            // for 100 ms after the list closed, Tagify still counts it as open and leaves the key to it. The clock stands
            // still and moves only by runFor(), so that a loaded machine cannot shift these times
            await page.clock.install()

            const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

            await page.clock.pauseAt(Date.now() + 60_000)
            await t.input.click()
            await page.clock.runFor(50)
            await t.type('xyz')
            await page.clock.runFor(300)
            await end(t, page)
            await page.clock.runFor(1000)
            await page.clock.resume()

            await t.expectTags('xyz')
            expect(await t.events('add')).toHaveLength(1)
        })

    for (const [ending, end] of endings)
        test(`#466 with \`enforceWhitelist\`, text that matches no option is discarded on ${ending}`, async ({ mount, page }) => {
            await page.clock.install()

            const t = await mount('<input>', select, { enforceWhitelist: true, whitelist: ['aaa', 'bbb'] })

            await page.clock.pauseAt(Date.now() + 60_000)
            await t.input.click()
            await page.clock.runFor(50)
            await t.type('zzz')
            await page.clock.runFor(300)
            await end(t, page)
            await page.clock.runFor(1000)
            await page.clock.resume()

            await t.expectTags()
            await expect(t.tags).toHaveCount(0)
            await expect(t.input).toHaveText('')
            expect(await t.events('add')).toEqual([])
        })

    test('Enter right after the typing, while the clock stands still, selects the text', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

        await page.clock.pauseAt(Date.now() + 60_000)
        await t.input.click()
        await page.clock.runFor(50)
        await t.type('xyz')
        await page.clock.runFor(20)
        await t.press('Enter')
        await page.clock.runFor(1000)

        await t.expectTags('xyz')
    })
})

test('#903 #390 with `enforceWhitelist`, Tab on text that matches nothing discards it and moves to the next field', async ({ mount, page }) => {
    // What Tab does here depends on how much time passed since the typing: in Firefox it does leave the field after a
    // pause of two seconds. So the test controls the clock of the page: it stands still, and moves only by runFor()
    await page.clock.install()

    const t = await mount('<input><button>next</button>', select, { enforceWhitelist: true, whitelist: ['a', 'b'] })

    await page.clock.pauseAt(Date.now() + 60_000)
    await t.input.click()
    await page.clock.runFor(50)
    await t.type('zz')
    await page.clock.runFor(50)
    await t.press('Tab')
    await page.clock.runFor(1000)

    await t.expectTags()
    await expect(t.input).toHaveText('')
    await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
})

// puts the caret at the end of the text of the value, as a click there does not do in every engine
const caretAtEndOfValue = t => valueText(t).evaluate(text => {
    const range = document.createRange()

    range.selectNodeContents(text)
    range.collapse(false)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
})

test.describe('leaving the field', () => {
    test('#1296 #313 Tab while the list is open moves to the next field and closes the list', async ({ mount, page }) => {
        const t = await mount('<input><button>next</button>', select, { whitelist: ['a', 'b'] })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.press('Tab')

        await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
        await t.expectTags()
        await expect(t.dropdown).toHaveCount(0)
        expect(await t.events('dropdown:hide')).toHaveLength(1)
        await expect(t.scope).not.toHaveClass(new RegExp(sel.focus.slice(1)))
    })

    test('#394 #390 Tab after a selection moves to the next field, which keeps the focus', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input><input id="next">', select, { whitelist: ['a', 'b'] })

        await t.input.click()
        await t.suggestion('a').click()
        // the input is hidden after the selection: the key goes to wherever the focus is
        await page.keyboard.press('Tab')

        await expect(page.locator('#next')).toBeFocused()
        await page.clock.runFor(500)
        await expect(page.locator('#next')).toBeFocused()
        expect(await t.events('add')).toHaveLength(1)
        await t.expectTags('a')
    })

    test('#903 with `enforceWhitelist`, Tab after a selection moves to the next field', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input><input id="next">', select, { enforceWhitelist: true, whitelist: ['a', 'b'] })

        await t.input.click()
        await t.suggestion('a').click()
        await page.clock.runFor(200)
        await page.keyboard.press('Tab')

        await expect(page.locator('#next')).toBeFocused()
        await t.expectTags('a')
    })

    test('#1340 a click outside closes the list and keeps the value', async ({ mount, page }) => {
        const t = await mount('<input value="a">', select, { whitelist: ['a', 'b'] })

        await valueText(t).click()
        await expect(t.suggestions).toHaveCount(2)
        await page.mouse.click(700, 500)

        await expect(t.dropdown).toHaveCount(0)
        await expect(t.scope).not.toHaveClass(new RegExp(sel.focus.slice(1)))
        await t.expectTags('a')
    })

    // selects `item`, clicks outside and lets 1.5 s pass: the selection must still be there
    async function selectAndLeave(mount, page, whitelist, item) {
        await page.clock.install()

        const t = await mount('<input>', select, { whitelist })

        await t.input.click()
        await t.suggestion(item).click()
        await page.mouse.click(700, 500)
        await page.clock.runFor(1500)

        await t.expectTags(item)

        return t
    }

    test('#1056 the selection stays after a click outside', async ({ mount, page }) => {
        await selectAndLeave(mount, page, ['a', 'b'], 'a')
    })

    test('#1192 the selection 0 stays after a click outside, and the field stays valid', async ({ mount, page }) => {
        const t = await selectAndLeave(mount, page, [{ value: 0 }, { value: 1 }, { value: 2 }], '0')

        await expect(t.scope).not.toHaveClass(new RegExp(sel.tagInvalid.slice(1)))
    })

    test('#561 the window losing and getting back the focus after a selection keeps it, and the list closed', async ({ mount, page }) => {
        const t = await mount('<input>', select, { whitelist: ['a', 'b', 'c'] })

        await t.input.click()
        await t.suggestion('b').click()
        await t.expectTags('b')
        await page.evaluate(() => { window.dispatchEvent(new Event('blur')); window.dispatchEvent(new Event('focus')) })

        await t.expectTags('b')
        await expect(t.dropdown).toHaveCount(0)
        expect(await t.events('dropdown:hide')).toHaveLength(1)
    })
})

test.describe('keys pressed in another field, after the text of the value was edited', () => {
    const mountAnn = async (mount, settings) => {
        const t = await mount('<input value="Ann"><input id="next">', select, { whitelist: ['Ann', 'Bob'], ...settings })

        // a field before Tagify, which WebKit focuses when Tab does not go on from the field
        await t.page.evaluate(() => document.body.insertAdjacentHTML('afterbegin', '<input id="previous">'))
        await valueText(t).click()
        await t.listReady()
        await caretAtEndOfValue(t)
        return t
    }

    // presses the keys that choose another option while Tagify has the focus
    const expectNothingChanges = async (t, value) => {
        await expect(t.page.locator('#next')).toBeFocused()
        await t.forgetEvents()
        for (const key of ['ArrowDown', 'ArrowDown', 'Enter']) await t.page.keyboard.press(key)

        await t.expectTags(value)
        expect(await t.events()).toEqual([])
    }

    // each row: what is typed at the end of the text before Tab, and the value it leaves
    for (const [typed, value] of [['', 'Ann'], ['x', 'Annx']])
        test(`#1649 change nothing after Tab, with ${typed ? 'a text typed' : 'nothing typed'} in the value`, async ({ mount, page }) => {
            const t = await mountAnn(mount)

            await page.keyboard.type(typed)
            await page.keyboard.press('Tab')

            await expect(t.scope).not.toHaveClass(new RegExp(sel.focus.slice(1)))
            await expectNothingChanges(t, value)
        })

    // each row: the mode, how the text is edited, and the other field
    for (const [mode, click, next] of [['select', 'click', '<input id="next">'], [null, 'dblclick', '<div id="next" contenteditable>text</div>']])
        test(`#1649 change nothing after Enter, when a listener of "change" focuses that field, in ${mode ?? 'normal'} mode`, async ({ mount, page }) => {
            const t = await mount('<input value="Ann">' + next, select, { mode, whitelist: ['Ann', 'Bob'], dropdown: { enabled: 0 } })

            await t.run(tagify => { tagify.on('change', () => document.querySelector('#next').focus()) })
            await valueText(t)[click]()
            await t.listReady()
            await caretAtEndOfValue(t)
            await page.keyboard.type('x')
            await page.keyboard.press('Enter')

            await expectNothingChanges(t, 'Annx')
        })

    for (const mode of ['open', 'closed'])
        test(`#1774 ArrowDown and Backspace pressed in a field of a web component that a listener of "change" focuses after Enter reach only that field, with its shadow root ${mode}`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b"><x-next></x-next>', (el, mode) => {
                const root = document.querySelector('x-next').attachShadow({ mode })

                root.innerHTML = '<input type="number" value="12">'
                window.field = root.firstChild
                return new Tagify(el, { whitelist: ['x', 'y'], callbacks: { change: () => window.field.focus() } })
            }, mode)

            await t.tag('a').dblclick()
            await page.keyboard.type('z')
            await page.keyboard.press('Enter')
            await expect(page.locator('x-next')).toBeFocused()
            await page.keyboard.press('ArrowDown')

            await expect.poll(() => page.evaluate(() => window.field.value)).toBe('11')
            expect(await t.settled(tagify => tagify.state.dropdown.query != null)).toBe(false)

            await page.keyboard.press('End')
            await page.keyboard.press('Backspace')

            await expect.poll(() => page.evaluate(() => window.field.value)).toBe('1')
            await t.expectTags('az', 'b')
        })

    test('ArrowDown opens the list when a web component that shows Tagify in its <slot> has the focus after Enter', async ({ mount, page }) => {
        const t = await mount('<x-dialog><input value="a"></x-dialog>', el => {
            const root = document.querySelector('x-dialog').attachShadow({ mode: 'open' })

            root.innerHTML = '<x-panel tabindex="-1"><slot></slot></x-panel>'
            return new Tagify(el, { whitelist: ['x', 'y'], callbacks: { change: () => root.firstChild.focus() } })
        })

        await t.tag('a').dblclick()
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await expect(page.locator('x-panel')).toBeFocused()
        await page.keyboard.press('ArrowDown')

        await expect(t.dropdown).toBeVisible()
    })

    // each row: where Tagify is. The browser names the web component when a box in its closed shadow root has the focus
    for (const [where, nested] of [['in the web component', false], ['in the shadow root of another one inside it', true]])
        test(`ArrowDown opens the list when a box in a closed shadow root around Tagify has the focus after Enter, with Tagify ${where}`, async ({ mount, page }) => {
            const t = await mount('<x-dialog><x-form><input value="a"></x-form></x-dialog>', (el, nested) => {
                const root = document.querySelector('x-dialog').attachShadow({ mode: 'closed' })

                root.innerHTML = '<div tabindex="-1"><slot></slot></div>'
                nested && document.querySelector('x-form').attachShadow({ mode: 'open' }).append(el)
                return new Tagify(el, { whitelist: ['x', 'y'], callbacks: { change: () => root.firstChild.focus() } })
            }, nested)

            await t.tag('a').dblclick()
            await page.keyboard.type('z')
            await page.keyboard.press('Enter')
            await expect(page.locator('x-dialog')).toBeFocused()
            await page.keyboard.press('ArrowDown')

            await expect(t.dropdown).toBeVisible()
        })

    // each row: the text typed, and the value it leaves: "Annz" is refused
    for (const [typed, value] of [['x', 'Annx'], ['z', 'Ann']])
        test(`#1649 Tab after Enter goes on from the field, with a text that is ${typed == 'z' ? 'refused' : 'saved'}`, async ({ mount, page }) => {
            const t = await mountAnn(mount, { blacklist: ['Annz'] })

            await page.keyboard.type(typed)
            await page.keyboard.press('Enter')
            await t.expectTags(value)
            await page.keyboard.press('Tab')

            await expect(page.locator('#next')).toBeFocused()
        })

    test('#1649 a script that focuses another field during the edit closes the list', async ({ mount, page }) => {
        const t = await mountAnn(mount)

        await expect(t.dropdown).toBeVisible()
        await page.evaluate(() => document.querySelector('#next').focus())

        await expect(t.dropdown).toHaveCount(0)
        await expectNothingChanges(t, 'Ann')
    })
})

test.describe('text typed over the selected value, which Chromium blurs while its tag is replaced', () => {
    const typeInAnn = async (mount, page) => {
        const t = await mount('<input value="Ann">', select, { whitelist: ['Ann', 'Bob'] })

        await valueText(t).click()
        await t.listReady()
        await caretAtEndOfValue(t)
        await page.keyboard.type('z')
        await expect(valueText(t)).toHaveText('Annz')
        await t.forgetEvents()
        return t
    }

    test('#1639 is dropped by Escape', async ({ mount, page }) => {
        const t = await typeInAnn(mount, page)

        await page.keyboard.press('Escape')

        await t.expectTags('Ann')
        expect(await t.events('add', 'change')).toEqual([])
    })

    test('#1639 is dropped by replaceTag(), which sets the new value', async ({ mount, page }) => {
        const t = await typeInAnn(mount, page)

        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'Bob' }) })

        await t.expectTags('Bob')
        expect(await t.events('add')).toEqual([])
    })
})

test.describe('#1674 Tab goes on from where the focus is in the value', () => {
    // each row: what is in the tag, the settings, and what Tab, then Shift+Tab, stop on between the fields before and after Tagify
    for (const [title, field, settings, stops, stopsBack] of [
        ['a field in the tag', '<input class="field">', {}, [sel.tagText, '.field'], ['.field', sel.tagText]],
        ['`a11y.focusableTags`', '', { a11y: { focusableTags: true } }, [sel.tag], [sel.tagText, sel.tagX, sel.tag]],
    ])
        test(`with ${title}, and Shift+Tab gets back out of the field`, async ({ mount, page }) => {
            const t = await mount('<input value="a"><input id="next">', select, settings)

            await page.evaluate(() => document.body.insertAdjacentHTML('afterbegin', '<input id="previous">'))
            await t.tags.evaluate((tag, field) => tag.insertAdjacentHTML('beforeend', field), field)
            await page.locator('#previous').focus()

            for (const [key, elements] of [['Tab', [...stops, '#next']], ['Shift+Tab', [...stopsBack, '#previous']]])
                for (const element of elements) {
                    await page.keyboard.press(key)
                    await expect(page.locator(element)).toBeFocused()
                }

            await t.expectTags('a')
        })

    test('from a × that a custom template puts last, it closes the list, and keys in the next field change nothing', async ({ mount, page }) => {
        const t = await mount('<input value="apple"><input id="next">', select, { a11y: { focusableTags: true } })

        await t.tags.evaluate((tag, x) => tag.append(tag.querySelector(x)), sel.tagX)
        await valueText(t).focus()
        await t.listReady()
        await page.keyboard.press('Tab')
        await expect(page.locator(sel.tagX)).toBeFocused()
        await page.keyboard.press('Tab')

        await expect(page.locator('#next')).toBeFocused()
        await expect(t.scope).not.toHaveClass(new RegExp(sel.focus.slice(1)))
        await expect(t.dropdown).toHaveCount(0)
        for (const key of ['ArrowDown', 'Enter']) await page.keyboard.press(key)
        await t.expectTags('apple')
    })
})

test.describe('#1697 a field of a custom template, inside the tag', () => {
    // creates the field with the value `Ann`, and a tag that holds an <input> and a <button>. The page counts the clicks on that button.
    // The tag of the value `Annlink` is an <a>, that of `Annimage` has no element for its text, and the field of `Annlabel` has a label
    const mountWithField = (mount, settings) => mount('<input><input id="next">', (el, settings) => {
        el.value = '[{"value":"Ann","id":7}]'
        window.clicks = 0
        document.addEventListener('click', e => { window.clicks += e.target.matches('.button') })

        return new Tagify(el, { mode: 'select', whitelist: ['Ann', 'Bob'], ...settings, templates: {
            tag(data, { settings: { classNames, mode } }) {
                const name = data.value == 'Annlink' ? 'a' : 'tag'

                return `<${name} contenteditable="false" tabindex="-1" class="${classNames.tag} ${data.class ?? ''}" ${this.getAttributes(data)}>
                    <div><span ${mode == 'select' ? 'contenteditable="true"' : ''} class="${data.value == 'Annimage' ? 'image' : classNames.tagText}">${data.value}</span><input class="field" ${data.value == 'Annlabel' ? 'aria-label="note"' : ''}></div>
                    <button type="button" class="button">edit</button>
                </${name}>`
            },
        } })
    }, settings)

    // clicks the text of the value, which starts its edit, and types `typed` at its end
    const editValue = async (t, page, typed) => {
        await valueText(t).click()
        await t.listReady()
        await caretAtEndOfValue(t)
        await page.keyboard.type(typed)
    }

    // each row: what is typed at the end of the text first, the settings, and the text it leaves
    for (const [title, typed, settings, text] of [
        ['nothing typed in the text', '', {}, 'Ann'],
        ['a text typed', 'x', {}, 'Annx'],
        ['a refused text typed', 'x', { blacklist: ['Annx'] }, 'Ann'],
        ['`a11y.focusableTags`', 'x', { a11y: { focusableTags: true } }, 'Annx'],
        ['`enforceWhitelist`', '', { enforceWhitelist: true }, 'Ann'],
    ])
        for (const how of ['Tab', 'a click'])
            test(`gets the focus and what is typed next, with ${how} after a click on the value, with ${title}`, async ({ mount, page }) => {
                const t = await mountWithField(mount, settings)
                const field = page.locator('.field')

                await editValue(t, page, typed)
                how == 'Tab' ? await page.keyboard.press('Tab') : await field.click()
                await expect(field).toBeFocused()
                await page.keyboard.type('hi')

                await expect(field).toHaveValue('hi')
                await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
                await expect(t.original).toHaveValue(`[{"value":"${text}","id":7}]`)
                await expect(valueText(t)).toHaveText(text)
                await page.keyboard.press('Tab')
                await expect(page.locator('.button')).toBeFocused()
                await page.keyboard.press('Tab')
                await expect(page.locator('#next')).toBeFocused()
                await expect(field).toHaveValue('hi')
            })

    test('gets what is typed after Escape closed the list and Tab opened it again', async ({ mount, page }) => {
        const t = await mountWithField(mount)

        await valueText(t).focus()
        await t.listReady()
        await page.keyboard.press('Escape')
        await expect.poll(() => t.run(tagify => !tagify.state.dropdown.visible)).toBe(true)
        await page.keyboard.press('Tab')
        await t.listReady(2)
        await page.keyboard.type('hi')

        await expect(page.locator('.field')).toHaveValue('hi')
        await expect(valueText(t)).toHaveText('Ann')
    })

    test('gets the focus with a click while the value has not been clicked', async ({ mount, page }) => {
        const t = await mountWithField(mount)

        await page.locator('.field').click()
        await page.keyboard.type('hi')

        await expect(page.locator('.field')).toHaveValue('hi')
        await t.expectTags('Ann')
    })

    test('is replaced with its tag when the template gives the new text another kind of element', async ({ mount, page }) => {
        const t = await mountWithField(mount)

        await editValue(t, page, 'link')
        await page.keyboard.press('Tab')

        await t.expectTags('Annlink')
        expect(await t.tags.evaluate(tag => tag.nodeName)).toBe('A')
    })

    test('ends the edit when the template gives the new text no element of its own', async ({ mount, page }) => {
        const t = await mountWithField(mount)

        await editValue(t, page, 'image')
        await page.keyboard.press('Tab')

        await expect(t.original).toHaveValue('[{"value":"Annimage","id":7}]')
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
    })

    test('gives the focus to the tag, with `a11y.focusableTags`, when the template makes another field for the new text', async ({ mount, page }) => {
        const t = await mountWithField(mount, { a11y: { focusableTags: true } })

        await editValue(t, page, 'label')
        await page.keyboard.press('Tab')

        await t.expectTags('Annlabel')
        await expect(t.tags).toBeFocused()
    })

    test('keeps the focus, with `a11y.focusableTags`, when the app changed it during an edit that typed nothing', async ({ mount, page }) => {
        const t = await mountWithField(mount, { a11y: { focusableTags: true } })

        await editValue(t, page, '')
        await page.locator('.field').evaluate(field => field.setAttribute('aria-label', 'note'))
        await page.keyboard.press('Tab')

        await expect(page.locator('.field')).toBeFocused()
        await expect(page.locator('.field')).toHaveAttribute('aria-label', 'note')
    })

    test('is left once: the value can then be edited again, and is saved once', async ({ mount, page }) => {
        const t = await mountWithField(mount)

        await editValue(t, page, 'x')
        await page.keyboard.press('Tab')
        await expect(page.locator('.field')).toBeFocused()
        await t.expectTags('Annx')
        await t.forgetEvents()
        await valueText(t).click()
        await caretAtEndOfValue(t)
        await page.keyboard.type('y')
        await page.keyboard.press('Tab')

        await t.expectTags('Annxy')
        expect(await t.events('edit:input', 'edit:updated', 'change', 'add')).toEqual([
            expect.objectContaining({ type: 'edit:input' }),
            expect.objectContaining({ type: 'edit:updated' }),
            expect.objectContaining({ type: 'change' }),
        ])
        await expect(t.original).toHaveValue('[{"value":"Annxy","id":7}]')
    })

    // each row: the mode, and how the edit starts
    for (const [mode, click] of [['select', 'click'], [null, 'dblclick']])
        test(`the first click on a button next to it, during an edit, reaches the page, in ${mode ?? 'normal'} mode`, async ({ mount, page }) => {
            const t = await mountWithField(mount, { mode })

            await valueText(t)[click]()
            await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
            await page.locator('.button').click()

            expect(await page.evaluate(() => window.clicks)).toBe(1)
        })

    test('after an edit that a click on it ended, in normal mode, redo still gives back the text of the input', async ({ mount, page }) => {
        const t = await mountWithField(mount, { mode: null, dropdown: { enabled: false } })

        await t.input.focus()
        await page.keyboard.insertText('abc')
        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('')
        await valueText(t).dblclick()
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
        await page.locator('.field').click()
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        await t.input.focus()
        await page.keyboard.press(REDO[0].key)

        await expect(t.input).toHaveText('abc')
    })

    test('Escape in a later edit keeps a tag of addEmptyTag() that was filled with an item valued 0', async ({ mount, page }) => {
        const t = await mountWithField(mount, { mode: null, tagTextProp: 'name', whitelist: [{ value: 0, name: 'zero' }], dropdown: { enabled: false } })

        await t.run(tagify => { tagify.addEmptyTag() })
        await page.keyboard.type('zero')
        await t.tags.nth(1).locator('.field').click()
        await expect(t.original).toHaveValue('[{"value":"Ann","id":7},{"value":0,"name":"zero"}]')
        await t.tags.nth(1).locator(sel.tagText).dblclick()
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
        await page.keyboard.press('Escape')

        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        await expect(t.tags).toHaveCount(2)
    })

    // each row: a field that is not an <input>
    for (const html of ['<p class="own" contenteditable="true">note</p>', '<select class="own" size="2"><option>1</option><option>2</option></select>'])
        test(`a click in ${html.slice(0, html.indexOf(' '))}> inside the tag leaves the focus there`, async ({ mount, page }) => {
            const t = await mountWithField(mount)

            await t.tags.evaluate((tag, html) => tag.insertAdjacentHTML('beforeend', html), html)
            await page.locator('.own').click()

            await expect(page.locator('.own')).toBeFocused()
            await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        })

    test('a refused tag, corrected and left for the field inside it, gets the focus with `a11y.focusableTags`', async ({ mount, page }) => {
        const t = await mountWithField(mount, { mode: null, blacklist: ['Bob'], keepInvalidTags: true, a11y: { focusableTags: true } })

        await t.run(tagify => { tagify.addTags('Bob') })
        await t.tags.nth(1).locator(sel.tagText).dblclick()
        await page.keyboard.type('x')
        await t.tags.nth(1).locator('.field').click()

        await t.expectTags('Ann', 'Bobx')
        await expect(t.tags.nth(1)).toBeFocused()
    })

    // each row: how the user clicks the field, and the settings
    for (const [click, settings] of [['click', { editTags: 1 }], ['dblclick', {}]])
        test(`keeps the focus after a ${click} on it, in normal mode${settings.editTags ? ' with `editTags: 1`' : ''}`, async ({ mount, page }) => {
            const t = await mountWithField(mount, { mode: null, ...settings })

            await page.locator('.field')[click]()
            await expect(page.locator('.field')).toBeFocused()
            await page.keyboard.type('hi')

            await expect(page.locator('.field')).toHaveValue('hi')
            await t.expectTags('Ann')
        })

    test('a click on the edge of the edited tag gives the tag no focus: the next Backspace would remove it', async ({ mount, page }) => {
        const t = await mountWithField(mount, { mode: null })

        await valueText(t).dblclick()
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
        await t.tags.click({ position: { x: 1, y: 1 } })
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        await expect(t.tags).not.toBeFocused()
    })

    test('a refused tag, corrected and left for the field inside it, is not taken away', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mountWithField(mount, { mode: null, blacklist: ['Bob'] })

        await t.pauseClock()
        await t.run(tagify => { tagify.addTags('Bob') })
        await t.invalidTags.locator(sel.tagText).dblclick()
        await page.keyboard.type('x')
        await t.tags.nth(1).locator('.field').click()
        await page.clock.runFor(1500)
        await t.resumeClock()

        await t.expectTags('Ann', 'Bobx')
    })

    test('gets the focus with a click during an edit, in normal mode', async ({ mount, page }) => {
        const t = await mountWithField(mount, { mode: null })

        await valueText(t).dblclick()
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
        await caretAtEndOfValue(t)
        await page.keyboard.type('x')
        await page.locator('.field').click()
        await page.keyboard.type('hi')

        await expect(page.locator('.field')).toHaveValue('hi')
        await expect(t.original).toHaveValue('[{"value":"Annx","id":7}]')
    })
})

test.describe('#1696 Tab through the selected value', () => {
    // creates the field with `value`. `extra` is HTML for the custom template to show after the text, whose class is `textClass`
    const mountValue = (mount, { value = { value: 'Ann', id: 7 }, extra, textClass, ...settings }) => mount('<input><input id="next">', (el, [value, extra, textClass, settings]) => {
        el.value = JSON.stringify([value])

        return new Tagify(el, { mode: 'select', whitelist: ['Ann', 'Bob'], ...settings, ...(extra && { templates: {
            tag(data, { settings: { classNames } }) {
                return `<tag contenteditable="false" tabindex="-1" class="${classNames.tag}" ${this.getAttributes(data)}>
                    <div><span contenteditable="true" class="${textClass ?? classNames.tagText}">${data.value}</span></div>${extra}
                </tag>`
            },
        } }) })
    }, [value, extra, textClass, settings])

    // each row: what is special, the options of mountValue(), and what Tab stops on before the next field
    for (const [title, options, ...stops] of [
        ['a label next to its text', { extra: '<b>new</b>' }, sel.tagText],
        ['a button next to its text', { extra: '<button type="button">edit</button>' }, sel.tagText, 'button'],
        ['a template without the class of the text', { extra: '<b>new</b>', textClass: 'mine' }, '.mine'],
        ['a button in such a template', { extra: '<button type="button">edit</button>', textClass: 'mine' }, '.mine', 'button'],
        ['a `tagTextProp` it does not have', { tagTextProp: 'name' }, sel.tagText],
        ['a number to show', { value: { value: '1', name: 5 }, tagTextProp: 'name' }, sel.tagText],
    ])
        test(`changes nothing, with ${title}`, async ({ mount, page }) => {
            const t = await mountValue(mount, options)
            const saved = await t.original.inputValue()

            await t.input.evaluate(() => document.body.insertAdjacentHTML('afterbegin', '<input id="previous">'))
            await page.locator('#previous').focus()
            for (const element of [...stops, '#next']) {
                await page.keyboard.press('Tab')
                await expect(page.locator(element)).toBeFocused()
            }

            expect(await t.events('add', 'change')).toEqual([])
            await expect(t.original).toHaveValue(saved)
        })

    test('changes nothing, with a space at the end of a value that replaceTag() set', async ({ mount, page }) => {
        const t = await mountValue(mount, {})

        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'Bob ', id: 8 }) })
        await valueText(t).focus()
        await page.keyboard.press('Tab')

        await expect(page.locator('#next')).toBeFocused()
        expect(await t.events('add')).toEqual([])
        await expect(t.original).toHaveValue('[{"value":"Bob ","id":8}]')
    })

    test('a suggestion can be chosen after a click on the value, in a template without the class of the text', async ({ mount, page }) => {
        const t = await mountValue(mount, { extra: '<b>new</b>', textClass: 'mine', whitelist: ['Ann', 'Zed'], dropdown: { enabled: 0 } })

        await page.locator('.mine').click()
        await expect(t.suggestion('Zed')).toBeVisible()
        await t.listReady()
        await t.suggestion('Zed').click()

        await expect.poll(() => t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['Zed'])
    })

    // each row: the class of the text in the template
    for (const textClass of [undefined, 'mine'])
        test(`ArrowDown on its text opens the closed list and moves the caret${textClass ? ', in a template without the class of the text' : ''}`, async ({ mount, page }) => {
            const t = await mountValue(mount, { extra: '<b>new</b>', textClass })

            await page.locator(textClass ? '.mine' : sel.tagText).focus()
            await t.listReady()
            await page.keyboard.press('Escape')
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
            await page.keyboard.press('Home')
            await page.keyboard.press('ArrowDown')

            await t.listReady(2)
            expect(await t.settled(() => getSelection().anchorOffset)).toBe(3) // the key still moves the caret to the end
        })

    // each row: the class of the text in the template
    for (const textClass of [undefined, 'mine'])
        test(`saves the text typed in it, without the label next to it${textClass ? ', in a template without the class of the text' : ''}`, async ({ mount, page }) => {
            const t = await mountValue(mount, { extra: '<b>new</b>', textClass })

            await t.tags.locator('span').focus()
            await t.tags.locator('span').evaluate(text => getSelection().selectAllChildren(text))
            await page.keyboard.type('Eve')
            await page.keyboard.press('Tab')

            await expect(page.locator('#next')).toBeFocused()
            await expect(t.original).toHaveValue('[{"value":"Eve"}]')
        })
})

test('the word "undefined" typed in an empty field is selected on Tab', async ({ mount }) => {
    const t = await mount('<input><input id="next">', select)

    await t.type('undefined')
    await t.press('Tab')

    await t.expectTags('undefined')
})

test('Shift+Tab from a field in the header of the list goes to the field before Tagify, and closes the list', async ({ mount, page }) => {
    const t = await mount('<input value="Ann">', el => new Tagify(el, {
        mode: 'select',
        whitelist: ['Ann', 'Bob'],
        templates: { dropdownHeader: () => '<header><input id="search"></header>' },
    }))

    await page.evaluate(() => document.body.insertAdjacentHTML('afterbegin', '<input id="previous">'))
    await valueText(t).click()
    await t.listReady()
    await page.evaluate(() => document.querySelector('#search').focus())
    await expect(page.locator('#search')).toBeFocused()
    await page.keyboard.press('Shift+Tab')

    await expect(page.locator('#previous')).toBeFocused()
    await expect(t.dropdown).toHaveCount(0)
})

test('in a modal dialog that can be focused, ArrowDown after a value is chosen with a click opens the list again', async ({ mount, page }) => {
    const t = await mount('<dialog tabindex="0"><input></dialog>', (el, whitelist) => {
        el.closest('dialog').showModal()
        return new Tagify(el, { mode: 'select', whitelist })
    }, ['Ann', 'Bob'])

    await t.input.click()
    await t.listReady()
    await t.suggestion('Ann').click()
    await t.expectTags('Ann')
    await expect(t.dropdown).toHaveCount(0)
    await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
    await page.keyboard.press('ArrowDown')

    await expect(t.dropdown).toBeVisible()
})

test.describe('clearing and changing the value with Backspace', () => {
    test('with `backspace: "edit"`, Backspace in the empty field while the list is open throws nothing', async ({ mount }) => {
        const t = await mount('<input>', select, { backspace: 'edit', whitelist: ['a', 'b'] })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await listListens(t)
        await t.press('Backspace')
        await t.events()                    // the list edits the tag from a timer: let it run before the test ends

        await t.expectTags()
    })

    test('Backspace with the list open, after reaching the value with Tab, clears the selection, and the text typed next goes to the field', async ({ mount, page }) => {
        const t = await mount('<button>before</button><input value="apple">', select, { whitelist: ['apple', 'banana'] })

        await page.getByRole('button', { name: 'before' }).focus()
        await page.keyboard.press('Tab')
        await expect(t.suggestions).toHaveCount(2)
        await listListens(t)
        await page.keyboard.press('Backspace')

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
        expect(await t.changes()).toEqual([''])

        await page.keyboard.type('ban')
        await expect(t.input).toHaveText('ban')
        await expect(t.suggestions).toHaveText(['banana'])
    })

    // each row: what Backspace does, the keys typed at the end of the text `apple` before it, and the value that shows this text
    for (const [title, typed, value] of [
        ['changes nothing', '', { value: 'apple' }],
        ['changes nothing, with `tagTextProp`', '', { value: '1', name: 'apple' }],
        ['deletes only the letter that was typed since', 'x', { value: 'apple' }],
    ])
        test(`#1865 when a \`beforeRemoveTag\` hook refuses the removal, Backspace after Tab into the field ${title}`, async ({ mount, page }) => {
            const t = await mount('<button>before</button><input><button>after</button>', (el, value) => new Tagify(Object.assign(el, { value: JSON.stringify([value]) }), {
                mode: 'select',
                tagTextProp: 'name',
                whitelist: [value],
                hooks: { beforeRemoveTag: () => { window.asked = true; return Promise.reject() } },
            }), value)

            await page.getByRole('button', { name: 'before' }).focus()
            await page.keyboard.press('Tab')
            await t.listReady()
            await caretAtEndOfValue(t)
            await page.keyboard.type(typed)
            await expect(valueText(t)).toHaveText('apple' + typed)
            await page.keyboard.press('Backspace')
            await expect.poll(() => page.evaluate(() => window.asked)).toBe(true)

            await expect(valueText(t)).toHaveText('apple')
            await page.getByRole('button', { name: 'after' }).click()
            await expect(t.original).toHaveValue(JSON.stringify([value]))
            expect(await t.events('remove', 'change')).toEqual([])
        })

    test('deleting the whole text of the value and leaving the field clears the selection', async ({ mount, page }) => {
        const t = await mount('<input value="apple">', select, { whitelist: ['apple', 'banana'] })

        await valueText(t).click()
        await caretAtEndOfValue(t)
        for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace')
        await expect(valueText(t)).toHaveText('')
        await page.mouse.click(700, 500)

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
        expect(await t.changes()).toEqual([''])
    })

    test('#1400 #894 Backspace while filtering deletes one character and lists the items again', async ({ mount }) => {
        const t = await mount('<input>', select, { whitelist: ['abcd', 'abxy'] })

        await t.input.click()
        await t.type('abc')
        await expect(t.suggestions).toHaveText(['abcd'])
        await t.press('Backspace')

        await expect(t.input).toHaveText('ab')
        await expect(t.suggestions).toHaveText(['abcd', 'abxy'])
    })

    test('#1341 Backspace in the text of the value deletes one character each and filters the list', async ({ mount, page }) => {
        const t = await mount('<input value="banana">', select)

        await valueText(t).click()
        await caretAtEndOfValue(t)
        await listListens(t) // its Backspace handler leaves an edited value to the browser
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')

        await expect(valueText(t)).toHaveText('ban')
        await expect(t.suggestions).toHaveText(['banana'])
        expect(await t.events('edit:input')).toHaveLength(3)
    })

    test('#1401 after shortening the value, ArrowDown and Enter select another item', async ({ mount, page }) => {
        const t = await mount('<input value="Tokyo">', select, { whitelist: ['Tokyo', 'Toronto', 'Oslo'] })

        await valueText(t).click()
        await caretAtEndOfValue(t)
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')
        await expect(valueText(t)).toHaveText('To')
        await expect(t.suggestions).toHaveText(['Tokyo', 'Toronto'])
        await page.keyboard.press('ArrowDown')
        await expect(t.suggestion('Toronto')).toHaveClass(active)
        await page.keyboard.press('Enter')

        await t.expectTags('Toronto')
    })

    test('#1081 emptying the value and choosing another item leaves the field valid', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

        await t.input.click()
        await t.suggestion('a').click()
        await page.clock.runFor(300)
        await valueText(t).click()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Backspace')
        await expect(valueText(t)).toHaveText('')
        await t.suggestion('b').click()

        await t.expectTags('b')
        await expect(t.scope).not.toHaveClass(new RegExp(sel.tagInvalid.slice(1)))
        expect(await t.scope.evaluate(scope => scope.title)).toBe('')
    })
})

test('#775 the list reopened on the value lists every item', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input>', select, { whitelist: ['apple', 'apricot', 'banana'] })

    await t.input.click()
    await t.suggestion('apple').click()
    await page.clock.runFor(200)
    await valueText(t).click()

    await expect(t.suggestions).toHaveText(['apple', 'apricot', 'banana'])
})

test.describe('items that are objects', () => {
    test('#1001 with `tagTextProp` and `enforceWhitelist`, the tag shows the label and the field keeps the value', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', select, {
            enforceWhitelist: true,
            tagTextProp: 'label',
            whitelist: [{ value: '0', label: 'Zero' }, { value: '1', label: 'One' }],
            dropdown: { mapValueTo: 'label', searchKeys: ['label'] },
        })

        await t.input.click()
        await t.suggestion('One').click()
        await page.mouse.click(700, 500)
        await page.clock.runFor(500)

        await expect(valueText(t)).toHaveText('One')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '1', label: 'One' }])
        await expect(t.original).toHaveValue('[{"value":"1","label":"One"}]')
    })

    test('#1080 of two items with the same text, the one clicked is selected, also after the blur', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', select, {
            tagTextProp: 'title',
            dropdown: { mapValueTo: 'title' },
            whitelist: [{ value: 1, title: 'first option' }, { value: 2, title: 'second option' }, { value: 3, title: 'third option' }, { value: 4, title: 'second option' }],
        })

        await t.input.click()
        await t.suggestions.nth(3).click()
        await expect.poll(() => t.run(tagify => tagify.value[0]?.value)).toBe('4')

        await page.mouse.click(700, 500)
        await page.clock.runFor(500)

        expect(await t.run(tagify => tagify.value[0]?.value)).toBe('4')
        await expect(valueText(t)).toHaveText('second option')
    })

    test('#786 with `tagTextProp`, the tag shows that property and the field keeps the value', async ({ mount }) => {
        const t = await mount('<input>', select, {
            tagTextProp: 'username',
            whitelist: [{ value: '1', username: 'john' }, { value: '2', username: 'mike' }],
            dropdown: { mapValueTo: 'username', searchKeys: ['username'] },
        })

        await t.input.click()
        await t.suggestion('john').click()

        await expect(valueText(t)).toHaveText('john')
        await expect(t.original).toHaveValue('[{"value":"1","username":"john"}]')
        expect(await t.run(tagify => tagify.value[0].value)).toBe('1')
    })

    test('#866 an item found by typing, beyond the first ones listed, is selected with all its properties', async ({ mount }) => {
        const whitelist = Array.from({ length: 50 }, (_, i) => ({ value: `Item ${i + 1}`, id: i + 1 }))
        const t = await mount('<input>', select, { whitelist })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(10)
        await t.type('Item 42')
        await t.suggestion('Item 42').click()

        await expect(valueText(t)).toHaveText('Item 42')
        expect((await t.events('dropdown:select')).map(event => event.data)).toEqual([{ value: 'Item 42', id: 42 }])
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'Item 42', id: 42 }])
    })
})

test.describe('a whitelist item that holds a comma', () => {
    // each row: what is done before the click
    const cases = [
        ['without typed text', async () => {}],
        ['after typing', t => t.type('Par')],
    ]

    for (const [when, before] of cases)
        test(`a whitelist item that holds a comma, clicked in the suggestions ${when}, becomes the value whole`, async ({ mount }) => {
            const t = await mount('<input>', select, { whitelist: ['Paris, France', 'Berlin'] })

            await t.input.click()
            await t.listReady()
            await before(t)
            await t.suggestion('Paris, France').click()

            await t.expectTags('Paris, France')
        })
})

test('#1129 with `dropdown.enabled: 2`, the list opens at the second typed character, not on the click', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input>', select, { whitelist: ['apple', 'apricot'], dropdown: { enabled: 2 } })

    await t.input.click()
    await page.clock.runFor(300)
    await expect(t.dropdown).toHaveCount(0)

    await t.type('a')
    await page.clock.runFor(300)
    await expect(t.dropdown).toHaveCount(0)

    await t.type('p')
    await expect(t.suggestions).toHaveText(['apple', 'apricot'])
})

test.describe('removing the selection', () => {
    test('#958 with `enforceWhitelist`, after removeAllTags() the field can be typed in again', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', select, { enforceWhitelist: true, whitelist: ['a', 'b'] })

        await t.input.click()
        await t.suggestion('a').click()
        await page.clock.runFor(300)
        await t.run(tagify => { tagify.removeAllTags() })
        await t.expectTags()

        await t.input.click()
        await t.type('b')

        expect(await t.input.evaluate(input => input.isContentEditable)).toBe(true)
        await expect(t.input).toHaveText('b')
    })

    test('#911 the X button empties the field and brings back the placeholder', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input placeholder="pick one">', select, { whitelist: ['a', 'b'] })

        await t.input.click()
        await t.suggestion('a').click()
        await page.clock.runFor(200)
        await t.tags.locator(sel.tagX).click()

        await t.expectTags()
        expect(await t.input.evaluate(input => input.childNodes.length)).toBe(0)
        await expect(t.input).toHaveAttribute('data-placeholder', 'pick one')
        await expect(t.scope).toHaveClass(new RegExp(sel.empty.slice(1)))
    })

    test('#1113 a `beforeRemoveTag` hook that rejects keeps the value when the X button is clicked', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a">', el => new Tagify(el, {
            mode: 'select',
            enforceWhitelist: true,
            whitelist: ['a', 'b'],
            hooks: { beforeRemoveTag: () => Promise.reject() },
        }))

        await t.tags.locator(sel.tagX).click()
        await page.clock.runFor(300)

        await t.expectTags('a')
        await expect(valueText(t)).toHaveText('a')
        expect(await t.events('remove')).toEqual([])
    })
})

test('#1314 with `editTags: false`, a click on the value opens the list', async ({ mount }) => {
    const t = await mount('<input value="a">', select, { editTags: false, whitelist: ['a', 'b'] })

    await valueText(t).click()

    await expect(t.suggestions).toHaveText(['a', 'b'])
})

test('with `userInput: false`, nothing can be typed, and an item can still be chosen', async ({ mount, page }) => {
    const t = await mount('<input value="a">', select, { userInput: false, whitelist: ['a', 'b'] })
    const { width, height } = await t.scope.boundingBox()

    await t.scope.click({ position: { x: width - 6, y: height / 2 } })
    await expect(t.suggestions).toHaveCount(2)
    await page.keyboard.type('x')

    await t.expectTags('a')
    await expect(t.scope.locator('[contenteditable]:not([contenteditable="false"])')).toHaveCount(0)

    await t.suggestion('b').click()
    await t.expectTags('b')
})

test('#900 removing the field from the page in a "change" listener throws and logs nothing', async ({ mount, page }) => {
    await page.clock.install()

    const messages = consoleProblems(page)
    const t = await mount('<div id="wrap"><input></div>', el => new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })
        .on('change', () => document.querySelector('#wrap').remove()))

    await t.input.click()
    await t.suggestion('a').click()
    await page.clock.runFor(1000)

    await expect(page.locator('#wrap')).toHaveCount(0)
    expect(messages).toEqual([])
})

test('addTags() with several values keeps only the last, and fires "change" once', async ({ mount }) => {
    const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

    await t.run(tagify => { tagify.addTags(['a', 'b']) })

    await t.expectTags('b')
    expect(await t.changes()).toEqual(['[{"value":"b"}]'])
})

test('a long value stays inside the field, on one line, and is cut with an ellipsis', async ({ mount }) => {
    const long = 'a very long option of many words that does not fit in three hundred pixels'
    const t = await mount('<div style="width:300px"><input></div>', select, { whitelist: [long, 'b'] })

    await t.run((tagify, long) => { tagify.addTags(long) }, long)
    await t.expectTags(long)

    const [scope, tag] = [await t.scope.boundingBox(), await t.tag(long).boundingBox()]

    // Firefox gives fractions of a pixel
    expect(Math.round(scope.width)).toBe(300)
    expect(Math.round(tag.x + tag.width)).toBeLessThanOrEqual(Math.round(scope.x + scope.width))
    expect(await valueText(t).evaluate(text => {
        const range = document.createRange()

        range.selectNodeContents(text.firstChild)

        // the lines are the different tops: Chromium gives a cut text two rectangles on one line
        return { textOverflow: getComputedStyle(text).textOverflow, cut: text.scrollWidth > text.clientWidth, lines: new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size }
    })).toEqual({ textOverflow: 'ellipsis', cut: true, lines: 1 })
})

test.describe('the frame of the field', () => {
    // The frame (the <tags> element) takes the focus after a click on its edge. Backspace then must never reach the
    // original field, which is the next element: it used to get the focus, and the key then cut its JSON.
    // each row: the mode, the field, how Tagify is created, its settings, and the tags of the field after Backspace.
    // In select mode the frame's focus opens the suggestions, and Backspace in an open list with nothing typed removes
    // the last tag, as the `backspace` setting says: so the value is removed there, cleanly, and the input gets the focus.
    // In normal mode the frame hands the focus on to the input at once (decision 34), where Backspace removes the last tag
    const fields = [
        ['select mode, where it removes the value', '<input value="apple">', select, { whitelist: ['apple', 'banana'] }, [], ['remove']],
        ['normal mode, where the input gets the focus and the key removes the last tag', '<input value="apple,banana">', el => new Tagify(el), undefined, ['apple'], ['remove']],
    ]

    for (const [mode, html, init, settings, values, removes] of fields)
        test(`Backspace while the frame of the field has the focus never reaches the original field, in ${mode}`, async ({ mount, page }) => {
            const t = await mount(html, init, settings)

            // a click on the edge of <tags> does the same
            await t.scope.focus()
            // in select mode the focus opens the list, and the list handles the key: it listens only from a timer on
            if (init == select) await listListens(t)
            await page.keyboard.press('Backspace')

            await t.expectTags(...values)
            expect((await t.events('remove')).map(event => event.type)).toEqual(removes)
            await expect(t.original).not.toBeFocused()
            await expect(t.input).toBeFocused()
        })
})

test.describe('where the focus goes', () => {
    // whether the focus is in the field once Tagify has finished handling the action. Tagify moves the focus from
    // timers, so a poll for "the focus is in the field" could catch it there on its way out
    const hasFocus = async t => {
        await expect.poll(() => t.run(tagify => !tagify.state.actions.selectOption)).toBe(true)

        return t.settled(tagify => tagify.DOM.scope.contains(document.activeElement))
    }

    // each row: how the value is chosen
    const choices = [
        ['a click', t => t.suggestion('a').click()],
        ['Enter', async t => { await listListens(t); await t.press('Enter') }],
    ]

    for (const [how, choose] of choices)
        test(`after a value is chosen with ${how}, the focus stays in the field`, async ({ mount }) => {
            const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

            await t.input.click()
            await expect(t.suggestion('a')).toHaveClass(active)
            await choose(t)

            await t.expectTags('a')
            expect(await hasFocus(t)).toBe(true)
        })

    test('with `userInput: false`, after a value is chosen with a click, the focus stays in the field', async ({ mount }) => {
        const t = await mount('<input>', select, { userInput: false, whitelist: ['a', 'b'] })

        await t.input.click()
        await expect(t.suggestion('a')).toHaveClass(active)
        await t.suggestion('a').click()

        await t.expectTags('a')
        expect(await hasFocus(t)).toBe(true)
    })

    test('#1322 the X button removes the value, and the focus stays in the field', async ({ mount }) => {
        const t = await mount('<input value="a">', select, { whitelist: ['a', 'b'] })

        await t.tags.locator(sel.tagX).click()

        await t.expectTags()
        expect(await hasFocus(t)).toBe(true)
    })

    test('after a value is chosen with Enter, the caret is in the element that has the focus', async ({ mount }) => {
        const t = await mount('<input>', select, { whitelist: ['a', 'b'] })

        await t.input.click()
        await listListens(t)
        await t.press('Enter')

        await t.expectTags('a')
        expect(await hasFocus(t)).toBe(true)
        expect(await t.run(() => getSelection().rangeCount > 0 && document.activeElement.contains(getSelection().anchorNode))).toBe(true)
    })

    test('in a shadow root, a field outside its host that takes the focus right after a choice keeps it', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input id="outside"><div id="host"></div>', () => {
            const root = document.querySelector('#host').attachShadow({ mode: 'open' })

            // the styles of the page do not reach into a shadow root
            root.append(document.querySelector('link[rel=stylesheet]').cloneNode(), document.createElement('input'))

            return new Tagify(root.querySelector('input'), { mode: 'select', whitelist: ['a', 'b'] })
        })

        // the focus opens the list. Not a click: in Firefox the click is seen from the document, where its target is the host,
        // and it closes the list as a click outside the field
        await t.input.focus()
        await expect(t.suggestion('a')).toBeVisible()
        await t.listReady()
        await t.pauseClock()
        await t.suggestion('a').click()
        // before the timer that focuses the field after a choice
        await page.locator('#outside').focus()
        await page.clock.runFor(500)

        await expect(page.locator('#outside')).toBeFocused()
        await t.resumeClock()
        await t.expectTags('a')
    })

    test('#725 Tab after typed text that matches no option selects it and moves to the next field', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input><input id="next">', select, { whitelist: ['apple', 'banana'] })

        await page.clock.pauseAt(Date.now() + 60_000)
        await t.input.click()
        await page.clock.runFor(50)
        await t.type('xyz')
        await page.clock.runFor(300)
        await t.press('Tab')
        await page.clock.runFor(1000)

        await expect(page.locator('#next')).toBeFocused()
        await page.clock.resume()
        await t.expectTags('xyz')
        expect(await t.events('add')).toHaveLength(1)
    })

    test('with `enforceWhitelist`, Tab after a click on the text of the value moves to the next field and closes the list', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a"><input id="next">', select, { enforceWhitelist: true, whitelist: ['a', 'b'] })

        await valueText(t).click()
        await expect(t.suggestions).toHaveCount(2)
        await page.clock.runFor(200)
        await page.keyboard.press('Tab')

        await expect(page.locator('#next')).toBeFocused()
        await t.expectTags('a')
        await expect(t.dropdown).toHaveCount(0)
    })

    test('fuzz: Tab right after the text of the value was deleted moves to the next field and leaves no list', async ({ mount, page }) => {
        // deleting the text asks for the list again, and the list is drawn from a timer: the Tab comes before that timer
        // runs, so a list closed by the key itself would be drawn again, with the focus gone
        await page.clock.install()

        const t = await mount('<input value="apple"><input id="next">', select)

        await t.pauseClock()
        await valueText(t).click()
        await page.clock.runFor(300)
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Tab')
        await t.resumeClock()

        await expect(page.locator('#next')).toBeFocused()
        await t.expectTags()
        await expect(t.dropdown).toHaveCount(0)
    })
})

test.describe('with `enforceWhitelist`, the text of the value', () => {
    test('typed into and left, keeps the selection', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="Apple">', select, { enforceWhitelist: true, whitelist: ['Apple', 'Banana'] })

        await valueText(t).click()
        await caretAtEndOfValue(t)
        await page.keyboard.type('x')
        await page.mouse.click(700, 500)
        await page.clock.runFor(1500)

        await t.expectTags('Apple')
    })

    test('#880 cannot be typed into, and Backspace removes the whole value', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', select, { enforceWhitelist: true, whitelist: ['Apple', 'Banana'] })

        await t.input.click()
        await t.suggestion('Apple').click()
        await page.clock.runFor(300)
        await valueText(t).click()
        await caretAtEndOfValue(t)
        await page.keyboard.type('x')
        await expect(valueText(t)).toHaveText('Apple')
        await page.keyboard.press('Backspace')

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
        await expect(t.original).toHaveValue('')
    })

    test('#880 after a choice with Enter, a key typed changes nothing, and Backspace removes the whole value and leaves the focus in the field', async ({ mount, page }) => {
        const t = await mount('<input>', select, { enforceWhitelist: true, whitelist: ['Apple', 'Banana'] })

        await t.input.click()
        await listListens(t)
        await t.press('Enter')
        await t.expectTags('Apple')
        // the focus comes back to the field from a timer
        await expect.poll(() => t.run(tagify => !tagify.state.actions.selectOption)).toBe(true)
        await page.keyboard.type('x')
        await expect(valueText(t)).toHaveText('Apple')
        await page.keyboard.press('Backspace')

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
        // the input is shown again, and takes the focus
        expect(await t.settled(tagify => tagify.DOM.scope.contains(document.activeElement))).toBe(true)
    })

    test('#880 with `dropdown.closeOnSelect: false`, Backspace after a choice with Enter removes the value once', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            mode: 'select',
            enforceWhitelist: true,
            whitelist: ['Apple', 'Banana'],
            dropdown: { closeOnSelect: false },
            hooks: { beforeRemoveTag: () => { window.asked = (window.asked || 0) + 1; return new Promise(resolve => setTimeout(resolve, 50)) } },
        }))

        await t.input.click()
        await listListens(t)
        await t.press('Enter')
        await t.expectTags('Apple')
        // the focus comes back to the field from a timer, and the list, still open, listens too
        await expect.poll(() => t.run(tagify => !tagify.state.actions.selectOption)).toBe(true)
        await page.keyboard.press('Backspace')

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
        expect(await page.evaluate(() => window.asked)).toBe(1)
    })

    test('#880 Delete in the text of the value removes the whole value, as Backspace does', async ({ mount, page }) => {
        const t = await mount('<input value="Apple">', select, { enforceWhitelist: true, whitelist: ['Apple', 'Banana'] })

        await valueText(t).click()
        await listListens(t)
        await page.keyboard.press('Delete')

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('#880 Backspace while the list listens removes the value once, also with a `beforeRemoveTag` hook that waits', async ({ mount, page }) => {
        const t = await mount('<input value="Apple">', el => new Tagify(el, {
            mode: 'select',
            enforceWhitelist: true,
            whitelist: ['Apple', 'Banana'],
            hooks: { beforeRemoveTag: () => { window.asked = (window.asked || 0) + 1; return new Promise(resolve => setTimeout(resolve, 50)) } },
        }))

        await valueText(t).click()
        await listListens(t)
        await caretAtEndOfValue(t)
        await page.keyboard.press('Backspace')

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
        expect(await page.evaluate(() => window.asked)).toBe(1)
    })

    test('#880 text that reaches it without a key press, as from an Android keyboard, is undone, and the selection is kept', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="Apple">', select, { enforceWhitelist: true, whitelist: ['Apple', 'Banana'] })

        await valueText(t).click()
        await caretAtEndOfValue(t)
        // an "input" event with no "keydown" before it
        await page.keyboard.insertText('x')
        await expect(valueText(t)).toHaveText('Apple')
        await page.mouse.click(700, 500)
        await page.clock.runFor(1500)

        await t.expectTags('Apple')
    })

    test('#880 a paste into it inserts nothing', async ({ mount }) => {
        const t = await mount('<input value="Apple">', select, { enforceWhitelist: true, whitelist: ['Apple', 'Banana'] })

        await valueText(t).click()
        await caretAtEndOfValue(t)
        await valueText(t).evaluate(text => {
            const data = new DataTransfer()

            data.setData('text/plain', 'x')
            text.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
        })

        await expect(valueText(t)).toHaveText('Apple')
        await t.expectTags('Apple')
    })
})

test.describe('with `userInput: false`', () => {
    test('a click on the text of the value opens the list', async ({ mount }) => {
        const t = await mount('<input value="a">', select, { userInput: false, whitelist: ['a', 'b'] })

        await valueText(t).click()

        await expect(t.suggestions).toHaveText(['a', 'b'])
    })

    test('Backspace after a click on the text of the value removes nothing', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', 'Backspace navigates back')
        const t = await mount('<input value="a">', select, { userInput: false, whitelist: ['a', 'b'] })

        await valueText(t).click()
        await listListens(t)
        await page.keyboard.press('Backspace')

        expect(await t.events('remove')).toEqual([])
        await t.expectTags('a')
    })
})

test('a required field emptied with Backspace gets the class `tagify--invalid` and the title "empty"', async ({ mount }) => {
    const t = await mount('<input required>', select, { whitelist: ['a', 'b'] })

    await t.input.click()
    await t.type('a')
    await t.press('Backspace')

    await expect(t.input).toHaveText('')
    await expect(t.scope).toHaveAttribute('required')
    await expect(t.scope).toHaveClass(new RegExp(sel.tagInvalid.slice(1)))
    await expect(t.scope).toHaveAttribute('title', 'empty')
})

test.describe('the findings of the fuzz run', () => {
    const fruits = ['apple', 'banana', 'cherry', 'date']

    // how many times the list opened since mount()
    const shown = t => t.run(tagify => tagify.testEvents.filter(event => event.type == 'dropdown:show').length)

    // what the fuzz run waits for after each action
    async function actionDone(t, ...values) {
        await t.expectTags(...values)
        await expect(t.dropdown).toHaveCount(0)
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
    }

    test('fuzz: Backspace in a field reached with Tab clears a value that was typed in it', async ({ mount, page }) => {
        const t = await mount('<button>before</button><input>', select, { whitelist: fruits })

        // "type": `apple` and Enter
        await t.input.click()
        await t.listReady()
        await page.keyboard.type('apple')
        await expect(t.suggestions).toHaveText(['apple'])
        await expect(t.suggestion('apple')).toHaveClass(active)
        await page.keyboard.press('Enter')
        await actionDone(t, 'apple')

        // "backspace": Tab into the field, Backspace and Escape
        const count = await shown(t)

        await page.evaluate(() => document.activeElement?.blur())
        await page.getByRole('button', { name: 'before' }).focus()
        await page.keyboard.press('Tab')
        await t.listReady(count + 1)
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Escape')

        await t.expectTags()
    })
})

test.describe('a refused value with `createInvalidTags: false`', () => {
    const refusing = (el, settings) => new Tagify(el, { mode: 'select', createInvalidTags: false, enforceWhitelist: true, whitelist: ['x'], ...settings })

    // each row: how the refused value arrives in an empty field, and what the input holds after `Z` is typed next
    // (null when the input has not the focus)
    const arrivals = [
        ['confirmed with Enter, selected', async t => {
            await t.type('zz')
            // while the list still counts as open, Enter acts as a typed delimiter
            await expect.poll(() => t.run(tagify => !!tagify.state.dropdown.visible)).toBe(false)
            await t.press('Enter')
        }, 'Z'],
        ['when the focus leaves the field', async t => { await t.type('zz'); await t.page.locator('#outside').click() }, null],
        ['pasted', t => t.paste('zz'), 'zzZ'],
        ['followed by a delimiter, selected', t => t.type('zz,'), 'Z'],
    ]

    test('#1843 a refused suggestion chosen with Enter in an empty field is selected, so typing replaces it', async ({ mount, page }) => {
        const t = await mount('<input>', refusing, { whitelist: ['banana'], blacklist: ['banana'], dropdown: { enabled: 1, highlightFirst: true } })

        await t.type('ban')
        await t.listReady()
        await t.press('Enter')
        await expect(t.input).toHaveText('banana')
        // typing waits for the guard of the choice to end
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)

        await page.keyboard.type('Z')
        await expect(t.input).toHaveText('Z')
        await t.expectTags()
    })

    for (const [way, arrive, typed] of arrivals)
        test(`#1589 a refused value stays in the input of an empty field: ${way}`, async ({ mount, page }) => {
            const t = await mount('<input><button id="outside">outside</button>', refusing)

            await t.input.click()
            await t.listReady()
            await arrive(t)

            await expect.poll(async () => (await t.events('invalid')).map(event => event.data.value)).toEqual(['zz'])
            await t.expectTags()
            await expect(t.input).toHaveText('zz')
            await expect(t.scope).toHaveClass(new RegExp(sel.tagInvalid.slice(1)))
            await expect(t.scope).toHaveAttribute('title', 'not allowed')
            if (typed == null) return

            await page.keyboard.type('Z')
            await expect(t.input).toHaveText(typed)
        })

    test('#1589 a value refused by a `validate` that gives no reason keeps the field marked as invalid, without a title', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { mode: 'select', createInvalidTags: false, validate: () => false }))

        await t.paste('zz')

        expect(await t.events('invalid')).toHaveLength(1)
        await expect(t.input).toHaveText('zz')
        await expect(t.scope).toHaveClass(new RegExp(sel.tagInvalid.slice(1)))
        await expect(t.scope).toHaveAttribute('title', '')
    })

    test('#1589 the refused text can be corrected, and the corrected value is selected', async ({ mount, page }) => {
        const t = await mount('<input>', refusing)

        await t.type('xx')
        await expect.poll(() => t.run(tagify => !!tagify.state.dropdown.visible)).toBe(false)
        await t.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await expect(t.input).toHaveText('xx')
        await page.keyboard.press('Backspace')
        await t.press('Enter')

        await t.expectTags('x')
        await expect(t.input).toHaveText('')
    })

    // each row: the setting that refuses the value without creating a tag
    for (const setting of ['createInvalidTags', 'skipInvalid'])
        test(`#1589 a value refused with \`${setting}\` leaves the selected one in place, and the hidden input empty`, async ({ mount }) => {
            const t = await mount('<input value="x">', refusing, { skipInvalid: setting == 'skipInvalid' })

            await t.run(tagify => { tagify.addTags('zz', true, false, true) })

            expect(await t.changes()).toEqual([])
            expect(await t.events('remove', 'add')).toEqual([])
            await t.expectTags('x')
            await expect(t.input).toHaveText('')
        })

    test('#1589 a refused suggestion leaves the selected value in place, with its text as it was before the list was filtered', async ({ mount, page }) => {
        const t = await mount('<input value="apple">', refusing, { enforceWhitelist: false, whitelist: ['apple', 'banana', 'cherry'], blacklist: ['banana'] })

        await valueText(t).click()
        await t.listReady()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('ban')
        await t.suggestion('banana').click()

        await expect.poll(async () => (await t.events('invalid')).map(event => event.data.value)).toEqual(['banana'])
        await t.expectTags('apple')
        await expect(t.input).toHaveText('')
        expect(await t.changes()).toEqual([])
        await expect.poll(() => t.scope.evaluate(scope => scope.contains(document.activeElement))).toBe(true)

        // the value can still be changed
        await valueText(t).click()
        await t.suggestion('cherry').click()
        await t.expectTags('cherry')
    })

    test('#1589 text typed after a choice, and refused when the focus leaves the field, leaves the value and its text in place', async ({ mount, page }) => {
        const t = await mount('<input><button id="outside">outside</button>', refusing, { enforceWhitelist: false, whitelist: ['apple', 'banana'], blacklist: ['applezz'] })

        await t.input.click()
        await t.suggestion('apple').click()
        // after a choice the text of the value takes the focus, from a timer, and typing waits for the guard of the choice to end
        await expect(valueText(t)).toBeFocused()
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
        await caretAtEndOfValue(t)
        await page.keyboard.type('zz')
        await expect(valueText(t)).toHaveText('applezz')
        await page.locator('#outside').click()

        await expect.poll(async () => (await t.events('invalid')).map(event => event.data.value)).toEqual(['applezz'])
        await t.expectTags('apple')
        expect(await t.changes()).toEqual(['[{"value":"apple"}]'])
    })

    test('#1589 text typed in the selected value, and refused when the focus leaves the field, leaves the value and its text in place', async ({ mount, page }) => {
        const t = await mount('<input value="apple"><button id="outside">outside</button>', refusing, { enforceWhitelist: false, whitelist: ['apple', 'banana'], blacklist: ['applezz'] })

        await valueText(t).click()
        await caretAtEndOfValue(t)
        await page.keyboard.type('zz')
        await expect(valueText(t)).toHaveText('applezz')
        await page.locator('#outside').click()

        await expect.poll(async () => (await t.events('invalid')).length).toBeGreaterThan(0)
        await t.expectTags('apple')
        await expect(t.tags).not.toHaveClass(new RegExp(sel.tagInvalid.slice(1)))
        expect(await t.changes()).toEqual([])
    })

    test('#1589 a refused suggestion keeps what a custom template shows in the text of the value', async ({ mount }) => {
        const t = await mount('<input value="apple">', el => new Tagify(el, {
            mode: 'select', userInput: false, createInvalidTags: false, whitelist: ['apple', 'banana'], blacklist: ['banana'],
            templates: { tag(tagData) {
                return `<tag class="${this.settings.classNames.tag}"><div><span class="${this.settings.classNames.tagText}"><b>${tagData.value}</b> <small>fruit</small></span></div></tag>`
            } },
        }))

        await t.scope.click()
        await t.suggestion('banana').click()

        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await expect(valueText(t).locator('b')).toHaveText('apple')
        await expect(valueText(t).locator('small')).toHaveText('fruit')
    })

    test('choosing an empty option clears the value', async ({ mount }) => {
        const t = await mount('<input value="a">', select, { whitelist: [{ value: '', label: 'None' }, { value: 'a', label: 'A' }], dropdown: { mapValueTo: 'label' } })

        await valueText(t).click()
        await t.suggestion('None').click()

        await t.expectTags()
        expect(await t.changes()).toEqual([''])
    })

    test('#1589 a `validate` that throws leaves the selected value in place', async ({ mount }) => {
        const t = await mount('<input value="apple">', el => new Tagify(el, {
            mode: 'select', validate: tagData => { if (tagData.value == 'bad') throw new Error('no answer'); return true },
        }))

        expect(await t.run(tagify => { try { tagify.addTags('bad') } catch (error) { return error.message } })).toBe('no answer')

        await t.run(tagify => { tagify.update() })
        await t.expectTags('apple')
        expect(await t.changes()).toEqual([])
    })

    test('#1589 the selected value can be chosen again, also with `maxTags: 1`', async ({ mount }) => {
        const t = await mount('<input value="x">', refusing, { maxTags: 1 })

        await t.run(tagify => { tagify.addTags('x', true) })

        await t.expectTags('x')
        expect(await t.events('invalid')).toEqual([])
        expect(await t.events('add')).toHaveLength(1)
    })
})

test('#1700 with `tagTextProp`, text typed over a value that lacks that property is saved as the focus leaves', async ({ mount, page }) => {
    const t = await mount(`<input value='[{"value":"Ann","id":7}]'><input id="outside">`, el => new Tagify(el, { mode: 'select', tagTextProp: 'name' }))

    await valueText(t).click()
    await caretAtEndOfValue(t)
    await page.keyboard.type('x')
    await page.locator('#outside').click()

    await expect(t.original).toHaveValue('[{"value":"Ann","id":7,"name":"Annx"}]')
    await expect(t.tags).toHaveText(['Annx'])
})

test('#1700 with `tagTextProp`, text typed over a value that lacks that property, before a click on it, is saved', async ({ mount, page }) => {
    const t = await mount(`<input value='[{"value":"Ann","id":7}]'><input id="outside">`, el => new Tagify(el, { mode: 'select', tagTextProp: 'name' }))

    await valueText(t).focus()
    await caretAtEndOfValue(t)
    await page.keyboard.type('x')
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
    await valueText(t).click()
    await page.locator('#outside').click()

    await expect(t.original).toHaveValue('[{"value":"Ann","id":7,"name":"Annx"}]')
})

test.describe('#1707 text typed over the selected value before a click on it starts the edit', () => {
    const typeX = page => page.keyboard.type('x')

    // creates the field with the value `Ann`, puts `x` at its end and clicks the text
    const typeThenClick = async (mount, page, putX = typeX) => {
        const t = await mount('<input value="Ann"><input id="outside">', el => new Tagify(el, { mode: 'select' }))

        await valueText(t).focus()
        await caretAtEndOfValue(t)
        await putX(page)
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        await valueText(t).click()
        await expect(t.scope.locator(sel.tagEditing)).toHaveText('Annx')
        await caretAtEndOfValue(t)
        return t
    }

    // each row: how the user takes the text back, the key for it, and how the text got there
    const cases = [
        ['is deleted', 'Backspace'],
        ['is dropped with Escape', 'Escape'],
        // as a paste or a drop of formatted text inserts it. Ctrl+B makes no bold text in Playwright's Firefox
        ['is deleted, when it was inserted as bold text (#1717)', 'Backspace', page => page.evaluate(() => document.execCommand('insertHTML', false, '<b>x</b>'))],
    ]

    for (const [title, key, putX] of cases)
        test(`does not come back once it ${title}, and the next click does not save it`, async ({ mount, page }) => {
            const t = await typeThenClick(mount, page, putX)

            await page.keyboard.press(key)
            await page.locator('#outside').click()
            await t.expectTags('Ann')

            await valueText(t).click()
            await page.locator('#outside').click()

            await t.expectTags('Ann')
            expect(await t.events('add', 'change')).toEqual([])
        })
})

test.describe('#1724 a selected value with `enforceWhitelist`, reached with Tab', () => {
    // creates the field between two others, moves the focus to the text of the value with Tab, and closes the list unless `listOpen`
    const tabToValue = async (mount, page, { listOpen, wasLocked } = {}) => {
        const t = await mount('<input id="before"><input class="field" value="Ann"><input id="outside">', (_, wasLocked) => {
            const field = document.querySelector('.field')

            field.toggleAttribute('readonly', !!wasLocked)

            const tagify = new Tagify(field, {
                mode: 'select',
                enforceWhitelist: true,
                whitelist: ['Ann', 'Bob'],
                hooks: { beforeRemoveTag: () => { window.asked = (window.asked || 0) + 1; return new Promise(resolve => setTimeout(resolve, 50)) } },
            })

            if (wasLocked) tagify.setReadonly(false)

            return tagify
        }, wasLocked)

        await page.locator('#before').focus()
        await page.keyboard.press('Tab')
        await expect(valueText(t)).toBeFocused()
        await listListens(t)

        if (!listOpen) {
            await page.keyboard.press('Escape')
            await expect(t.dropdown).toHaveCount(0)
        }

        return t
    }

    for (const wasLocked of [false, true])
        test(`cannot be typed in${wasLocked ? ', once a read-only field is unlocked' : ''}`, async ({ mount, page }) => {
            const t = await tabToValue(mount, page, { wasLocked })

            await caretAtEndOfValue(t)
            await page.keyboard.type('x')
            await page.keyboard.insertText('y') // without a key, as from an Android keyboard
            expect(await valueText(t).textContent()).toBe('Ann')
            await page.locator('#outside').click()

            await t.expectTags('Ann')
            expect(await t.events('invalid', 'add', 'change')).toEqual([])
        })

    for (const key of ['Backspace', 'Delete'])
        for (const listOpen of [false, true])
            test(`${key} removes the whole value once, with the list ${listOpen ? 'open' : 'closed'}, and the focus stays in the field`, async ({ mount, page }) => {
                const t = await tabToValue(mount, page, { listOpen })

                await page.keyboard.press(key)

                await t.expectTags()
                expect(await t.events('remove')).toHaveLength(1)
                expect(await page.evaluate(() => window.asked)).toBe(1)
                await expect(t.input).toBeFocused()
            })
})

test.describe('#1763 the focus once a slow `beforeRemoveTag` hook answers', () => {
    // a select field whose hook answers when `window.answer()` is called
    const slowHook = (el, settings) => new Tagify(el, {
        mode: 'select',
        whitelist: ['a', 'b'],
        ...settings,
        hooks: { beforeRemoveTag: () => new Promise(resolve => { window.answer = resolve }) },
    })
    const isAsked = page => expect.poll(() => page.evaluate(() => !!window.answer)).toBe(true)
    const clickX = t => t.tags.locator(sel.tagX).click()

    // each row: how the user removes the value, and the settings it needs
    const REMOVALS = [
        ['a click on the ×', clickX],
        ['Backspace after a click on an enforced value', async (t, page) => {
            await valueText(t).click()
            await listListens(t)
            await page.keyboard.press('Backspace')
        }, { enforceWhitelist: true }],
        ['Backspace after Tab into the field', async (t, page) => {
            await page.locator('body').press('Tab')
            await listListens(t)
            await page.keyboard.press('Backspace')
        }],
        ['Backspace on the focused ×', async (t, page) => {
            await t.tags.locator(sel.tagX).focus()
            await page.keyboard.press('Backspace')
        }, { a11y: { focusableTags: true } }],
        ['Enter on the focused ×', async (t, page) => {
            await t.tags.locator(sel.tagX).focus()
            await page.keyboard.press('Enter')
        }, { a11y: { focusableTags: true } }],
    ]

    for (const [name, remove, settings] of REMOVALS)
        test(`after ${name}, the next field keeps the focus when the user went on to it`, async ({ mount, page }) => {
            const t = await mount('<input value="a"><input id="next">', slowHook, settings)

            await remove(t, page)
            await isAsked(page)
            await page.locator('#next').click()
            await page.keyboard.type('one')
            await page.evaluate(() => window.answer())
            await t.expectTags()
            await page.keyboard.type('two')

            await expect(page.locator('#next')).toHaveValue('onetwo')
            await t.expectTags()
        })

    // each row: another field, and how to put it in `<div id="host">`
    for (const [name, add] of [
        ['a field in a web component', host => { host.attachShadow({ mode: 'open' }).innerHTML = '<input id="next">' }],
        ['an editor in an iframe', host => {
            host.innerHTML = '<iframe></iframe>'
            host.firstChild.contentDocument.body.innerHTML = '<input id="next">'
        }],
    ])
        test(`${name} keeps the focus too`, async ({ mount, page }) => {
            const t = await mount('<input value="a"><div id="host"></div>', slowHook)

            await page.evaluate(add => { new Function(`return (${add})`)()(document.querySelector('#host')) }, add.toString())
            const next = (name.includes('iframe') ? page.frameLocator('iframe') : page).locator('#next')

            await clickX(t)
            await isAsked(page)
            await next.click()
            await page.evaluate(() => window.answer())
            await t.expectTags()
            await page.keyboard.type('x')

            await expect(next).toHaveValue('x')
        })

    test('a select field without user input keeps the focus too', async ({ mount, page }) => {
        const t = await mount('<input value="a"><input>', () => {
            const [first, second] = document.querySelectorAll('input')
            const settings = { mode: 'select', whitelist: ['a', 'b'] }

            return [
                new Tagify(first, { ...settings, hooks: { beforeRemoveTag: () => new Promise(resolve => { window.answer = resolve }) } }),
                new Tagify(second, { ...settings, userInput: false }),
            ]
        })

        await clickX(t)
        await isAsked(page)
        await t.other(1).input.click()
        await expect(t.other(1).input).toBeFocused()
        await page.evaluate(() => window.answer())
        await t.expectTags()

        await expect(t.other(1).input).toBeFocused()
    })

    test('after a click on the label of the field itself, its input gets the focus', async ({ mount, page }) => {
        const t = await mount('<label for="field">Name</label><input id="field" value="a">', slowHook)

        await clickX(t)
        await isAsked(page)
        await page.locator('label').click()
        await expect(t.original).toBeFocused()
        await page.evaluate(() => window.answer())
        await t.expectTags()

        await expect(t.input).toBeFocused()
    })

    test('of two select fields whose values are removed one after the other, the second gets the focus', async ({ mount, page }) => {
        const t = await mount('<input value="a"><input value="a">', () => {
            window.answers = []
            return [...document.querySelectorAll('input')].map(el => new Tagify(el, {
                mode: 'select',
                hooks: { beforeRemoveTag: () => new Promise(resolve => { window.answers.push(resolve) }) },
            }))
        })

        for (const [index, field] of [t, t.other(1)].entries()) {
            await clickX(field)
            await expect.poll(() => page.evaluate(() => window.answers.length)).toBe(index + 1)
        }

        await page.evaluate(() => window.answers[0]())
        await t.expectTags()
        await page.evaluate(() => window.answers[1]())
        await t.other(1).expectTags()

        await expect(t.other(1).input).toBeFocused()
    })

    // each row: what in the dialog answers the hook, and what becomes of the dialog
    for (const [name, html, close] of [
        ['a button in a dialog that stays', '<button>Yes</button>', () => {}],
        ['an `<input type="button">` in a dialog that stays', '<input type="button" value="Yes">', () => {}],
        ['a text box in a dialog that is then hidden with `display`', '<input>', dialog => { dialog.style.display = 'none' }],
        ['a text box in a dialog that is then hidden with `visibility`', '<input>', dialog => { dialog.style.visibility = 'hidden' }],
    ])
        test(`${name} answers the hook, and the focus goes back to the select field`, async ({ mount, page }) => {
            const t = await mount(`<input value="a"><div id="dialog">${html}</div>`, slowHook)

            await clickX(t)
            await isAsked(page)
            await page.locator('#dialog > *').click()
            await page.evaluate(close => {
                new Function(`return (${close})`)()(document.querySelector('#dialog'))
                window.answer()
            }, close.toString())

            await t.expectTags()
            await expect(t.input).toBeFocused()
        })
})

// each row: the issue, how the title says it, and the data of the value
for (const [issue, name, data] of [['#1711', '`editable: false`', '{"value":"Ann","editable":false}'], ['#1722', '`readonly: true`', '{"value":"Ann","readonly":true}']])
    test.describe(`${issue} a selected value with ${name}`, () => {
        const FIELD = `<input id="before"><input class="field" value='[${data}]'><input id="outside">`
        const people = (_, wasLocked) => {
            const field = document.querySelector('.field')

            field.toggleAttribute('readonly', !!wasLocked)

            const tagify = new Tagify(field, { mode: 'select', whitelist: ['Ann', 'Bob'] })

            if (wasLocked) tagify.setReadonly(false)

            return tagify
        }

        // each row: how the user gets to the text, and whether the field was created read-only and unlocked later
        for (const [title, how, wasLocked] of [['a click', 'click'], ['Tab', 'Tab'], ['Tab, once a read-only field is unlocked', 'Tab', true]])
            test(`cannot be typed in after ${title}`, async ({ mount, page }) => {
                const t = await mount(FIELD, people, wasLocked)

                if (how == 'Tab') {
                    await page.locator('#before').focus()
                    await page.keyboard.press('Tab')
                }
                else await valueText(t).click()

                await expect(valueText(t)).toBeFocused()
                await t.listReady()
                await page.keyboard.press('Escape') // Backspace in the open list removes the whole value
                await expect(t.dropdown).toHaveCount(0)
                await caretAtEndOfValue(t)
                for (const key of ['Backspace', 'x', 'Enter']) await page.keyboard.press(key)
                expect(await valueText(t).textContent()).toBe('Ann')
                await page.locator('#outside').click()

                await expect(t.original).toHaveValue(`[${data}]`)
                expect(await t.events('add', 'change', 'remove')).toEqual([])
            })

        test('keeps from the browser the keys that would scroll the page, or go back a page', async ({ mount, page }) => {
            const t = await mount(FIELD, people)

            await valueText(t).click()
            await t.listReady()
            await page.keyboard.press('Escape')
            await expect(t.dropdown).toHaveCount(0)
            // the browser scrolls after the key: what it was told is read instead
            await page.evaluate(() => {
                window.prevented = []
                window.addEventListener('keydown', e => window.prevented.push(e.key, e.defaultPrevented))
            })
            await expect.poll(() => t.run(tagify => !tagify.state.dropdown.visible)).toBe(true) // or ArrowDown opens no list
            const keys = [' ', 'Backspace', 'Home', 'End', 'ArrowUp', 'ArrowDown']
            for (const key of keys) await page.keyboard.press(key)

            expect(await page.evaluate(() => window.prevented)).toEqual(keys.flatMap(key => [key, true]))
            await expect(t.suggestions).toHaveCount(2)
        })

        test('can still be replaced from the list with the keyboard', async ({ mount, page }) => {
            const t = await mount(FIELD, people)

            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            await t.listReady()
            await page.keyboard.press('ArrowUp')
            await expect(t.suggestion('Bob')).toHaveClass(active)
            await page.keyboard.press('Enter')

            await t.expectTags('Bob')
        })
    })

test('an icon that the app put next to the text of the value, with a text of its own, stays after a click with nothing typed', async ({ mount, page }) => {
    const t = await mount('<input value="Ann"><input id="outside">', el => new Tagify(el, { mode: 'select' }))

    await valueText(t).evaluate(text => text.insertAdjacentHTML('beforeend', '<i>star</i>'))
    await valueText(t).click()
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
    await page.locator('#outside').click()

    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
    await expect(valueText(t).locator('i')).toHaveText('star')
})

test.describe('text typed over the selected value and refused', () => {
    const people = (el, settings) => new Tagify(el, { mode: 'select', tagTextProp: 'name', whitelist: [{ value: '1', name: 'Ann' }, { value: '2', name: 'Bob' }], blacklist: ['Annz'], ...settings })
    const typeAtEnd = async (t, text) => {
        await caretAtEndOfValue(t)
        await t.page.keyboard.type(text)
        await expect(valueText(t)).toHaveText('Ann' + text)
    }
    const expectAnn = async t => {
        await expect.poll(async () => (await t.events('invalid')).map(event => event.data.name ?? event.data.value)).toEqual(['Annz'])
        await expect(t.tags).toHaveText(['Ann'])
        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.scope.locator(sel.tagInvalid)).toHaveCount(0)
    }

    // each row: how the user goes to the next field
    for (const how of ['a click', 'Tab'])
        test(`#1624 leaves the selected value in place, fires "invalid" once, and leaves the focus where the user put it with ${how}`, async ({ mount, page }) => {
            const t = await mount(`<input value='[{"value":"1","name":"Ann"}]'><input id="outside">`, people, { a11y: { focusableTags: true } })

            await valueText(t).click()
            await typeAtEnd(t, 'z')
            how == 'Tab' ? await page.keyboard.press('Tab') : await page.locator('#outside').click()

            await expectAnn(t)
            await expect(page.locator('#outside')).toBeFocused()
            await expect(t.scope).not.toHaveClass(/tagify--focus/)
            expect(await t.events('edit:beforeUpdate', 'edit:updated')).toEqual([])
            expect(await t.changes()).toEqual([])
            await expect(t.original).toHaveValue('[{"value":"1","name":"Ann"}]')
        })

    // each row: what the listener calls
    for (const method of ['removeAllTags', 'removeTags'])
        test(`#1624 lets a listener of "invalid" remove the value with ${method}() and focus the input`, async ({ mount, page }) => {
            const t = await mount('<input value="Ann">', people, { tagTextProp: 'value', whitelist: ['Ann', 'Bob'] })

            await t.run((tagify, method) => {
                const focus = () => tagify.DOM.input.focus()

                // the input is hidden until the value is removed, which removeTags() does later
                tagify.on('invalid', () => {
                    const removing = tagify[method]()
                    method == 'removeTags' ? removing.then(focus) : focus()
                })
            }, method)
            await valueText(t).click()
            await typeAtEnd(t, 'z')
            await page.keyboard.press('Enter')
            await t.expectTags()

            // the field knows that it has the focus: the list reacts to the keys
            await expect(t.input).toBeFocused()
            await page.keyboard.type('B')
            await expect(t.suggestion('Bob')).toBeVisible()
            await t.listReady()
            await page.keyboard.press('ArrowDown')
            await page.keyboard.press('Enter')
            await t.expectTags('Bob')
        })

    test('#1624 stays open for correction when the value was refused before the edit too', async ({ mount, page }) => {
        const t = await mount('<input><button id="outside">outside</button>', people, { tagTextProp: 'value', whitelist: [], pattern: '^[0-9]+$' })

        await t.type('Ann')
        await page.locator('#outside').click()
        await expect(t.invalidTags).toHaveText(['Ann'])
        await valueText(t).click()
        await typeAtEnd(t, 'z')
        await page.locator('#outside').click()

        await expect.poll(async () => (await t.events('invalid')).map(event => event.data.value)).toEqual(['Annz'])
        await expect(valueText(t)).toHaveText('Annz')
    })

    // each row: the setting, and what the original field holds. The text has the focus after a choice, but is not in edit mode
    for (const [title, settings, field] of [
        ['with `tagTextProp`', {}, '[{"value":"1","name":"Ann"}]'],
        ['without `tagTextProp`', { tagTextProp: 'value', whitelist: ['Ann', 'Bob'] }, '[{"value":"Ann"}]'],
    ])
        test(`#1624 right after a choice leaves the chosen value in place, ${title}`, async ({ mount, page }) => {
            const t = await mount('<input><button id="outside">outside</button>', people, settings)

            await t.input.click()
            await page.locator(sel.dropdownItem).first().click()
            await expect(valueText(t)).toBeFocused()
            await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
            await typeAtEnd(t, 'z')
            await page.locator('#outside').click()

            await expectAnn(t)
            expect(await t.changes()).toEqual([field])
            await expect(t.original).toHaveValue(field)
        })
})

// each row: how the suggestion is chosen
for (const how of ['a click', 'Enter'])
    test(`a refused suggestion chosen with ${how} leaves the selected value in place, also with the default \`createInvalidTags: true\``, async ({ mount, page }) => {
        const t = await mount('<input value="apple">', select, { blacklist: ['banana'] })

        await valueText(t).click()
        await listListens(t)
        if (how == 'Enter') {
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.type('ban')
            await expect(t.suggestion('banana')).toBeVisible()
            await page.keyboard.press('ArrowDown')
            await page.keyboard.press('Enter')
        }
        else await t.suggestion('banana').click()

        await expect.poll(async () => (await t.events('invalid')).map(event => event.data.value)).toEqual(['banana'])
        await t.expectTags('apple')
        await expect(t.invalidTags).toHaveCount(0)
        expect(await t.events('add', 'remove')).toEqual([])
        expect(await t.changes()).toEqual([])

        // and another one can be chosen
        await valueText(t).click()
        await t.suggestion('cherry').click()
        await t.expectTags('cherry')
    })

for (const method of ['removeAllTags', 'removeTags'])
    test(`a refused suggestion is not left in the input when a listener of "invalid" clears the field with ${method}()`, async ({ mount, page }) => {
        const t = await mount('<input value="apple"><button id="outside">outside</button>', select, { blacklist: ['banana'] })

        await t.run((tagify, method) => { tagify.on('invalid', () => tagify[method]()) }, method)
        await valueText(t).click()
        await t.suggestion('banana').click()
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await expect(t.input).toHaveText('')
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
        await page.locator('#outside').click()

        await t.expectTags()
    })
