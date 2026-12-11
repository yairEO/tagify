import { test, expect, sel } from './support/fixtures'
import defaults from '../src/parts/defaults'

const focused = new RegExp(defaults.classNames.focus)
const active = new RegExp(defaults.classNames.dropdownItemActive)

test('#77 a field with the `autofocus` attribute starts focused', async ({ mount, browserName }) => {
    test.fail(browserName == 'webkit', 'in WebKit the focus ends up on the original (hidden) field, not on the Tagify input')

    const t = await mount('<input value="tag1,tag2" autofocus>')

    await expect(t.input).toBeFocused()
    await expect(t.scope).toHaveClass(focused)
})

test('a field without `autofocus` does not start focused', async ({ mount }) => {
    const t = await mount('<input value="tag1,tag2">')

    await expect(t.input).not.toBeFocused()
    await expect(t.scope).not.toHaveClass(focused)
})

test('gains focus on click and loses it on a click outside', async ({ mount, page }) => {
    const t = await mount('<input value="tag1,tag2"><button>outside</button>')

    await t.input.click()
    await expect(t.scope).toHaveClass(focused)

    await page.getByRole('button', { name: 'outside' }).click()
    await expect(t.scope).not.toHaveClass(focused)
    expect((await t.events('focus', 'blur')).map(event => event.type)).toEqual(['focus', 'blur'])
})

test('#1219 a field inside a <label> can be clicked and typed into', async ({ mount, page }) => {
    const t = await mount('<label>Tags <input></label>')

    await t.scope.click()
    await t.type('a')
    await t.press('Enter')

    await t.expectTags('a')
    await expect(t.input).toBeFocused()
    await expect(t.original).not.toBeFocused()
    await expect(page.locator('label')).toHaveAttribute('for', '')
})

for (const method of ['setReadonly', 'setDisabled'])
    test(`#1328 ${method}(true) leaves the focus of another field alone`, async ({ mount, page }) => {
        const t = await mount('<input value="a"><input aria-label="other">')
        const other = page.getByLabel('other')

        await other.focus()
        await t.run((tagify, method) => { tagify[method](true) }, method)

        await expect(other).toBeFocused()
    })

test.describe('keeping the focus', () => {
    test('#594 a click on the × of a tag leaves the focus in the input', async ({ mount, page }) => {
        const t = await mount('<input value="a, b">')

        await t.input.click()
        await t.tag('a').locator(sel.tagX).click()
        await t.expectTags('b')
        await expect(t.input).toBeFocused()

        await page.keyboard.type('c')
        await page.keyboard.press('Enter')
        await t.expectTags('b', 'c')
    })

    test('#298 #207 after a click on a suggestion, the input has the focus and Backspace removes the new tag', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 } }))

        await t.pauseClock()
        await t.input.click()
        await page.clock.runFor(50)
        await t.listReady()
        await t.suggestion('a').click()
        await page.clock.runFor(200)
        await expect(t.input).toBeFocused()

        await page.keyboard.press('Backspace')
        await t.resumeClock()

        await t.expectTags()
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
    })

    test('#543 Tab completes the highlighted suggestion and a second Tab adds it, and the focus never leaves', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input><button>next</button>', el => new Tagify(el, {
            whitelist: ['aaa', 'bbb', 'ccc'],
            dropdown: { enabled: 2, highlightFirst: true },
        }))

        await t.pauseClock()
        await t.type('cc')
        await page.clock.runFor(50)
        await expect(t.suggestion('ccc')).toHaveClass(active)
        await t.listReady()

        await page.keyboard.press('Tab')
        await page.clock.runFor(150)
        await expect(t.input).toHaveText('ccc')
        await expect(t.input).toBeFocused()

        await page.keyboard.press('Tab')
        await page.clock.runFor(150)
        await expect(t.input).toBeFocused()

        await page.keyboard.type('x')
        await t.resumeClock()
        await t.expectTags('ccc')
        await expect(t.input).toHaveText('x')
        await expect(t.input).toBeFocused()
    })

    test('#1166 a click on the padding of the field keeps the focus in the input', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{padding:30px}</style><input><div><button>outside</button></div>')

        await t.input.click()
        await t.scope.click({ position: { x: 8, y: 8 } })
        await page.keyboard.type('abc')

        await expect(t.input).toBeFocused()
        await expect(t.input).toHaveText('abc')

        await page.getByRole('button', { name: 'outside' }).click()
        await expect(t.scope).not.toHaveClass(focused)
    })

    test('a click on the padding of a field that does not have the focus focuses the input, and the typed text lands in it', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{padding:30px}</style><input value="a">')

        await t.scope.click({ position: { x: 8, y: 8 } })
        await page.keyboard.type('abc')

        await expect(t.input).toBeFocused()
        await expect(t.input).toHaveText('abc')
    })

    test('with `focusable: false`, a click on the padding does not focus the input', async ({ mount }) => {
        const t = await mount('<style>.tagify{padding:30px}</style><input value="a">', el => new Tagify(el, { focusable: false }))

        await t.scope.click({ position: { x: 8, y: 8 } })

        expect(await t.settled(tagify => document.activeElement == tagify.DOM.input)).toBe(false)
    })

    test('a press on a × that is dragged off before the release leaves the focus in the input', async ({ mount, page }) => {
        const t = await mount('<input value="a,b"><button>outside</button>')
        const box = await t.tag('a').locator(sel.tagX).boundingBox()

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.move(box.x + box.width / 2, box.y + 200)
        await page.mouse.up()

        await t.expectTags('a', 'b')
        await expect(t.input).toBeFocused()
    })

    test('#749 a click on a suggestion that lies over another field adds it to its own field', async ({ mount }) => {
        const t = await mount('<div><input></div><div><input></div>', () => [...document.querySelectorAll('input')].map(field =>
            new Tagify(field, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 } })))
        const b = t.other(1)

        await t.input.click()
        await expect(t.suggestions).toHaveCount(3)
        await t.listReady()
        await t.suggestion('a').click()

        await t.expectTags('a')
        await expect(t.input).toBeFocused()
        await b.expectTags()
        await expect(b.scope).not.toHaveClass(focused)
        expect(await b.events('focus', 'dropdown:show')).toEqual([])
    })

    test('#521 a second click on the placeholder keeps the focus, and the typed text lands in the input', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input placeholder="Write something">')

        await t.pauseClock()
        await t.input.click()
        await page.clock.runFor(600)

        const box = await t.input.boundingBox()

        await t.input.click({ position: { x: 30, y: box.height / 2 } })
        await page.keyboard.type('abc')

        await expect(t.input).toHaveText('abc')
        await expect(t.input).toBeFocused()
        await t.resumeClock()
    })
})

test.describe('moving the focus with Tab', () => {
    test('#1003 the original field never gets the focus', async ({ mount, page }) => {
        const t = await mount('<input><button id="next">next</button>', el => {
            window.originalFocused = 0
            el.addEventListener('focus', () => window.originalFocused++)

            return new Tagify(el)
        })

        expect(await t.original.evaluate(field => field.tabIndex)).toBe(-1)

        await t.input.focus()
        await page.keyboard.type('x')
        await page.keyboard.press('Tab')
        await t.expectTags('x')

        await page.keyboard.press('Tab')
        await expect(page.locator('#next')).toBeFocused()
        await page.keyboard.type('abc')

        await expect(t.original).toHaveValue('[{"value":"x"}]')
        expect(await page.evaluate(() => window.originalFocused)).toBe(0)
    })

    test('#616 Tab and Shift+Tab on an empty field move to the next and the previous field', async ({ mount, page }) => {
        const t = await mount('<input id="a"><input class="t"><input id="b">', () => new Tagify(document.querySelector('.t')))

        await t.input.focus()
        await page.keyboard.press('Tab')
        await expect(page.locator('#b')).toBeFocused()

        await t.input.focus()
        await page.keyboard.press('Shift+Tab')
        await expect(page.locator('#a')).toBeFocused()

        await t.expectTags()
    })

    test('leaving the field puts the input back after the last tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b"><button>outside</button>')
        const inputIsLast = () => t.run(tagify => tagify.DOM.input.previousElementSibling == tagify.getTagElms().at(-1))

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => t.run(tagify => tagify.DOM.input.previousElementSibling == tagify.getTagElms()[0])).toBe(true)

        await page.getByRole('button', { name: 'outside' }).click()

        await expect.poll(inputIsLast).toBe(true)
        await expect(t.input).not.toBeFocused()
    })

    test('#293 reaching the field with Tab and leaving it with Tab, with no item highlighted, adds nothing and closes the list', async ({ mount, page }) => {
        const t = await mount('<input id="first"><input class="t"><input id="next">', () =>
            new Tagify(document.querySelector('.t'), { whitelist: ['a', 'b'], dropdown: { enabled: 0, highlightFirst: false } }))

        await page.locator('#first').focus()
        await page.keyboard.press('Tab')
        await expect(t.suggestions).toHaveCount(2)
        await t.listReady()
        await page.keyboard.press('Tab')

        await expect(page.locator('#next')).toBeFocused()
        await expect(t.dropdown).toHaveCount(0)
        await t.expectTags()
        expect(await t.events('add')).toEqual([])
    })

    test('#1431 Tab and Shift+Tab through three select fields focus one at a time, each with its own list', async ({ mount, page }) => {
        await page.clock.install()

        const html = '<button>before</button>' + '<input value="a">'.repeat(3) + '<button>next</button>'
        const t = await mount(html, () => [...document.querySelectorAll('input')].map(field =>
            new Tagify(field, { mode: 'select', whitelist: ['a', 'b'] })))

        // which instance has the focus, and which instances show their list
        const state = () => page.evaluate(() => ({
            focused: window.tagifies.findIndex(tagify => tagify.DOM.scope.contains(document.activeElement)),
            lists: window.tagifies.flatMap((tagify, index) => document.body.contains(tagify.DOM.dropdown) ? [index] : []),
        }))

        await t.pauseClock()
        await page.getByRole('button', { name: 'before' }).focus()

        for (const [key, index] of [['Tab', 0], ['Tab', 1], ['Tab', 2], ['Shift+Tab', 1], ['Shift+Tab', 0]]) {
            await page.keyboard.press(key)
            await page.clock.runFor(150)

            const { focused, lists } = await state()

            expect(focused, `after ${key}`).toBe(index)
            expect(lists.filter(list => list != index), `after ${key}`).toEqual([])
        }

        await t.resumeClock()
        for (const index of [0, 1, 2]) await t.other(index).expectTags('a')
    })

    test('Tab and Shift+Tab pressed 50 ms apart through three select fields focus one field after the other', async ({ mount, page }) => {
        test.fail(true, 'the last Shift+Tab stays in the middle field (0, 1, 2, 1, 1), in every engine and for any gap up to 60 ms; from 120 ms on it passes')

        await page.clock.install()

        const html = '<button>before</button>' + '<input value="a">'.repeat(3) + '<button>next</button>'
        const t = await mount(html, () => [...document.querySelectorAll('input')].map(field =>
            new Tagify(field, { mode: 'select', whitelist: ['a', 'b'] })))
        const focusedInstance = () => page.evaluate(() => window.tagifies.findIndex(tagify => tagify.DOM.scope.contains(document.activeElement)))
        const reached = []

        await t.pauseClock()
        await page.getByRole('button', { name: 'before' }).focus()

        for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
            await page.keyboard.press(key)
            await page.clock.runFor(50)
            reached.push(await focusedInstance())
        }

        expect(reached).toEqual([0, 1, 2, 1, 0])

        await t.resumeClock()
        for (const index of [0, 1, 2]) await t.other(index).expectTags('a')
    })
})

test.describe('not taking the focus', () => {
    test('#1115 creating the field and adding a tag leave the focus and the selection of another field alone', async ({ mount, page }) => {
        const t = await mount('<input value="a,b"><input id="other" value="hello">', el => {
            const other = document.querySelector('#other')

            other.focus()
            other.select()
            window.early = []

            const record = event => window.early.push(event.type)

            return new Tagify(el, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 }, callbacks: { focus: record, 'dropdown:show': record } })
        })

        await t.run(tagify => { tagify.addTags('c') })

        await t.expectTags('a', 'b', 'c')
        await expect(page.locator('#other')).toBeFocused()
        expect(await page.locator('#other').evaluate(field => [field.selectionStart, field.selectionEnd])).toEqual([0, 5])
        expect(await t.events('focus', 'dropdown:show')).toEqual([])
        expect(await page.evaluate(() => window.early)).toEqual([])
        await expect(t.dropdown).toHaveCount(0)
    })

    const CE = '<input value="a"><div id="ce" contenteditable>hello</div>'

    // each row: what happens, the page, the `init`, what the test does then, the text of #ce once a key is typed (null:
    // no key is typed), and the text of the page that stays selected (null: none)
    const outside = [
        ['the field written from outside while another editable element has the caret', CE, undefined, async (t, page) => {
            await page.locator('#ce').click()
            await page.keyboard.press('Home')
            await page.keyboard.press('ArrowRight')
            await page.keyboard.press('ArrowRight')
            await t.original.evaluate(field => { field.value = 'b' })
            await t.expectTags('b')
        }, 'heZllo', null],
        ['creating the field while another editable element has the caret', CE, el => {
            const range = document.createRange()

            document.querySelector('#ce').focus()
            range.setStart(document.querySelector('#ce').firstChild, 2)
            getSelection().removeAllRanges()
            getSelection().addRange(range)

            return new Tagify(el)
        }, async () => {}, 'heZllo', null],
        ['creating the field while text of the page is selected', '<input value="a"><p>hello world</p>', el => {
            const range = document.createRange()

            range.setStart(document.querySelector('p').firstChild, 6)
            range.setEnd(document.querySelector('p').firstChild, 11)
            getSelection().removeAllRanges()
            getSelection().addRange(range)

            return new Tagify(el)
        }, async () => {}, null, 'world'],
        // in WebKit a click does not focus a button, and the caret stays where the typing left it: only the focus is checked.
        // The button comes first, so that the tag added by the blur does not move it away from under the mouse
        ['addTags() called by a button after typing in the field', '<button>add</button><input value="a">', el => {
            const tagify = new Tagify(el)

            document.querySelector('button').addEventListener('click', () => tagify.addTags('x', true))
            return tagify
        }, async (t, page) => {
            await t.type('q')
            await page.locator('button').click()
            await t.expectTags('a', 'q', 'x')
        }, null, null],
        ['a click into another editable element after typing in the field, which adds the typed text', CE, undefined, async (t, page) => {
            await t.type('q')
            await page.locator('#ce').click()
            await t.expectTags('a', 'q')
        }, /Z/, null],
    ]

    for (const [what, html, init, act, typed, selected] of outside)
        test(`${what} leaves the focus and the caret outside alone`, async ({ mount, page }) => {
            const t = await mount(html, init)

            await act(t, page)

            await expect(t.input).not.toBeFocused()
            if (selected) expect(await page.evaluate(() => String(getSelection()))).toBe(selected)
            if (typed == null) return

            await page.keyboard.type('Z')
            await expect(page.locator('#ce')).toHaveText(typed)
            await expect(t.input).toHaveText('')
        })

    test('#1064 #949 a click beside or below the field does not focus it', async ({ mount, page, browserName }) => {
        // seen in the WebKit build for Windows only: the build for Linux, which CI runs, passes
        test.fail(browserName == 'webkit' && process.platform == 'win32', 'the click below the box puts the focus in Tagify\'s input and `focus` fires (the class is not set)')

        const t = await mount('<div style="width:800px;padding:40px"><style>.tagify{width:200px}</style><input></div>')
        const box = await t.scope.boundingBox()

        for (const [x, y] of [[box.x + box.width + 20, box.y + box.height / 2], [box.x + box.width / 2, box.y + box.height + 20]]) {
            await page.mouse.click(x, y)

            expect(await page.evaluate(() => document.activeElement == document.body)).toBe(true)
            await expect(t.scope).not.toHaveClass(focused)
        }

        expect(await t.events('focus')).toEqual([])
    })

    test('#1046 a click on a tag that is not editable does not edit it, and a click outside removes the focus', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', el => new Tagify(el, { editTags: { clicks: 1 } }))

        await t.run(tagify => { tagify.addTags([{ value: 'a', editable: false }]) })
        await t.tag('a').click()
        await expect(t.tag('a')).not.toHaveClass(new RegExp(defaults.classNames.tagEditing))

        await page.getByRole('button', { name: 'outside' }).click()
        await expect(t.scope).not.toHaveClass(focused)
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        expect(await t.events('edit:start')).toEqual([])
    })
})
