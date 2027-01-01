import { test, expect, sel } from './support/fixtures'

const BACKSPACE_IN_WEBKIT = 'outside an editable element, Backspace makes the WebKit build of Playwright go back in history, which unloads the page'

// the four ways a field becomes read-only or disabled. Each row: its name, the markup, the method called after the
// creation (nothing when the attribute does it), and the attribute <tags> gets
const WAYS = [
    ['the `readonly` attribute', '<input readonly value="a,b">', null, 'readonly'],
    ['setReadonly(true)', '<input value="a,b">', 'setReadonly', 'readonly'],
    ['the `disabled` attribute', '<input disabled value="a,b">', null, 'disabled'],
    ['setDisabled(true)', '<input value="a,b">', 'setDisabled', 'disabled'],
]

// creates Tagify with `settings`, then calls `method(true)` if one is given
const lockedBy = (el, [method, settings]) => {
    const tagify = new Tagify(el, settings)

    if (method) tagify[method](true)

    return tagify
}

const mountLocked = (mount, [html, method], settings = {}) => mount(html, lockedBy, [method, settings])

// no element of Tagify can be typed into
const expectNothingEditable = t => expect(t.scope.locator('[contenteditable]:not([contenteditable="false"])')).toHaveCount(0)
const isFocusInside = t => t.run(tagify => tagify.DOM.scope.contains(document.activeElement))
const editEvents = async t => (await t.events()).map(event => event.type).filter(type => type.startsWith('edit:'))

for (const [way, html, method, attribute] of WAYS) {
    const isDisabled = attribute == 'disabled'

    test.describe(`made read-only by ${way}`, () => {
        test('<tags> has the attribute, nothing is editable and the X buttons are hidden', async ({ mount }) => {
            const t = await mountLocked(mount, [html, method])

            await expect(t.scope).toHaveAttribute(attribute)
            await expectNothingEditable(t)
            await expect(t.tags.locator(sel.tagX)).toHaveCount(2)
            for (const x of await t.tags.locator(sel.tagX).all()) await expect(x).toHaveCSS('display', 'none')
        })

        test('a paste adds no tag', async ({ mount }) => {
            const t = await mountLocked(mount, [html, method])

            await t.paste('x')

            await t.expectTags('a', 'b')
            await expect(t.input).toHaveText('')
        })

        test('a double-click on a tag does not edit it', async ({ mount }) => {
            const t = await mountLocked(mount, [html, method])

            // a disabled <tags> has `pointer-events: none`
            await t.tag('a').dblclick({ force: isDisabled })

            await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
            await expectNothingEditable(t)
            expect(await editEvents(t)).toEqual([])
        })

        test('turned off again, tags can be added, removed and edited', async ({ mount, page }) => {
            const t = await mountLocked(mount, [html, method], { dropdown: { enabled: 2 } })

            await t.run((tagify, isDisabled) => { isDisabled ? tagify.setDisabled(false) : tagify.setReadonly(false) }, isDisabled)
            await expect(t.scope).not.toHaveAttribute(attribute)

            await t.input.click()
            await t.type('c')
            await t.press('Enter')
            await t.expectTags('a', 'b', 'c')

            await t.paste('d')
            await t.expectTags('a', 'b', 'c', 'd')

            await t.press('Backspace')
            await t.expectTags('a', 'b', 'c')

            await t.tag('c').locator(sel.tagX).click()
            await t.expectTags('a', 'b')

            await t.tag('b').dblclick()
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.type('z')
            await page.keyboard.press('Enter')
            await t.expectTags('a', 'z')
        })
    })
}

test('#89 a read-only field shows no input and no placeholder, and typing adds nothing', async ({ mount, page }) => {
    const t = await mount('<input readonly value="a,b" placeholder="type here">')
    const box = await t.scope.boundingBox()

    await t.scope.click({ position: { x: box.width - 3, y: box.height / 2 } })
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await expect(t.scope).toHaveAttribute('readonly')
    expect(await t.input.evaluate(input => input.isContentEditable)).toBe(false)
    await expect(t.input).toBeHidden()
    await t.expectTags('a', 'b')
})

test('after setReadonly(true), typing in the field adds nothing', async ({ mount, page }) => {
    const t = await mount('<input value="a,b">', el => {
        const tagify = new Tagify(el, { dropdown: { enabled: 2 } })

        tagify.setReadonly(true)

        return tagify
    })

    await t.scope.click()
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'b')
    await expect(t.input).toHaveText('')
})

for (const [way, html, method] of WAYS.slice(0, 2))
    test(`#984 #943 Backspace removes nothing from a read-only field, made read-only by ${way}`, async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', BACKSPACE_IN_WEBKIT)

        const t = await mountLocked(mount, [html, method])

        await t.tag('a').click()
        await page.keyboard.press('Backspace')

        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

test('#1195 Enter, Backspace and Delete on a tag of a read-only field neither edit nor remove it', async ({ mount, page, browserName }) => {
    test.skip(browserName == 'webkit', BACKSPACE_IN_WEBKIT)

    const t = await mount('<input readonly value="a,b">')

    await t.tag('a').click()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Delete')

    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
    await expectNothingEditable(t)
    await t.expectTags('a', 'b')
    expect((await t.events()).map(event => event.type).filter(type => type == 'remove' || type.startsWith('edit:'))).toEqual([])
})

test.describe('setReadonly(false)', () => {
    // each row: the settings
    const cases = [
        [{ dropdown: { enabled: 2 } }],
        [{}],
    ]

    for (const [settings] of cases)
        test(`#1454 tags can be added again, with the settings ${JSON.stringify(settings)}`, async ({ mount }) => {
            const t = await mount('<input readonly value="a">', (el, settings) => new Tagify(el, settings), settings)

            await t.run(tagify => { tagify.setReadonly(false) })
            await t.type('b')
            await t.press('Enter')

            await t.expectTags('a', 'b')
        })
})

// turns read-only (or disabled) off in a field created without a `dropdown` setting, and types a tag
async function typeAfterUnlocking(mount, html, method, attribute) {
    const t = await mount(html)

    await t.run((tagify, method) => { tagify[method](false) }, method)
    await expect(t.scope).not.toHaveAttribute(attribute)

    await t.input.click()
    await t.type('abc')
    await t.press('Enter')

    await t.expectTags('abc')
    expect(await t.input.evaluate(input => input.innerHTML)).not.toMatch(/<br|\n/)
}

test('#1454 setReadonly(false) without a `dropdown` setting lets a tag be typed', async ({ mount }) => {
    await typeAfterUnlocking(mount, '<input readonly>', 'setReadonly', 'readonly')
})

test('#1221 setDisabled(false) without a `dropdown` setting lets a tag be typed', async ({ mount }) => {
    await typeAfterUnlocking(mount, '<input disabled>', 'setDisabled', 'disabled')
})

test('#671 setReadonly(true) ends an edit and keeps the tags from being edited, and setReadonly(false) undoes it', async ({ mount }) => {
    const t = await mount('<input value="a,b">', el => new Tagify(el, { dropdown: { enabled: 2 } }))

    await t.tag('a').dblclick()
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
    await t.run(tagify => { tagify.setReadonly(true) })
    // the edit ended: setReadonly() took the focus out of Tagify (the double-click below focuses the tag `b` again)
    expect(await isFocusInside(t)).toBe(false)
    await t.tag('b').dblclick()

    await expect(t.scope).toHaveAttribute('readonly')
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
    expect(await t.input.evaluate(input => input.contentEditable)).toBe('false')
    expect(await t.tag('b').evaluate(tag => tag.querySelector('[contenteditable]:not([contenteditable="false"])') == null)).toBe(true)

    await t.run(tagify => { tagify.setReadonly(false) })
    await expect(t.scope).not.toHaveAttribute('readonly')
    await t.type('c')
    await t.press('Enter')

    await t.expectTags('a', 'b', 'c')
})

for (const lock of ['setReadonly', 'setDisabled'])
    test(`#1645 with \`a11y.focusableTags\`, the keys on a focused tag change nothing after ${lock}(true)`, async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['p', 'q'], dropdown: { enabled: 0 }, a11y: { focusableTags: true } }))
        const tag = t.tag('a')

        await t.run((tagify, lock) => { tagify[lock](true) }, lock)

        await tag.focus()
        // the list would open on the first press, and take the keys after it (#1645)
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        await page.keyboard.press('Delete')
        await page.keyboard.press('Backspace')

        await expect(tag).toBeFocused()
        expect(await t.events('edit:start', 'remove', 'dropdown:show')).toEqual([])
        await t.expectTags('a', 'b')
    })

for (const lock of ['setReadonly', 'setDisabled'])
    test(`#1645 ${lock}(true) closes a list that is open while a × has the focus, and Enter then adds nothing`, async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['p', 'q'], dropdown: { enabled: 0 }, a11y: { focusableTags: true } }))

        await t.input.click()
        await t.listReady()
        await t.press('Shift+Tab')
        await expect(t.tag('b').locator(sel.tagX)).toBeFocused()
        await t.run((tagify, lock) => { tagify[lock](true) }, lock)
        await page.keyboard.press('Enter')

        await t.expectTags('a', 'b')
        await expect(t.suggestions).toHaveCount(0)
        await expect(t.scope).not.toHaveClass(new RegExp(sel.focus.slice(1)))

        // the focus has left the field: once it is unlocked, a key pressed elsewhere is not for it
        await t.forgetEvents()
        await t.run((tagify, lock) => { tagify[lock](false) }, lock)
        await page.keyboard.press('ArrowDown')
        expect(await t.events('dropdown:show')).toEqual([])
    })

// a field created read-only has no focus listeners yet: with the focus kept, its list would ignore the keys
test('setReadonly(false) on an empty focused field that was created read-only takes its focus', async ({ mount }) => {
    const t = await mount('<input readonly>')

    await t.input.focus()
    await expect(t.input).toBeFocused()
    await t.run(tagify => { tagify.setReadonly(false) })

    await expect(t.input).not.toBeFocused()
})

test('setReadonly(false) on a field that is not locked leaves the focus and the typed text', async ({ mount }) => {
    const t = await mount('<input value="a">')

    await t.type('b')
    await t.run(tagify => { tagify.setReadonly(false) })

    await t.expectTags('a')
    await expect(t.input).toBeFocused()
    await expect(t.input).toHaveText('b')
})

test('#1625 in a shadow root, setReadonly(true) ends an edit and saves its text', async ({ mount, page }) => {
    const t = await mount('<div id="host"></div>', () => {
        const root = document.querySelector('#host').attachShadow({ mode: 'open' }),
            input = document.createElement('input')

        input.value = 'a,b'
        // the styles of the page do not reach into a shadow root
        root.append(document.querySelector('link[rel=stylesheet]').cloneNode(), input)

        return new Tagify(input)
    })

    await t.tag('b').dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('c')
    await t.run(tagify => { tagify.setReadonly(true) })

    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
    await t.expectTags('a', 'c')
})

test('#1328 setReadonly(true) and setDisabled(true) leave the focus where it is', async ({ mount, page }) => {
    const t = await mount('<input value="a"><input id="other">')
    const other = page.locator('#other')

    await other.focus()

    await t.run(tagify => { tagify.setReadonly(true) })
    await expect(other).toBeFocused()

    await t.run(tagify => { tagify.setDisabled(true) })
    await expect(other).toBeFocused()
})

test('#920 #854 a disabled field takes no input and opens no suggestions', async ({ mount, page }) => {
    const t = await mount('<input disabled value="a">', el => new Tagify(el, { whitelist: ['x1', 'x2'], dropdown: { enabled: 0 } }))

    await t.scope.click({ force: true })
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await expect(t.scope).toHaveAttribute('disabled')
    await expectNothingEditable(t)
    expect(await t.run(tagify => tagify.settings.userInput)).toBe(false)
    await t.expectTags('a')
    expect(await t.events('dropdown:show')).toEqual([])
    await expect(t.suggestions).toHaveCount(0)
    expect(await isFocusInside(t)).toBe(false)
})

test('#1002 after setDisabled(true) the field cannot be focused, also not with Tab', async ({ mount, page }) => {
    const t = await mount('<button id="prev">prev</button><input value="a"><button id="after">after</button>', el => {
        const tagify = new Tagify(el)

        tagify.setDisabled(true)

        return tagify
    })

    await t.scope.click({ force: true })
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')
    expect(await isFocusInside(t)).toBe(false)

    await page.locator('#prev').focus()
    await page.keyboard.press('Tab')

    await expect(page.locator('#after')).toBeFocused()
    await expect(t.scope).toHaveAttribute('disabled')
    expect(await t.input.evaluate(input => [input.contentEditable, input.tabIndex])).toEqual(['false', -1])
    await t.expectTags('a')
})

// each row: how the select field is made read-only, the markup after the button, and whether setReadonly(true) is called
// after the creation
const readonlySelect = [
    ['the `readonly` attribute', '<input readonly value="a">', false],
    ['setReadonly(true)', '<input value="a">', true],
]

for (const [way, html, setReadonly] of readonlySelect)
    test(`#1443 a select field made read-only by ${way} takes no typing after Tab, and nothing in it is editable`, async ({ mount, page }) => {
        const t = await mount('<button>before</button>' + html, (el, setReadonly) => {
            const tagify = new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })

            if (setReadonly) tagify.setReadonly(true)

            return tagify
        }, setReadonly)

        await page.getByRole('button', { name: 'before' }).focus()
        await page.keyboard.press('Tab')
        await page.keyboard.type('xyz')

        await t.expectTags('a')
        await expectNothingEditable(t)
        await expect(t.suggestions).toHaveCount(0)
    })

for (const [title, value] of [['', 'a'], [', nor with a value that has `editable: false` (#1711)', '[{"value":"a","editable":false}]']])
    test(`a select field after setDisabled(true) cannot be focused with Tab, and its value stays${title}`, async ({ mount, page }) => {
        const t = await mount(`<button>before</button><input value='${value}'>`, el => {
            const tagify = new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })

            tagify.setDisabled(true)

            return tagify
        })

        await page.getByRole('button', { name: 'before' }).focus()
        await page.keyboard.press('Tab')
        await page.keyboard.type('xyz')

        expect(await isFocusInside(t)).toBe(false)
        await t.expectTags('a')
    })

test('an empty field with the `disabled` attribute cannot be focused with Tab', async ({ mount, page }) => {
    const t = await mount('<button>before</button><input disabled placeholder="type here"><button>after</button>')

    await page.getByRole('button', { name: 'before' }).focus()
    await page.keyboard.press('Tab')
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    expect(await isFocusInside(t)).toBe(false)
    await t.expectTags()
})

test('the setting `required: true` gives <tags> the `required` attribute', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { required: true }))

    await expect(t.scope).toHaveAttribute('required')
})

test('the setting `required: true` marks an emptied select field invalid, and leaves the original field without `required`', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { mode: 'select', whitelist: ['a', 'b'], required: true }))

    await t.input.click()
    await t.type('a')
    await t.press('Backspace')

    await expect(t.input).toHaveText('')
    await expect(t.scope).toHaveClass(new RegExp(sel.tagInvalid.slice(1)))
    await expect(t.scope).toHaveAttribute('title', 'empty')
    await expect(t.original).not.toHaveAttribute('required')
})

// turns off the lock of `attribute` ('readonly' or 'disabled') with its own method
const unlock = (t, attribute) => t.run((tagify, attribute) => {
    attribute == 'disabled' ? tagify.setDisabled(false) : tagify.setReadonly(false)
}, attribute)

test.describe('unlocking gives back what locking took', () => {
    for (const [way, html, method, attribute] of WAYS)
        test(`#1498 made read-only by ${way} without a \`dropdown\` setting, then unlocked, the list opens after two typed characters`, async ({ mount }) => {
            const t = await mountLocked(mount, [html.replace('value="a,b"', 'value="a"'), method], { whitelist: ['abc'] })

            await unlock(t, attribute)
            await t.input.click()
            await t.type('a')
            expect(await t.events('dropdown:show')).toEqual([])
            await t.type('b')

            await expect(t.suggestions).toHaveText(['abc'])
        })

    for (const [way, html, method, attribute] of WAYS)
        test(`a field with \`userInput: false\`, made read-only by ${way} and unlocked, still takes tags only from the list`, async ({ mount }) => {
            const t = await mountLocked(mount, [html.replace('value="a,b"', 'value="a"'), method],
                { userInput: false, whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 } })

            await unlock(t, attribute)
            await t.input.click()
            await expect(t.suggestions).toHaveText(['b', 'c'])
            await t.listReady()
            await t.type('x')

            await expectNothingEditable(t)
            await expect(t.input).toHaveText('')
            await expect(t.suggestions).toHaveText(['b', 'c'])
            await t.suggestion('b').click()
            await t.expectTags('a', 'b')
        })

    // each row: the method that locks and unlocks, and the attribute it sets
    for (const [method, attribute] of [['setReadonly', 'readonly'], ['setDisabled', 'disabled']])
        test(`\`tagify.userInput = false\` set after the creation stays after ${method}(true) and ${method}(false)`, async ({ mount }) => {
            const t = await mount('<input value="a">', (el, method) => {
                const tagify = new Tagify(el, { dropdown: { enabled: 2 } })

                tagify.userInput = false
                tagify[method](true)

                return tagify
            }, method)

            await unlock(t, attribute)
            await t.input.click()
            await t.type('x')
            await t.press('Enter')

            await expectNothingEditable(t)
            await t.expectTags('a')
        })

    for (const method of ['setReadonly', 'setDisabled'])
        for (const state of [true, false])
            test(`#1564 \`tagify.userInput = ${state}\` set after ${method}(true) applies after ${method}(false), and not before`, async ({ mount }) => {
                const t = await mount('<input value="a">', (el, userInput) => new Tagify(el, { userInput }), !state)
                const canType = () => t.input.evaluate(input => input.isContentEditable)

                await t.run((tagify, [method, state]) => { tagify[method](true); tagify.userInput = state }, [method, state])
                expect(await canType()).toBe(false)

                await t.run((tagify, method) => tagify[method](false), method)
                expect(await canType()).toBe(state)
                expect(await t.run(tagify => tagify.userInput)).toBe(state)
            })

    test('#1564 after an unlock, `tagify.userInput` applies at once on a field whose `settings.readonly` the app sets itself', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.run(tagify => {
            tagify.setReadonly(true)
            tagify.setReadonly(false)
            tagify.settings.readonly = true
            tagify.userInput = false
        })

        expect(await t.run(tagify => tagify.userInput)).toBe(false)
        await expectNothingEditable(t)
    })

    test('setReadonly(false) on a field that is not read-only keeps `userInput: false`', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { userInput: false, dropdown: { enabled: 0 } }))

        await t.run(tagify => { tagify.setReadonly(false) })
        await t.input.click()
        await t.type('x')
        await t.press('Enter')

        await expectNothingEditable(t)
        await t.expectTags('a')
    })

    test('setReadonly(true) called twice, then setReadonly(false) once, lets a tag be typed', async ({ mount }) => {
        const t = await mount('<input value="a">', el => {
            const tagify = new Tagify(el)

            tagify.setReadonly(true)
            tagify.setReadonly(true)

            return tagify
        })

        await unlock(t, 'readonly')
        await t.input.click()
        await t.type('b')
        await t.press('Enter')

        await t.expectTags('a', 'b')
    })

    for (const method of ['setReadonly', 'setDisabled'])
        test(`#1661 ${method}(true) on a focused field whose \`blur\` listener locks it too, then ${method}(false), lets a tag be typed`, async ({ mount }) => {
            const t = await mount('<input value="a">', (el, method) => {
                const tagify = new Tagify(el)

                return tagify.on('blur', () => tagify[method](true))
            }, method)

            await t.input.click()
            await t.run((tagify, method) => {
                tagify[method](true)
                tagify[method](false)
            }, method)
            await t.input.click()
            await t.type('b')
            await t.press('Enter')

            await t.expectTags('a', 'b')
        })

    test('setDisabled(false) on a field that is only read-only leaves it read-only and reachable with Tab', async ({ mount, page }) => {
        const t = await mount('<button>before</button><input readonly>', el => new Tagify(el, { dropdown: { enabled: 2 } }))

        await t.run(tagify => { tagify.setDisabled(false) })
        await page.getByRole('button', { name: 'before' }).focus()
        await page.keyboard.press('Tab')

        expect(await isFocusInside(t)).toBe(true)
        await expect(t.scope).toHaveAttribute('readonly')
        await expectNothingEditable(t)
    })

    test('setReadonly(false) unlocks a field whose `settings.readonly` the app set itself', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { dropdown: { enabled: 2 } }))

        await t.run(tagify => {
            tagify.settings.readonly = true
            tagify.setReadonly(false)
        })
        await t.input.click()
        await t.type('b')
        await t.press('Enter')

        await t.expectTags('a', 'b')
    })

    test('a field with `userInput: false`, locked by setReadonly(true) and unlocked, is reached by Tab again', async ({ mount, page }) => {
        const t = await mount('<button>before</button><input value="a">', el => {
            const tagify = new Tagify(el, { userInput: false, whitelist: ['a', 'b'] })

            tagify.setReadonly(true)

            return tagify
        })

        await t.run(tagify => { tagify.setReadonly(false) })
        await page.getByRole('button', { name: 'before' }).focus()
        await page.keyboard.press('Tab')

        expect(await isFocusInside(t)).toBe(true)
        await expectNothingEditable(t)
    })

    test('a field created with `userInput: 0` is locked and unlocked without an error', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { userInput: 0, dropdown: { enabled: 0 } }))

        await t.run(tagify => {
            tagify.setReadonly(true)
            tagify.setReadonly(false)
        })

        await expect(t.scope).not.toHaveAttribute('readonly')
        await expectNothingEditable(t)
        await t.expectTags('a')
    })

    test('a select field created read-only without a `dropdown` setting opens its list on a click once unlocked', async ({ mount }) => {
        const t = await mount('<input readonly value="a">', el => new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] }))

        await t.run(tagify => { tagify.setReadonly(false) })
        await t.tag('a').locator(sel.tagText).click()

        await expect(t.suggestions).toHaveText(['a', 'b'])
    })

    // each row: the markup, the method that unlocks, and the attribute
    for (const [html, attribute] of [['<textarea readonly>hello</textarea>', 'readonly'], ['<textarea disabled>hello</textarea>', 'disabled']])
        test(`a mix-mode field with the \`${attribute}\` attribute and no \`dropdown\` setting takes typed text once unlocked`, async ({ mount, page }) => {
            const t = await mount(html, el => new Tagify(el, { mode: 'mix' }))

            await unlock(t, attribute)
            await t.caret('end')
            await page.keyboard.type(' world')

            await expect(t.original).toHaveValue(/^hello world/)
        })
})

test.describe('a field both read-only and disabled', () => {
    test('setReadonly(false) leaves it disabled, and setDisabled(false) then unlocks it', async ({ mount, page }) => {
        const t = await mount('<button>before</button><input readonly disabled><button>after</button>', el => new Tagify(el, { dropdown: { enabled: 2 } }))

        await t.run(tagify => { tagify.setReadonly(false) })

        await expect(t.scope).toHaveAttribute('disabled')
        await expectNothingEditable(t)
        await page.getByRole('button', { name: 'before' }).focus()
        await page.keyboard.press('Tab')
        await expect(page.getByRole('button', { name: 'after' })).toBeFocused()

        await t.run(tagify => { tagify.setDisabled(false) })
        await t.input.click()
        await t.type('c')
        await t.press('Enter')

        await t.expectTags('c')
    })

    test('setDisabled(false) leaves it read-only', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => {
            const tagify = new Tagify(el, { dropdown: { enabled: 2 } })

            tagify.setReadonly(true)
            tagify.setDisabled(true)

            return tagify
        })

        await unlock(t, 'disabled')

        await expect(t.scope).toHaveAttribute('readonly')
        await expectNothingEditable(t)
        await t.scope.click()
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')
        await t.expectTags('a')
    })
})

test.describe('a select field locked after its creation', () => {
    for (const method of ['setReadonly', 'setDisabled']) {
        test(`after ${method}(true), a value set by addTags() and an empty field from removeAllTags() are not editable`, async ({ mount }) => {
            const t = await mount('<input value="a">', (el, method) => {
                const tagify = new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })

                tagify[method](true)

                return tagify
            }, method)

            await t.run(tagify => { tagify.addTags('b') })
            await t.expectTags('b')
            await expectNothingEditable(t)

            await t.run(tagify => { tagify.removeAllTags() })
            await t.expectTags()
            await expectNothingEditable(t)
        })

        test(`after ${method}(true), Shift+Tab from the next button does not reach the value, and typing leaves it`, async ({ mount, page }) => {
            const t = await mount('<input value="a"><button>after</button>', (el, method) => {
                const tagify = new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })

                tagify[method](true)

                return tagify
            }, method)

            await page.getByRole('button', { name: 'after' }).focus()
            await page.keyboard.press('Shift+Tab')
            await page.keyboard.type('xyz')

            expect(await isFocusInside(t)).toBe(false)
            await t.expectTags('a')
        })
    }

    for (const [way, html, method, attribute] of WAYS)
        test(`made read-only by ${way}, then unlocked, its value can be edited again`, async ({ mount }) => {
            const t = await mount(html.replace('value="a,b"', 'value="a"'), (el, method) => {
                const tagify = new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })

                if (method) tagify[method](true)

                return tagify
            }, method)

            await unlock(t, attribute)

            await expect(t.tag('a').locator(sel.tagText)).toHaveAttribute('contenteditable', 'plaintext-only')
        })

    test('`tagify.userInput = false` makes the value uneditable', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] }))

        await t.run(tagify => { tagify.userInput = false })

        await expectNothingEditable(t)
    })
})

// each row: the field, its mode, its markup between two buttons, the button the focus starts on, the key, and the button
// it reaches
const disabledFields = [
    ['an empty normal-mode field', 'normal', '<input disabled>', 'after', 'Shift+Tab', 'before'],
    ['an empty select-mode field', 'select', '<input disabled>', 'before', 'Tab', 'after'],
    ['an empty mix-mode field', 'mix', '<textarea disabled></textarea>', 'before', 'Tab', 'after'],
    ['a mix-mode field with text and a tag', 'mix', '<textarea disabled>hello [[a]]</textarea>', 'before', 'Tab', 'after'],
]

for (const [field, mode, html, from, key, to] of disabledFields)
    test(`${field} with the \`disabled\` attribute is skipped by ${key}`, async ({ mount, page }) => {
        const t = await mount(`<button>before</button>${html}<button>after</button>`,
            (el, mode) => new Tagify(el, { mode: mode == 'normal' ? undefined : mode }), mode)

        await page.getByRole('button', { name: from }).focus()
        await page.keyboard.press(key)

        await expect(page.getByRole('button', { name: to })).toBeFocused()
        expect(await isFocusInside(t)).toBe(false)
    })

test('#853 a read-only select field shows its value', async ({ mount }) => {
    const t = await mount('<input readonly value="a">', el => new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] }))

    await expect(t.scope).toHaveAttribute('readonly')
    await expect(t.tags).toHaveCount(1)
    await expect(t.tag('a')).toBeVisible()
    const box = await t.tag('a').boundingBox()
    expect(box.width).toBeGreaterThan(0)
    expect(box.height).toBeGreaterThan(0)
    expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a' }])
})

test('the `readonly` setting makes a field read-only without the attribute', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { readonly: true }))

    await t.scope.click()
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await expect(t.scope).toHaveAttribute('readonly')
    await expectNothingEditable(t)
    await t.expectTags('a')
})

test('#1067 a click on a read-only select field opens no suggestions', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input value="a">', el => {
        const tagify = new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })

        tagify.setReadonly(true)

        return tagify
    })

    // a read-only select field has `pointer-events: none`
    await t.scope.locator(sel.tagText).click({ force: true })
    await page.clock.runFor(300)

    await expect(t.suggestions).toHaveCount(0)
    await t.expectTags('a')
})

test.describe('read-only tags', () => {
    const A_READONLY = `<input value='[{"value":"a","readonly":true},{"value":"b"}]'>`

    test('#943 a read-only tag is removed neither by keys nor by removeTags()', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', BACKSPACE_IN_WEBKIT)

        const t = await mount(A_READONLY)

        await t.tag('a').click()
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Delete')
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })
        await t.run(tagify => { tagify.removeTags('a') })

        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

    test('#125 Backspace in the input and removeTags() leave a read-only last tag', async ({ mount }) => {
        const t = await mount(`<input value='[{"value":"a"},{"value":"b","readonly":true}]'>`)

        await t.input.click()
        await t.press('Backspace')
        await t.press('Backspace')
        await t.run(tagify => { tagify.removeTags('b') })

        await expect(t.tag('b')).toHaveCount(1)
        await expect(t.tag('b')).toHaveAttribute('readonly')
        expect((await t.events('remove')).filter(event => event.data?.value == 'b')).toEqual([])
        expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toContain('b')
    })

    test('#950 `readonly: false` makes no read-only tag, `readonly: true` does', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags([{ value: 'TAG 1', readonly: false }, { value: 'TAG 2', readonly: true }]) })
        await t.expectTags('TAG 1', 'TAG 2')

        await expect(t.tag('TAG 1')).not.toHaveAttribute('readonly')
        expect(await t.run(tagify => 'readonly' in tagify.value[0])).toBe(false)
        await expect(t.tag('TAG 2')).toHaveAttribute('readonly')
        await expect(t.tag('TAG 2')).toHaveAttribute('aria-readonly', 'true')
        await expect(t.tag('TAG 2').locator(sel.tagX)).toHaveCSS('display', 'none')

        await t.tag('TAG 1').locator(sel.tagX).click()

        await t.expectTags('TAG 2')
    })

    // two ways to get a tag with `readonly: false` that do not go through `addTags()`
    const NOT_READONLY = [
        ['that `replaceTag()` changed to `readonly: false`', `<input value='[{"value":"a","readonly":true}]'>`, true, '[{"value":"ab","readonly":false}]'],
        ['with `readonly: false` in a mix-mode field', '<textarea>[[{"value":"a","readonly":false}]]</textarea>', false, /^\u200b?\[\[{"value":"ab","readonly":false}]]\s*$/],
    ]

    for (const [name, html, isReplaced, saved] of NOT_READONLY)
        test(`#1735 a tag ${name} has a × and is edited with a double-click`, async ({ mount, page }) => {
            const t = await mount(html, el => new Tagify(el, { mode: el.matches('textarea') ? 'mix' : null }))

            if (isReplaced)
                await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'a', readonly: false }) })

            await expect(t.tag('a').locator(sel.tagX)).not.toHaveCSS('display', 'none')
            await t.tag('a').locator(sel.tagText).dblclick()
            await expect(t.tag('a')).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
            await page.keyboard.press('End')
            await page.keyboard.type('b')
            await page.keyboard.press('Enter')

            await expect(t.original).toHaveValue(saved)
        })

    test("#1735 Backspace with `backspace: 'edit'` edits a tag that `replaceTag()` changed to `readonly: false`", async ({ mount }) => {
        const t = await mount(`<input value='[{"value":"a","readonly":true}]'>`, el => new Tagify(el, { backspace: 'edit' }))

        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'a', readonly: false }) })
        await t.input.click()
        await t.press('Backspace')

        await expect(t.tag('a')).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
    })

    test('a read-only tag cannot be edited while the others can', async ({ mount, page }) => {
        const t = await mount(A_READONLY)

        await t.tag('a').dblclick()
        await expect(t.tag('a')).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        expect(await editEvents(t)).toEqual([])

        await t.tag('b').dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')

        await t.expectTags('a', 'c')
        await expect(t.tag('a')).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await expect(t.tag('a')).toHaveAttribute('readonly')
    })

    test('a read-only tag cannot be removed while the others can', async ({ mount }) => {
        const t = await mount(A_READONLY)

        await t.tag('b').locator(sel.tagX).click()

        await expect(t.tag('a').locator(sel.tagX)).toHaveCSS('display', 'none')
        await t.expectTags('a')
    })
})

test.describe('`userInput: false`', () => {
    const onlyChoose = el => new Tagify(el, { userInput: false, whitelist: ['a', 'b', 'c'] })

    test('typing changes neither the input nor the suggestions', async ({ mount }) => {
        const t = await mount('<input value="a">', onlyChoose)

        await t.input.click()
        await expect(t.suggestions).toHaveText(['b', 'c'])
        await t.listReady()
        await t.type('c')

        await expectNothingEditable(t)
        await expect(t.input).toHaveText('')
        await expect(t.suggestions).toHaveText(['b', 'c'])
        await t.expectTags('a')
    })

    test('a paste adds nothing', async ({ mount }) => {
        const t = await mount('<input value="a">', onlyChoose)

        await t.paste('x')

        await t.expectTags('a')
        await expect(t.input).toHaveText('')
    })

    test('a suggestion can still be chosen', async ({ mount }) => {
        const t = await mount('<input value="a">', onlyChoose)

        await t.input.click()
        await t.listReady()
        await t.suggestion('b').click()

        await t.expectTags('a', 'b')
    })

    test('a tag can still be removed with its X', async ({ mount }) => {
        const t = await mount('<input value="a,b">', onlyChoose)

        await t.tag('a').locator(sel.tagX).click()

        await t.expectTags('b')
    })

    test('a double-click does not edit a tag', async ({ mount }) => {
        const t = await mount('<input value="a,b">', onlyChoose)

        await t.tag('a').dblclick()

        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        await expectNothingEditable(t)
    })

    const TALL_PAGE = '<input><div style="height:5000px"></div>'
    const scrolled = page => page.evaluate(() => scrollY)

    for (const mode of [undefined, 'select'])
        test(`#1636 ${mode ? `in ${mode} mode, ` : ''}after Escape closed the list, ArrowDown opens it again, without scrolling the page`, async ({ mount, page }) => {
            const t = await mount(TALL_PAGE, (el, mode) => new Tagify(el, { mode, userInput: false, whitelist: ['a', 'b', 'c'] }), mode)

            await t.input.focus()
            await t.listReady()
            await page.keyboard.press('Escape')
            await expect(t.dropdown).toHaveCount(0)
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)

            await page.keyboard.press('ArrowDown')
            await t.listReady(2)
            await expect(t.suggestions).toHaveText(['a', 'b', 'c'])

            // the first item is highlighted
            await page.keyboard.press('ArrowDown')
            await page.keyboard.press('Enter')
            await t.expectTags('b')
            expect(await scrolled(page)).toBe(0)
        })

    test('Tab leaves the input when the text of a tag can be focused (a custom template)', async ({ mount, page }) => {
        const t = await mount('<input value="a"><button>next</button>', el => new Tagify(el, { userInput: false }))
        await t.run(tagify => { tagify.getTagTextNode(tagify.getTagElms()[0]).tabIndex = 0 })

        await t.input.focus()
        await page.keyboard.press('Tab')

        await expect(page.locator('button')).toBeFocused()
    })

    test('in select mode, ArrowDown on the frame opens the list again, without scrolling the page', async ({ mount, page }) => {
        const t = await mount(TALL_PAGE, el => new Tagify(el, { mode: 'select', userInput: false, whitelist: ['a', 'b', 'c'] }))

        await t.scope.focus()
        await t.listReady()
        await page.keyboard.press('Escape')
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
        await expect(t.scope).toBeFocused()
        await page.keyboard.press('ArrowDown')

        await t.listReady(2)
        expect(await t.settled(() => scrollY)).toBe(0)
    })

    test('#1756 in select mode, ArrowDown after a choice opens the list again, without scrolling the page', async ({ mount, page }) => {
        const t = await mount(TALL_PAGE, el => new Tagify(el, { mode: 'select', userInput: false, whitelist: ['a', 'b', 'c'] }))

        await t.input.focus()
        await t.listReady()
        await page.keyboard.press('Enter')
        await expect(t.tag('a')).toBeFocused()
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
        await page.keyboard.press('ArrowDown')

        await t.listReady(2)
        expect(await t.settled(() => scrollY)).toBe(0)
    })

    // each row: why the field shows no list, the whitelist, and if the field is read-only
    for (const [why, whitelist, isReadonly] of [['an empty whitelist', [], false], ['a read-only field', ['a'], true]])
        test(`#1636 with ${why}, ArrowDown opens no list and scrolls the page`, async ({ mount, page }) => {
            const t = await mount(TALL_PAGE, (el, [whitelist, isReadonly]) => {
                const tagify = new Tagify(el, { userInput: false, whitelist })

                tagify.setReadonly(isReadonly)
                return tagify
            }, [whitelist, isReadonly])

            await t.input.focus()
            await page.keyboard.press('ArrowDown')

            await expect.poll(() => scrolled(page)).toBeGreaterThan(0)
            await expect(t.dropdown).toHaveCount(0)
        })
})

test.describe('mix mode', () => {
    test('#536 a read-only field shows its text and tags, and typing changes nothing', async ({ mount, page }) => {
        const t = await mount('<textarea readonly>some text [[a]] more</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a'] }))
        const textarea = await t.original.inputValue()

        await expect(t.input).toBeVisible()
        expect(await t.input.evaluate(input => getComputedStyle(input).visibility)).toBe('visible')
        await expect(t.input).toContainText('some text')
        await expect(t.input).toContainText('more')
        await expect(t.tag('a')).toBeVisible()
        await expect(t.scope).toHaveAttribute('readonly')
        await expectNothingEditable(t)

        const text = await t.input.textContent()

        await t.input.click()
        await page.keyboard.type('Q')

        await expect(t.input).toHaveText(text)
        await expect(t.original).toHaveValue(textarea)
    })

    test('#683 of two fields, only the read-only one is locked', async ({ mount }) => {
        const t = await mount(
            '<textarea>Please refer to [[001]]</textarea><textarea readonly>See [[001]] and [[002]]</textarea>',
            () => [...document.querySelectorAll('textarea')].map(el =>
                new Tagify(el, { mode: 'mix', pattern: /#/, enforceWhitelist: true, duplicates: true, whitelist: ['001', '002'] })),
        )
        const second = t.other(1)

        await expect(t.scope).not.toHaveAttribute('readonly')
        await expect(second.scope).toHaveAttribute('readonly')
        expect(await second.input.evaluate(input => input.isContentEditable)).toBe(false)
        await expect(second.tags.locator(sel.tagX)).toHaveCount(2)
        for (const x of await second.tags.locator(sel.tagX).all()) await expect(x).toHaveCSS('display', 'none')
        expect(await t.input.evaluate(input => input.isContentEditable)).toBe(true)

        await t.tag('001').locator(sel.tagX).click()

        await expect(t.tags).toHaveCount(0)
        await expect(t.original).not.toHaveValue(/\[\[/)
    })

    test('#711 after setReadonly(false) a tag can be removed with its X', async ({ mount }) => {
        const t = await mount('<textarea readonly>hello [[a]]</textarea>', el => new Tagify(el, { mode: 'mix', dropdown: { enabled: 1 } }))

        await t.run(tagify => { tagify.setReadonly(false) })
        await expect(t.scope).not.toHaveAttribute('readonly')
        await expect(t.input).toHaveAttribute('contenteditable', 'true')

        await t.tag('a').locator(sel.tagX).click()

        await expect(t.tags).toHaveCount(0)
        expect(await t.events('remove')).toHaveLength(1)
        await expect(t.original).not.toHaveValue(/\[\[/)
    })

    test('after setReadonly(true), typing opens no suggestions and changes nothing', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[a]] world</textarea>', el => {
            const tagify = new Tagify(el, { mode: 'mix', whitelist: ['a', 'b'], dropdown: { enabled: 1 } })

            tagify.setReadonly(true)

            return tagify
        })
        const textarea = await t.original.inputValue()

        await t.input.click()
        await page.keyboard.type('x @')

        await expect(t.scope).toHaveAttribute('readonly')
        await expectNothingEditable(t)
        await expect(t.tag('a').locator(sel.tagX)).toHaveCSS('display', 'none')
        expect(await t.events('dropdown:show')).toEqual([])
        await expect(t.suggestions).toHaveCount(0)
        await expect(t.original).toHaveValue(textarea)
    })
})
