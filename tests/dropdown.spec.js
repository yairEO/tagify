import { test, expect, sel } from './support/fixtures'

const active = new RegExp(sel.dropdownItemActive.slice(1))

// a field whose suggestions open on focus
const withWhitelist = (el, whitelist) => new Tagify(el, { whitelist, dropdown: { enabled: 0 } })

// a field whose suggestions open after two typed characters (the default)
const fruit = (el, settings) => new Tagify(el, { whitelist: ['apple', 'banana'], ...settings })

// where the scope, Tagify's input and the list of the first instance are now, as `getBoundingClientRect()` gives them
const boxes = page => page.evaluate(() => {
    const { scope, input, dropdown } = window.tagify.DOM
    const box = element => element.getBoundingClientRect().toJSON()

    return { scope: box(scope), input: box(input), dropdown: box(dropdown) }
})

test.describe('values that need care', () => {
    // each row: the whitelist
    const zeros = [
        [[{ value: 0 }, { value: 1 }]],
        [['0', '1']],
        [[0, 1]],
    ]

    for (const [whitelist] of zeros)
        test(`#1363 the suggestion 0 of the whitelist ${JSON.stringify(whitelist)} can be selected`, async ({ mount }) => {
            const t = await mount('<input>', withWhitelist, whitelist)

            await t.input.click()
            await t.suggestions.first().click()

            await expect(t.tags).toHaveText(['0'])
        })

    test('#701 a suggestion with "&" chosen with the keyboard is added unescaped', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['a&b', 'c'])

        await t.input.click()
        await expect(t.suggestions.first()).toHaveClass(active)     // `dropdown.highlightFirst` is on by default
        await t.press('Enter')

        await t.expectTags('a&b')
    })

    test('#209 a suggestion with an apostrophe can be selected', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ["it's", 'c'])

        await t.input.click()
        await t.suggestions.first().click()

        await t.expectTags("it's")
    })
})

test.describe('the Tab key', () => {
    for (const [how, settings] of [['by default', {}], ['with `autoComplete.tabKey: true`', { autoComplete: { tabKey: true } }]])
        test(`#543 ${how}, on a highlighted suggestion, the first Tab completes the text and the second adds the tag`, async ({ mount }) => {
            const t = await mount('<input>', fruit, settings)

            await t.type('ap')
            await expect(t.suggestion('apple')).toHaveClass(active)

            await t.press('Tab')
            await expect(t.input).toHaveText('apple')
            await t.expectTags()

            await t.press('Tab')
            await t.expectTags('apple')
        })

    test('with `autoComplete.tabKey: false`, one Tab adds the highlighted suggestion', async ({ mount }) => {
        const t = await mount('<input>', fruit, { autoComplete: { tabKey: false } })

        await t.type('ap')
        await expect(t.suggestion('apple')).toHaveClass(active)
        await t.press('Tab')

        await t.expectTags('apple')
    })

    for (const [how, settings] of [['by default', {}], ['with `autoComplete.tabKey: false`', { autoComplete: { tabKey: false } }]])
        test(`${how}, Shift+Tab on a highlighted suggestion leaves the field backwards, and completes and chooses nothing`, async ({ mount, page }) => {
            const t = await mount('<button>before</button><input>', fruit, settings)

            await t.type('ap')
            await expect(t.suggestion('apple')).toHaveClass(active)
            await t.listReady()
            await t.press('Shift+Tab')

            await expect(page.getByRole('button', { name: 'before' })).toBeFocused()
            expect(await t.events('dropdown:select')).toEqual([])
            await t.expectTags('ap')
        })

    test('with `a11y.focusableTags`, Shift+Tab on a highlighted suggestion moves the focus back to the × button of the tag before the input', async ({ mount }) => {
        const t = await mount('<input value="a,b">', fruit, { a11y: { focusableTags: true } })

        await t.type('ap')
        await expect(t.suggestion('apple')).toHaveClass(active)
        await t.listReady()
        await t.press('Shift+Tab')

        await expect(t.tag('b').locator(sel.tagX)).toBeFocused()
        expect(await t.events('dropdown:select')).toEqual([])
        await t.expectTags('a', 'b', 'ap')
    })

    test('#1480 #293 with nothing typed, leaves a field whose list is open', async ({ mount, page }) => {
        const t = await mount('<input><button>next</button>', fruit, { dropdown: { enabled: 0 } })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.press('Tab')

        await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
        await expect(t.input).toHaveText('')
        await t.expectTags()
    })
})

test.describe('the right arrow key', () => {
    test('completes the suggested text', async ({ mount }) => {
        const t = await mount('<input>', fruit)

        await t.type('ap')
        await expect(t.input).toHaveAttribute('data-suggest', 'ple')
        await t.listReady()
        await t.press('ArrowRight')

        await expect(t.input).toHaveText('apple')
        await t.expectTags()
    })

    test('with the caret inside the typed text, moves the caret and completes nothing', async ({ mount }) => {
        const t = await mount('<input>', fruit)

        await t.type('ap')
        await t.listReady()
        await t.press('ArrowLeft')
        await t.press('ArrowLeft')
        await t.press('ArrowRight')
        await t.type('x')

        await expect(t.input).toHaveText('axp')
        await t.expectTags()
    })

    test('with a `beforeKeyDown` hook that resolves later, the caret inside the typed text still completes nothing', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: ['apple', 'banana'],
            hooks: { beforeKeyDown: () => new Promise(resolve => setTimeout(resolve, 50)) },
        }))

        await t.type('ap')
        await t.listReady()
        await t.press('ArrowLeft')
        await t.press('ArrowRight')

        // read once the hook has resolved, after the key moved the caret to the end
        expect(await t.settled(tagify => tagify.DOM.input.textContent)).toBe('ap')
        await t.expectTags()
    })

    test('with `autoComplete.rightKey: true`, adds the suggested tag', async ({ mount }) => {
        const t = await mount('<input>', fruit, { autoComplete: { rightKey: true } })

        await t.type('ap')
        await expect(t.input).toHaveAttribute('data-suggest', 'ple')
        await t.press('ArrowRight')

        await t.expectTags('apple')
    })
})

test('the default footer says how many items `maxItems` hides', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a', 'b', 'c', 'd', 'e'], dropdown: { enabled: 0, maxItems: 2 } }))

    await t.input.click()

    const footer = t.dropdown.locator(sel.dropdownFooter)

    await expect(t.suggestions).toHaveCount(2)
    await expect(footer).toHaveCount(1)
    await expect(footer).toHaveText('3 more items. Refine your search.')
})

test.describe('opening and closing', () => {
    test('#508 clicking a suggestion adds it, fires "dropdown:select" then "add", and removes the list', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['aaa', 'bbb'])

        await t.input.click()
        await t.suggestion('aaa').click()

        await t.expectTags('aaa')
        expect((await t.events('dropdown:select', 'add')).map(event => event.type)).toEqual(['dropdown:select', 'add'])
        await expect(t.dropdown).toHaveCount(0)
    })

    test('#32 clicking a suggestion of the typed text adds one tag and empties the input', async ({ mount }) => {
        const t = await mount('<input>', fruit)

        await t.type('ap')
        await t.suggestion('apple').click()

        await t.expectTags('apple')
        await expect(t.input).toHaveText('')
        await expect(t.dropdown).toHaveCount(0)
        expect(await t.events('add')).toHaveLength(1)
    })

    test('#102 #1369 with `enabled: 0`, a click shows the list in the body and marks the field as expanded', async ({ mount, page }) => {
        const messages = []

        page.on('console', message => messages.push(message.text()))

        const t = await mount('<input>', withWhitelist, ['a', 'b', 'c'])

        await t.input.click()

        await expect(t.suggestions).toHaveText(['a', 'b', 'c'])
        expect(await t.dropdown.evaluate(dropdown => dropdown.parentElement == document.body)).toBe(true)
        await expect(t.scope).toHaveAttribute('aria-expanded', 'true')
        expect(await t.events('dropdown:show')).toHaveLength(1)
        expect(await t.events('dropdown:hide')).toHaveLength(0)
        expect(messages.filter(text => text.includes("tag element doesn't exist"))).toEqual([])

        await t.press('Escape')
        await expect(t.scope).toHaveAttribute('aria-expanded', 'false')
    })

    test('with `enabled: 0`, reaching the field with Tab shows the list', async ({ mount, page }) => {
        const t = await mount('<button id="before">before</button><input>', withWhitelist, ['a', 'b', 'c'])

        await page.locator('#before').focus()
        await page.keyboard.press('Tab')

        await expect(t.input).toBeFocused()
        await expect(t.suggestions).toHaveText(['a', 'b', 'c'])
    })

    test('with the default `enabled`, a click shows no list and ArrowDown shows it', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a', 'b', 'c'] })

        await t.input.click()
        await t.events()                    // lets whatever the click started run, so that an absent list is not merely late

        await expect(t.dropdown).toHaveCount(0)

        await t.press('ArrowDown')
        await expect(t.suggestions).toHaveText(['a', 'b', 'c'])
    })

    test('with the default `enabled`, the list shows after two typed characters', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['apple', 'apricot'] })

        await t.type('a')
        expect(await t.events('dropdown:show')).toHaveLength(0)
        await expect(t.dropdown).toHaveCount(0)

        await t.type('p')
        await expect(t.suggestions).toHaveCount(2)
        expect(await t.events('dropdown:show')).toHaveLength(1)
    })

    test('#1307 with `enabled: 1`, the list follows every typed character', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['abc', 'abd', 'xyz'], dropdown: { enabled: 1 } })

        await t.type('a')
        await expect(t.suggestions).toHaveText(['abc', 'abd'])

        await t.type('b')
        await expect(t.suggestions).toHaveText(['abc', 'abd'])

        await t.type('c')
        await expect(t.suggestions).toHaveText(['abc'])
    })

    test('#16 with `enabled: 3`, the list shows after the third character, with at most `maxItems` items', async ({ mount }) => {
        const whitelist = ['aaa', 'aaab', 'aaabb', 'aaabc', 'aaabd', 'aaabe', 'aaac', 'aaacc']
        const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled: 3, maxItems: 5 } })

        await t.type('aa')
        await t.events()
        await expect(t.dropdown).toHaveCount(0)

        await t.type('a')
        await expect(t.suggestions).toHaveCount(5)
    })

    test('#978 with `enabled: false`, no list ever shows', async ({ mount }) => {
        const whitelist = ['c++', 'css', 'html', 'java', 'javascript']
        const t = await mount('<input value="css, html">', fruit, { whitelist, dropdown: { enabled: false } })

        await t.input.click()
        await t.type('jav')
        await t.press('ArrowDown')

        expect(await t.events('dropdown:show')).toEqual([])
        await expect(t.dropdown).toHaveCount(0)
        await expect(t.input).not.toHaveAttribute('data-suggest')
    })

    test('Escape removes the list and keeps the typed text and the focus', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['apple', 'apricot'] })

        await t.type('ap')
        await expect(t.suggestions).toHaveCount(2)
        // "dropdown:show" is fired from a timer, after the list is rendered: Escape must come after it
        await expect.poll(() => t.run(tagify => tagify.testEvents.some(event => event.type == 'dropdown:show'))).toBe(true)
        await t.press('Escape')

        await expect(t.dropdown).toHaveCount(0)
        await expect(t.input).toHaveText('ap')
        await expect(t.input).toBeFocused()
        await t.expectTags()
        expect((await t.events('dropdown:show', 'dropdown:hide')).map(event => event.type)).toEqual(['dropdown:show', 'dropdown:hide'])
    })

    test('#168 a click outside the field removes the list', async ({ mount, page }) => {
        const t = await mount('<input><div id="away" style="margin-top: 300px">away</div>', withWhitelist, ['a', 'b'])

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await page.locator('#away').click()

        await expect(t.dropdown).toHaveCount(0)
        expect((await t.events('dropdown:show', 'dropdown:hide')).map(event => event.type)).toEqual(['dropdown:show', 'dropdown:hide'])
    })

    test('#173 #171 the list is removed once the typed text matches no item', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['Homer'], dropdown: { enabled: 1 } })

        await t.type('Homer')
        await expect(t.suggestions).toHaveText(['Homer'])
        await t.settled(() => {})           // the renders that the typing scheduled have run
        await t.type('2')

        await expect(t.input).toHaveText('Homer2')
        await expect(t.dropdown).toHaveCount(0)
        expect(await t.events('dropdown:hide')).toHaveLength(1)
    })
})

test.describe('the highlighted suggestion', () => {
    test('#1094 on open, the first suggestion is the one active item, and Enter adds it', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b'])

        await t.input.click()

        await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(1)
        await expect(t.suggestions.first()).toHaveClass(active)

        await t.press('Enter')
        await t.expectTags('a')
    })

    test('#306 Enter adds the highlighted suggestion, not the typed text', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['hello world', 'help'] })

        await t.type('he')
        await expect(t.suggestions.first()).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('hello world')
    })

    // each row: the mode, and whether the first suggestion is highlighted
    for (const [mode, highlightFirst] of [[null, false], ['select', false], [null, true]])
        test(`#1801 with \`addTagOn: []\`${mode ? ' in select mode' : ''}, Enter in the open list ${highlightFirst ? 'chooses the highlighted suggestion' : 'does not add the typed text'}`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { mode, addTagOn: [], whitelist: ['Java', 'JavaScript'], dropdown: { enabled: 1, highlightFirst } })

            await t.type('J')
            await t.listReady()
            await t.press('Enter')
            await expect(t.dropdown).toHaveCount(0)

            if (highlightFirst)
                return t.expectTags('Java')

            // a second Enter at once, while the closed list still counts as open, and a third one after that
            await t.press('Enter')
            await t.expectTags()
            await expect.poll(() => t.run(tagify => !!tagify.state.dropdown.visible)).toBe(false)
            await t.press('Enter')
            await t.expectTags()
            expect(await t.events('add')).toEqual([])
            await expect(t.input).toHaveText('J')
        })

    test("#1801 with `addTagOn: ['blur']`, text that Enter left in the input is added when the focus leaves at once", async ({ mount }) => {
        const t = await mount('<input><button>outside</button>', el => {
            const tagify = new Tagify(el, { addTagOn: ['blur'], whitelist: ['Java', 'JavaScript'], dropdown: { enabled: 1, highlightFirst: false } })
            return tagify.on('dropdown:hide', () => document.querySelector('button').focus())
        })

        await t.type('J')
        await t.listReady()
        await t.press('Enter')

        await t.expectTags('J')
        expect(await t.events('blur')).toHaveLength(1)
    })

    test('#28 #11 #8 Enter on a suggestion chosen with ArrowDown adds the whole suggestion', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['A# .NET', 'A# (Axiom)'], dropdown: { enabled: 1, highlightFirst: false } })

        await t.type('A#')
        await expect(t.suggestions).toHaveCount(2)
        await t.press('ArrowDown')
        await expect(t.suggestion('A# .NET')).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('A# .NET')
        await expect(t.input).toHaveText('')
        expect(await t.events('add')).toHaveLength(1)
        expect(await t.events('invalid')).toEqual([])
    })

    // each row: where the whitelist comes from, and how the field is created with it
    const whitelists = [
        ['loaded on "input"', el => {
            const tagify = new Tagify(el, { whitelist: [], dropdown: { enabled: 2, highlightFirst: true } })

            tagify.on('input', e => { tagify.whitelist = ['aaabc', 'aaacb', 'aaabb']; tagify.dropdown.show(e.detail.value) })

            return tagify
        }],
        ['given statically', el => new Tagify(el, { whitelist: ['aaabc', 'aaacb', 'aaabb'], dropdown: { enabled: 2, highlightFirst: true } })],
    ]

    for (const [how, init] of whitelists)
        test(`#542 #338 with a whitelist ${how}, Enter adds the suggestion chosen with ArrowDown, once`, async ({ mount }) => {
            const t = await mount('<input>', init)

            await t.type('aa')
            await expect(t.suggestion('aaabc')).toHaveClass(active)
            await t.press('ArrowDown')
            await t.press('ArrowDown')
            await expect(t.suggestion('aaabb')).toHaveClass(active)
            await t.press('Enter')

            await t.expectTags('aaabb')
            await expect(t.input).toHaveText('')
            expect(await t.events('add')).toHaveLength(1)
            expect(await t.events('invalid')).toEqual([])
        })

    test('#262 #233 in a <textarea>, Enter with no active suggestion adds the typed text and leaves no line break', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', fruit, { whitelist: ['bravo', 'brake'], enforceWhitelist: false, dropdown: { highlightFirst: false } })

        await t.type('bra')
        await expect(t.suggestions).toHaveCount(2)
        await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(0)
        await t.listReady()                     // Enter is handled by the list: it must be listening
        await t.press('Enter')

        await t.expectTags('bra')
        expect(await t.events('add')).toHaveLength(1)
        expect(await t.events('invalid')).toEqual([])
        await expect(t.input).toHaveText('')
        await expect(t.input.locator('br')).toHaveCount(0)
        await expect(t.dropdown).toHaveCount(0)
    })

    // each row: the key, and the item it makes active when none is
    for (const [key, item] of [['ArrowDown', 'a'], ['ArrowUp', 'c']])
        test(`with \`highlightFirst: false\`, no item is active on open, and ${key} makes "${item}" active`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0, highlightFirst: false } })

            await t.input.click()
            await expect(t.suggestions).toHaveCount(3)
            await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(0)

            await t.press(key)
            await expect(t.suggestion(item)).toHaveClass(active)
            await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(1)
        })

    test('the arrow keys move the active item and wrap around the ends', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b', 'c'])

        await t.input.click()
        await expect(t.suggestion('a')).toHaveClass(active)

        for (const [key, item] of [['ArrowDown', 'b'], ['ArrowDown', 'c'], ['ArrowDown', 'a'], ['ArrowUp', 'c'], ['ArrowUp', 'b']]) {
            await t.press(key)
            await expect(t.suggestion(item)).toHaveClass(active)
            await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(1)
        }

        await t.press('Enter')
        await t.expectTags('b')
    })

    test('a suggestion chosen with Enter brings all the data of its whitelist item', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: [{ value: 'apple', id: 7, color: 'red' }, { value: 'banana', id: 8 }] })

        await t.type('ap')
        await expect(t.suggestion('apple')).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('apple')
        await expect(t.original).toHaveValue('[{"value":"apple","id":7,"color":"red"}]')
        expect((await t.events('add')).map(event => event.data)).toEqual([{ value: 'apple', id: 7, color: 'red' }])
        await expect(t.tag('apple')).toHaveAttribute('color', 'red')
    })

    test('#183 Enter on text typed in another case adds the whitelist item, spelled as in the whitelist', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['bash', 'css'] })

        await t.type('BASH')
        await expect(t.suggestion('bash')).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('bash')
        expect(await t.events('add')).toHaveLength(1)
    })

    test('#358 with `autoComplete.rightKey: true`, ArrowRight adds the active suggestion of a custom template, with its data', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: [{ value: 'aaa', desc: 'first' }, { value: 'aab', desc: 'second' }],
            autoComplete: { rightKey: true },
            templates: {
                dropdownItem(item) {
                    return `<div ${this.getAttributes(item)} class='tagify__dropdown__item' tabindex="0" role="option"><b>${item.value}</b> <i>${item.desc}</i></div>`
                },
            },
        }))

        await t.type('aa')
        await expect(t.suggestions.first()).toHaveClass(active)
        await t.press('ArrowDown')
        await expect(t.suggestions.nth(1)).toHaveClass(active)
        await t.press('ArrowRight')

        await t.expectTags('aab')
        expect(await t.run(tagify => tagify.value[0].desc)).toBe('second')
        await expect(t.input).toHaveText('')
    })

    test('#253 after Enter added a suggestion, ArrowDown shows the list again', async ({ mount, page }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b', 'c'])

        await t.input.click()
        await expect(t.suggestion('a')).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('a')
        await expect.poll(() => page.evaluate(() => window.tagify.state.dropdown.visible)).toBe(false)
        await expect(t.input).toBeFocused()

        await t.press('ArrowDown')
        await expect(t.suggestions).toHaveText(['b', 'c'])
    })

    test('#175 the suggested completion follows the active item', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['albania', 'algeria'] })

        await t.type('al')
        await expect(t.suggestion('albania')).toHaveClass(active)
        await expect(t.input).toHaveAttribute('data-suggest', 'bania')

        await t.press('ArrowDown')
        await expect(t.input).toHaveAttribute('data-suggest', 'geria')
    })

    test('#1099 hovering a suggestion makes it the active item and the suggested completion', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['this-is-first', 'this-is-second'], dropdown: { enabled: 1 } })

        await t.type('this')
        await expect(t.suggestions).toHaveCount(2)

        for (const item of ['this-is-second', 'this-is-first']) {
            await t.suggestion(item).hover()
            await expect(t.suggestion(item)).toHaveClass(active)
            await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(1)
            await expect(t.input).toHaveAttribute('data-suggest', item.slice('this'.length))
        }
    })

    test('moving the mouse off the list leaves no item active and no suggested completion', async ({ mount, page }) => {
        const t = await mount('<input>', fruit, { whitelist: ['apple', 'apricot'] })

        await t.type('ap')
        await expect(t.suggestions).toHaveCount(2)

        await t.suggestion('apricot').hover()
        await expect(t.suggestion('apricot')).toHaveClass(active)
        await expect(t.input).toHaveAttribute('data-suggest', 'ricot')

        await page.mouse.move(600, 600)
        await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(0)
        await expect(t.input).not.toHaveAttribute('data-suggest')
    })
})

test.describe('the suggested completion', () => {
    test('#106 with `enabled: 1`, one typed character shows its single match and suggests the rest of it', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['apple', 'cherry'], dropdown: { enabled: 1 } })

        await t.type('a')

        await expect(t.suggestions).toHaveText(['apple'])
        await expect(t.input).toHaveAttribute('data-suggest', 'pple')
    })

    // each row: the `autoComplete` setting (none: the default), and the completion the input suggests (none: no attribute)
    const autoCompletes = [
        ['`autoComplete: { enabled: false }`', { autoComplete: { enabled: false } }],
        ['`autoComplete: false`', { autoComplete: false }],
        ['the default `autoComplete`', {}, 'c'],
    ]

    for (const [how, settings, suggested] of autoCompletes)
        test(`with ${how}, the list shows and the input suggests ${suggested ? `"${suggested}"` : 'nothing'}`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { whitelist: ['abc'], ...settings })

            await t.type('ab')
            await expect(t.suggestions).toHaveText(['abc'])

            if (suggested) await expect(t.input).toHaveAttribute('data-suggest', suggested)
            else await expect(t.input).not.toHaveAttribute('data-suggest')
        })

    // each row: the `autoComplete` of the first field, that of the second (none: the default), and what each one suggests
    const twoFields = [
        [false, undefined, undefined, 'c'],
        [false, true, undefined, 'c'],
        [true, false, 'c', undefined],
    ]

    for (const [first, second, ...suggested] of twoFields)
        test(`#1566 with \`autoComplete: ${first}\` in one field and ${second ?? 'the default'} in the next, each field keeps its own`, async ({ mount }) => {
            const t = await mount('<input><input>', (el, values) => [...document.querySelectorAll('input')].map((el, i) =>
                new Tagify(el, { whitelist: ['abc'], dropdown: { enabled: 1 }, ...(values[i] == null ? {} : { autoComplete: values[i] }) })), [first, second])

            for (const [index, text] of suggested.entries()) {
                const field = t.other(index)

                await field.type('ab')
                await expect(t.suggestions).toHaveText(['abc'])

                if (text) await expect(field.input).toHaveAttribute('data-suggest', text)
                else await expect(field.input).not.toHaveAttribute('data-suggest')

                await field.press('Escape')
                await expect(t.dropdown).toHaveCount(0)
            }
        })

    for (const enabled of [true, false])
        test(`#1566 \`autoComplete: ${enabled}\` sets \`enabled\` and leaves the other \`autoComplete\` settings at their defaults`, async ({ mount }) => {
            const t = await mount('<input>', (el, autoComplete) => new Tagify(el, { autoComplete }), enabled)

            expect(await t.run(tagify => tagify.settings.autoComplete)).toEqual({ enabled, rightKey: false, tabKey: true })
        })

    test('#1566 a mix-mode field with `autoComplete: true` and a `tagTextProp` leaves the defaults of the next field alone', async ({ mount }) => {
        const t = await mount('<textarea></textarea><input>', el => [
            new Tagify(el, { mode: 'mix', autoComplete: true, tagTextProp: 'name' }),
            new Tagify(document.querySelector('input')),
        ])
        const settings = ({ settings }) => ({ rightKey: settings.autoComplete.rightKey, searchKeys: settings.dropdown.searchKeys })

        expect(await t.run(settings)).toEqual({ rightKey: true, searchKeys: ['value', 'searchBy', 'name'] })
        expect(await t.other(1).run(settings)).toEqual({ rightKey: false, searchKeys: ['value', 'searchBy'] })
    })
})

test.describe('`hooks.suggestionClick`', () => {
    // a field whose hook records how it was called and then resolves or rejects, as `arg.outcome` says,
    // after `arg.delay` ms if given. `window.addedAfterResolve` says whether "add" came after the promise resolved
    const withHook = (el, { outcome, delay, dropdown }) => {
        window.hookCalls = []
        window.resolved = false

        const tagify = new Tagify(el, {
            whitelist: ['apple', 'apricot'],
            dropdown,
            hooks: {
                suggestionClick: (e, { tagify: instance, tagData, suggestionElm }) => {
                    window.hookCalls.push({
                        event: e.type,
                        tagify: instance === tagify,
                        tagData: JSON.parse(JSON.stringify(tagData)),
                        suggestionElm: suggestionElm.matches('.tagify__dropdown__item') && suggestionElm.textContent.trim(),
                    })

                    return new Promise((resolve, reject) => setTimeout(() => {
                        window.resolved = true
                        outcome == 'resolve' ? resolve() : reject()
                    }, delay || 0))
                },
            },
        })

        tagify.on('add', () => { window.addedAfterResolve = window.resolved })

        return tagify
    }

    for (const outcome of ['resolve', 'reject'])
        test(`#776 with the keyboard, is called with the "keydown" event, and a promise that ${outcome}s ${outcome == 'resolve' ? 'adds' : 'does not add'} the tag`, async ({ mount, page }) => {
            const t = await mount('<input>', withHook, { outcome, dropdown: { enabled: 1, highlightFirst: false } })

            await t.type('ap')
            await expect(t.suggestions).toHaveCount(2)
            await t.press('ArrowDown')
            await expect(t.suggestion('apple')).toHaveClass(active)
            await t.press('Enter')

            await expect.poll(() => page.evaluate(() => window.hookCalls))
                .toEqual([{ event: 'keydown', tagify: true, tagData: { value: 'apple' }, suggestionElm: 'apple' }])

            if (outcome == 'resolve') await t.expectTags('apple')
            else {
                await t.events()
                await t.expectTags()
                await expect(t.input).toHaveText('ap')
            }
        })

    for (const outcome of ['resolve', 'reject'])
        test(`with the mouse, is called with the "mousedown" event, and a promise that ${outcome}s ${outcome == 'resolve' ? 'adds the tag only then' : 'adds nothing and keeps the list'}`, async ({ mount, page }) => {
            const t = await mount('<input>', withHook, { outcome, delay: outcome == 'resolve' ? 200 : 0, dropdown: { enabled: 0 } })

            await t.input.click()
            await t.suggestion('apricot').click()

            await expect.poll(() => page.evaluate(() => window.hookCalls))
                .toEqual([{ event: 'mousedown', tagify: true, tagData: { value: 'apricot' }, suggestionElm: 'apricot' }])

            if (outcome == 'resolve') {
                await t.expectTags('apricot')
                expect(await page.evaluate(() => window.addedAfterResolve)).toBe(true)
            }
            else {
                await expect.poll(() => page.evaluate(() => window.resolved)).toBe(true)
                expect(await t.events('dropdown:select', 'add')).toEqual([])
                await t.expectTags()
                await expect(t.suggestions).toHaveCount(2)
            }
        })

    test('#530 a rejecting hook lets a button inside a suggestion act without selecting it', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: ['aaa', 'bbb'],
            dropdown: { enabled: 0 },
            templates: {
                dropdownItem(item) {
                    return `<div ${this.getAttributes(item)} class='tagify__dropdown__item' tabindex="0" role="option"><span class="txt">${item.value}</span><button class="act">x</button></div>`
                },
            },
            hooks: { suggestionClick: e => e.target.closest('.act') ? Promise.reject() : Promise.resolve() },
        }))

        await t.input.click()
        await t.suggestions.nth(0).locator('.act').click()

        await t.events()
        await t.expectTags()
        await expect(t.suggestions).toHaveCount(2)

        await t.suggestions.nth(1).locator('.txt').click()
        await t.expectTags('bbb')
    })
})

test.describe('the events of the list', () => {
    // each row: how the suggestion is chosen, and the type of the event that "dropdown:select" carries
    const ways = [
        ['Enter', 'keydown', t => t.press('Enter')],
        ['a click', 'mousedown', t => t.suggestion('ab').click()],
    ]

    for (const [way, type, choose] of ways)
        test(`"dropdown:select" for ${way} carries the item's data, its element and the "${type}" event`, async ({ mount, page }) => {
            const t = await mount('<input>', el => {
                window.selects = []

                return new Tagify(el, { whitelist: [{ value: 'ab', id: 1 }], dropdown: { enabled: 1 } }).on('dropdown:select', ({ detail }) => window.selects.push({
                    data: JSON.parse(JSON.stringify(detail.data)),
                    elm: detail.elm.matches('.tagify__dropdown__item') && detail.elm.textContent.trim(),
                    event: detail.event.type,
                }))
            })

            await t.type('a')
            await expect(t.suggestion('ab')).toHaveClass(active)
            await choose(t)

            await t.expectTags('ab')
            expect(await page.evaluate(() => window.selects)).toEqual([{ data: { value: 'ab', id: 1 }, elm: 'ab', event: type }])
        })

    test('"dropdown:show" and "dropdown:hide" carry the instance, whose list is in the document at "show" and out of it at "hide"', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            window.seen = []

            return new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0 } }).on('dropdown:show dropdown:hide', e => {
                const dropdown = e.detail.tagify.DOM.dropdown

                // `e.detail` is a copy of the data, not the list element itself: the README is corrected (decision 36)
                window.seen.push({ type: e.type, dropdown, inDocument: document.contains(dropdown), isElement: e.detail instanceof Element })
            })
        })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.press('Escape')
        await expect(t.dropdown).toHaveCount(0)

        await expect.poll(() => page.evaluate(() => window.seen.map(({ type, dropdown, inDocument, isElement }) =>
            ({ type, inDocument, isElement, isTheList: dropdown == window.seen[0].dropdown && dropdown.classList.contains('tagify__dropdown') }))))
            .toEqual([
                { type: 'dropdown:show', inDocument: true, isElement: false, isTheList: true },
                { type: 'dropdown:hide', inDocument: false, isElement: false, isTheList: true },
            ])
    })

    test('removing a tag while the list is open lists it again, and fires "dropdown:updated"', async ({ mount }) => {
        const t = await mount('<input value="a">', withWhitelist, ['a', 'b'])

        await t.input.click()
        await expect(t.suggestions).toHaveText(['b'])
        await t.forgetEvents()

        await t.tag('a').locator(sel.tagX).click()

        await expect(t.suggestions).toHaveText(['a', 'b'])
        expect((await t.events('dropdown:updated')).length).toBeGreaterThan(0)
    })
})

test.describe('after a selection', () => {
    test('#299 with `closeOnSelect: false`, the list stays open after a click and after Enter', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0, closeOnSelect: false } })

        await t.input.click()
        await t.suggestion('a').click()

        await t.expectTags('a')
        await expect(t.suggestions).toHaveText(['b', 'c'])

        await expect(t.suggestion('b')).toHaveClass(active)
        await t.press('ArrowDown')
        await expect(t.suggestion('c')).toHaveClass(active)
        await t.press('Enter')

        await t.expectTags('a', 'c')
        await expect(t.suggestions).toHaveText(['b'])
    })

    // each row: how the suggestion is chosen
    const ways = [
        ['a click', t => t.suggestion('a').click()],
        ['Enter', t => t.press('Enter')],
    ]

    for (const [way, choose] of ways)
        test(`#299 by default, the list is removed after ${way}`, async ({ mount }) => {
            const t = await mount('<input>', withWhitelist, ['a', 'b', 'c'])

            await t.input.click()
            await expect(t.suggestion('a')).toHaveClass(active)
            await choose(t)

            await t.expectTags('a')
            await expect(t.dropdown).toHaveCount(0)
        })

    test('#600 with `clearOnSelect: false`, the typed text stays after a click on a suggestion, and a key typed next goes after it', async ({ mount, page }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a_1', 'b_1', 'b_2', 'b_3'], dropdown: { enabled: 1, clearOnSelect: false } })

        await t.type('b_')
        await t.suggestion('b_1').click()

        await t.expectTags('b_1')
        await expect(t.input).toHaveText('b_')

        // the focus comes back to the input from a timer, and typing waits for the guard of the choice to end
        await expect.poll(() => t.run(tagify => !tagify.state.actions.selectOption && document.activeElement == tagify.DOM.input)).toBe(true)
        await page.keyboard.type('2')
        await expect(t.input).toHaveText('b_2')
    })

    test('#1843 with `clearOnSelect: false`, a key typed after Enter on a suggestion goes to the end of the typed text, wherever the caret was', async ({ mount, page }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a_1', 'b_1', 'b_2', 'b_3'], dropdown: { enabled: 1, highlightFirst: true, clearOnSelect: false } })

        await t.type('b_')
        await t.listReady()
        await t.press('ArrowLeft')
        await t.press('Enter')
        await t.expectTags('b_1')

        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
        await page.keyboard.type('2')
        await expect(t.input).toHaveText('b_2')
    })

    test('by default, the typed text is cleared after a click on a suggestion', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a_1', 'b_1', 'b_2', 'b_3'], dropdown: { enabled: 1 } })

        await t.type('b_')
        await t.suggestion('b_1').click()

        await t.expectTags('b_1')
        await expect(t.input).toHaveText('')
    })
})

test.describe('a whitelist set later', () => {
    // a field whose whitelist is filled on every "input" event, as a server would answer
    const onInput = (el, whitelist) => {
        const tagify = new Tagify(el, { whitelist: [] })

        tagify.on('input', e => { tagify.whitelist = whitelist; tagify.dropdown.show(e.detail.value) })

        return tagify
    }

    test('#249 a suggestion of a whitelist set on "input" is added once, and later typing stays in the input', async ({ mount }) => {
        const t = await mount('<input>', onInput, ['alpha', 'alpine'])

        await t.type('al')
        await t.suggestion('alpha').click()
        await t.type('x')

        await t.expectTags('alpha')
        expect(await t.events('add')).toHaveLength(1)
        await expect(t.input).toHaveText('x')
    })

    test('#122 #116 an empty whitelist shows no list, and `dropdown.show()` after filling it does', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: [] })

        await t.type('ab')
        await t.events()
        await expect(t.dropdown).toHaveCount(0)

        await t.run(tagify => { tagify.whitelist = ['abc', 'abd']; tagify.dropdown.show('ab') })

        await expect(t.suggestions).toHaveText(['abc', 'abd'])
    })

    test('assigning the whitelist leaves the open list as it is, and the next `dropdown.show()` lists the new one', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b'])

        await t.input.click()
        await expect(t.suggestions).toHaveText(['a', 'b'])

        await t.run(tagify => { tagify.whitelist = ['x', 'y'] })
        await t.events()
        await expect(t.suggestions).toHaveText(['a', 'b'])

        await t.run(tagify => { tagify.dropdown.show() })
        await expect(t.suggestions).toHaveText(['x', 'y'])
    })

    test('`loading(true)` marks the field and keeps the list hidden, and `loading(false).dropdown.show()` lists the whitelist', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: [] })

        await t.type('ab')
        await t.run(tagify => { tagify.whitelist = null; tagify.loading(true) })
        await expect(t.scope).toHaveClass(/tagify--loading/)

        await t.run(tagify => { tagify.whitelist = ['abc', 'abd']; tagify.dropdown.show('ab') })
        await t.events()
        await expect(t.dropdown).toHaveCount(0)

        await t.run(tagify => { tagify.loading(false).dropdown.show('ab') })
        await expect(t.scope).not.toHaveClass(/tagify--loading/)
        await expect(t.suggestions).toHaveText(['abc', 'abd'])
    })

    test('the "Ajax whitelist" of the README shows the loaded suggestions, and a click adds one', async ({ mount, page }) => {
        // the clock of the page stands still while the request is pending, so that the loading state cannot end
        // before the test has seen it
        await page.clock.install()

        // the README's code, with a timer in place of `fetch`, and clearing the timer in place of aborting the request
        const t = await mount('<input>', el => {
            const tagify = new Tagify(el, { whitelist: [] })
            let request

            tagify.on('input', e => {
                const value = e.detail.value

                tagify.whitelist = null
                clearTimeout(request)
                tagify.loading(true)

                request = setTimeout(() => {
                    tagify.whitelist = [value + '1', value + '2']
                    tagify.loading(false).dropdown.show(value)
                }, 150)
            })

            return tagify
        })

        await page.clock.pauseAt(Date.now() + 60_000)
        await t.type('ab')
        await page.clock.runFor(50)

        await expect(t.scope).toHaveClass(/tagify--loading/)

        await page.clock.runFor(200)        // the request answers
        await expect(t.scope).not.toHaveClass(/tagify--loading/)

        await page.clock.resume()
        await expect(t.suggestions).toHaveText(['ab1', 'ab2'])

        await t.suggestion('ab2').click()
        await t.expectTags('ab2')
    })
})

test.describe('values that need care, more', () => {
    test('#1363 #1342 items whose values are 0 and 1, shown by `name`, are both added, as strings', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: [{ value: 0, name: 'Zero' }, { value: 1, name: 'One' }],
            tagTextProp: 'name',
            dropdown: { enabled: 0, mapValueTo: 'name', searchKeys: ['name'] },
        }))

        await t.input.click()
        await t.suggestion('Zero').click()
        await expect.poll(() => page.evaluate(() => window.tagify.state.dropdown.visible)).toBe(false)
        await t.press('ArrowDown')
        await t.suggestion('One').click()

        await expect(t.tags).toHaveText(['Zero', 'One'])
        expect(await t.events('add')).toHaveLength(2)
        await expect(t.original).toHaveValue('[{"value":"0","name":"Zero"},{"value":"1","name":"One"}]')
    })

    test('#547 #399 numeric values can be listed, filtered and selected', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, [{ value: 1, color: 'yellow' }, { value: 123123, name: 'foo bar' }])

        await t.input.click()
        await expect(t.suggestions).toHaveText(['1', '123123'])

        await t.type('12')
        await expect(t.suggestions).toHaveText(['123123'])

        await t.suggestion('123123').click()
        await expect(t.tags).toHaveText(['123123'])
    })

    test('#650 characters that are special in a regular expression are searched for as they are', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['c++', 'a*b', 'what?', 'back\\slash', '(x)'], dropdown: { enabled: 1 } })

        for (const [query, item] of [['+', 'c++'], ['*', 'a*b'], ['?', 'what?'], ['\\', 'back\\slash'], ['(', '(x)']]) {
            await t.type(query)
            await expect(t.suggestions).toHaveText([item])

            await t.press('Backspace')
            await expect(t.input).toHaveText('')
            await t.events()                // the renders that the typing scheduled have run
        }
    })

    test('#1224 a selected suggestion keeps a double space', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['John  Smith', 'Jane Doe'])

        await t.input.click()
        await t.suggestions.first().click()

        await expect(t.tags).toHaveCount(1)
        await expect.poll(() => t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['John  Smith'])
        await expect(t.original).toHaveValue('[{"value":"John  Smith"}]')
    })
})

test.describe('searching', () => {
    // empties Tagify's input with Backspace, and lets the renders that the typing scheduled run
    async function clear(t) {
        for (const _ of await t.input.textContent()) await t.press('Backspace')

        await expect(t.input).toHaveText('')
        await t.events()
    }

    // each row: the settings, then the suggestions of "app" and of "nge" (none: no list)
    const fuzzy = [
        ['by default', {}, ['apple', 'pineapple'], ['orange']],
        ['with `fuzzySearch: false`', { dropdown: { fuzzySearch: false } }, ['apple'], []],
    ]

    for (const [how, settings, app, nge] of fuzzy)
        test(`#555 #164 ${how}, "app" lists ${app.join(' and ')}, and "nge" lists ${nge.join(' and ') || 'nothing'}`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { whitelist: ['apple', 'pineapple', 'orange'], ...settings })

            await t.type('app')
            await expect(t.suggestions).toHaveText(app)

            await clear(t)
            await t.type('nge')

            if (nge.length) await expect(t.suggestions).toHaveText(nge)
            else {
                await t.events()
                await expect(t.dropdown).toHaveCount(0)
            }
        })

    // each row: the settings, then each query with the item it lists (none: no list)
    const accents = [
        ['by default', {}, [['Flä', 'Fläche'], ['Fla', 'Fläche'], ['Afr', 'África do Sul'], ['fe', 'Café']]],
        ['with `accentedSearch: false`', { accentedSearch: false }, [['Flä', 'Fläche'], ['Fla'], ['Afr'], ['fe']]],
    ]

    for (const [how, dropdown, queries] of accents)
        test(`#680 #491 ${how}, an accented item is found by ${how == 'by default' ? 'an accented and an unaccented query' : 'an accented query only'}`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { whitelist: ['Fläche', 'África do Sul', 'Café'], dropdown: { enabled: 1, ...dropdown } })

            for (const [index, [query, item]] of queries.entries()) {
                if (index) await clear(t)

                // the last character of an unaccented query ends the match: a pause between the characters keeps a
                // render of the previous character from putting a stale list back
                await t.type(query, { delay: 60 })

                if (item) await expect(t.suggestions).toHaveText([item])
                else {
                    await t.events()
                    await expect(t.dropdown).toHaveCount(0)
                }
            }
        })

    test('#567 with `caseSensitive`, the suggestion selected is the item of that case, with its data', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: [{ value: 'abc', id: 1 }, { value: 'ABC', id: 2 }], dropdown: { enabled: 0, caseSensitive: true, fuzzySearch: false } })

        await t.input.click()
        await t.suggestion('ABC').click()

        await t.expectTags('ABC')
        expect(await t.run(tagify => tagify.value[0].id)).toBe(2)
    })

    // each row: the settings, the whitelist, and what "AB" lists
    const cases = [
        ['with `caseSensitive: true` and `fuzzySearch: false`', { caseSensitive: true, fuzzySearch: false }, ['abc', 'ABC'], ['ABC']],
        ['by default', {}, ['abc', 'ABx'], ['abc', 'ABx']],
    ]

    for (const [how, dropdown, whitelist, listed] of cases)
        test(`${how}, "AB" lists ${listed.join(' and ')}`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled: 1, ...dropdown } })

            await t.type('AB')

            await expect(t.suggestions).toHaveText(listed)
        })

    for (const query of ['qui laz', 'laz qui'])
        test(`#640 "${query}" lists the item whose \`searchBy\` has every keyword, in any order`, async ({ mount }) => {
            const whitelist = [{ value: 'fox', searchBy: 'The quick brown fox jumps over the lazy dog' }, { value: 'cat', searchBy: 'sleeps' }]
            const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled: 1 } })

            await t.type(query)

            await expect(t.suggestions).toHaveText(['fox'])
        })

    test('#592 #367 `searchKeys` searches only the keys it names', async ({ mount }) => {
        const whitelist = [{ value: 'id-john-1', firstname: 'Bob' }, { value: 'x9', firstname: 'John' }]
        const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled: 1, searchKeys: ['firstname'] } })

        await t.type('john')
        await expect(t.suggestions).toHaveCount(1)
        await expect(t.suggestions).toHaveAttribute('value', 'x9')

        await clear(t)
        await t.type('bob')
        await expect(t.suggestions).toHaveCount(1)
        await expect(t.suggestions).toHaveAttribute('value', 'id-john-1')
    })

    for (const fuzzySearch of [true, false])
        test(`#635 #574 with \`fuzzySearch: ${fuzzySearch}\`, "un" lists only the item that starts with it`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { whitelist: [{ value: 'nike' }, { value: 'underarmour' }, { value: 'adidas' }], dropdown: { fuzzySearch } })

            await t.type('un')

            await expect(t.suggestions).toHaveText(['underarmour'])
        })
})

test.describe('what the list holds', () => {
    test('#623 with `searchKeys: []`, typed text lists the whole whitelist', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['aaa', 'bbb', 'ccc'], dropdown: { enabled: 1, searchKeys: [] } })

        await t.type('zz')

        await expect(t.suggestions).toHaveText(['aaa', 'bbb', 'ccc'])
    })

    test('#117 the list leaves out the values that are already tags', async ({ mount }) => {
        const t = await mount('<input value="a">', withWhitelist, ['a', 'b', 'c'])

        await t.input.click()

        await expect(t.suggestions).toHaveText(['b', 'c'])
    })

    test('#1098 with `includeSelectedTags`, the list holds the values that are tags too, marked as selected', async ({ mount }) => {
        const selected = new RegExp(sel.dropdownItemSelected.slice(1))
        const t = await mount('<input value="a">', fruit, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0, includeSelectedTags: true } })

        await t.input.click()

        await expect(t.suggestions).toHaveText(['a', 'b', 'c'])
        await expect(t.suggestion('a')).toHaveClass(selected)
        await expect(t.suggestion('b')).not.toHaveClass(selected)
    })

    // a field with the tag "aa", and a whitelist whose items differ only in case
    const twoCases = (el, dropdown) => new Tagify(el, {
        whitelist: [{ value: 'aa', id: 1 }, { value: 'AA', id: 2 }],
        dropdown: { enabled: 0, caseSensitive: true, fuzzySearch: false, ...dropdown },
    })

    test('#1658 with `caseSensitive`, an item that differs from a tag only in case is listed, and added with its data', async ({ mount }) => {
        const t = await mount('<input value="aa">', twoCases)

        await t.input.click()
        await expect(t.suggestions).toHaveText(['AA'])

        await t.type('AA')
        await t.press('Enter')

        await t.expectTags('aa', 'AA')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'aa', id: 1 }, { value: 'AA', id: 2 }])
    })

    test('#1658 with `caseSensitive` and `includeSelectedTags`, only the item of the case of the tag is marked as selected', async ({ mount }) => {
        const t = await mount('<input value="aa">', twoCases, { includeSelectedTags: true })

        await t.input.click()

        await expect(t.suggestions).toHaveText(['aa', 'AA'])
        await expect(t.dropdown.locator(sel.dropdownItemSelected)).toHaveText(['aa'])
    })

    // each row: how the list is opened, and the `enabled` it needs
    const openings = [
        ['on focus', 0, t => t.input.click()],
        ['after typing', 1, t => t.type('it')],
    ]

    for (const [how, enabled, open] of openings)
        test(`#217 \`maxItems\` limits the list ${how} to the first items`, async ({ mount }) => {
            const whitelist = Array.from({ length: 8 }, (_, index) => 'item' + index)
            const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled, maxItems: 3 } })

            await open(t)

            await expect(t.suggestions).toHaveText(['item0', 'item1', 'item2'])
        })

    test('#1013 with `maxItems: Infinity`, every item is listed and there is no footer', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: Array.from({ length: 12 }, (_, index) => 'item' + index),
            dropdown: { enabled: 0, maxItems: Infinity },
        }))

        await t.input.click()

        await expect(t.suggestions).toHaveCount(12)
        await expect(t.dropdown.locator(sel.dropdownFooter)).toHaveCount(0)
    })
})

test.describe('no match', () => {
    test('#580 the template `dropdownItemNoMatch` is listed when an empty whitelist matches nothing', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: [],
            dropdown: { enabled: 1 },
            templates: { dropdownItemNoMatch: data => "<div class='tagify__dropdown__item' value='noMatch' tabindex='0' role='option'>nothing for " + data.value + '</div>' },
        }))

        await t.type('zz')

        await expect(t.suggestions).toHaveText(['nothing for zz'])
        expect((await t.events('dropdown:noMatch')).at(-1).value).toBe('zz')
    })

    test('#1042 a click on the item of `dropdownItemNoMatch` adds the typed text', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: ['apple'],
            dropdown: { enabled: 1 },
            templates: { dropdownItemNoMatch: data => "<div class='tagify__dropdown__item' value='noMatch' tabindex='0' role='option'>No suggestion found for: <strong>" + data.value + '</strong></div>' },
        }))

        await t.type('xyz')
        await expect(t.suggestions).toHaveText(['No suggestion found for: xyz'])
        await t.suggestions.first().click()

        await t.expectTags('xyz')
        await expect(t.input).toHaveText('')
    })

    test('without a template, text that matches nothing shows no list and fires "dropdown:noMatch"', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['apple'], dropdown: { enabled: 1 } })

        await t.type('z')

        expect((await t.events('dropdown:noMatch')).map(event => event.value)).toEqual(['z'])
        await expect(t.dropdown).toHaveCount(0)
    })
})

test.describe('how an item is shown', () => {
    test('#1091 #703 `mapValueTo` shows another property, and the selected tag keeps the data of the item', async ({ mount, page }) => {
        const whitelist = [{ value: 'u1', name: 'Alice' }, { value: 'u2', name: 'Bob' }]
        const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled: 0, mapValueTo: 'name' } })

        await t.input.click()
        await expect(t.suggestions).toHaveText(['Alice', 'Bob'])
        await t.suggestion('Bob').click()

        await t.expectTags('u2')
        expect((await t.events('add')).map(event => event.data)).toEqual([{ value: 'u2', name: 'Bob' }])
        expect(await page.evaluate(() => window.tagify.settings.whitelist)).toEqual(whitelist)
    })

    test('#1150 with `mapValueTo` and `searchKeys`, the list and the suggested completion use the mapped text', async ({ mount }) => {
        const whitelist = [{ value: 'character1-postfix', name: 'chara1' }, { value: 'character2-postfix', name: 'chara2' }]
        const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled: 1, mapValueTo: 'name', searchKeys: ['name'] } })

        await t.type('c')

        await expect(t.suggestions).toHaveText(['chara1', 'chara2'])
        await expect(t.input).toHaveAttribute('data-suggest', 'hara1')
    })

    test('`mapValueTo` as a function shows what it returns, and a click adds the value', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: [{ value: 'foo', email: 'foo@a.com' }, { value: 'bar', email: 'bar@a.com' }],
            dropdown: { enabled: 0, mapValueTo: data => 'To:' + data.email },
        }))

        await t.input.click()
        await expect(t.suggestions).toHaveText(['To:foo@a.com', 'To:bar@a.com'])
        await t.suggestions.first().click()

        await t.expectTags('foo')
    })

    test('#68 the `class` and the attributes of an item go to its tag', async ({ mount }) => {
        const whitelist = [{ value: 'apple', 'data-id': 3, class: 'color-green' }, { value: 'orange', 'data-id': 56, class: 'color-orange' }]
        const t = await mount('<input>', withWhitelist, whitelist)

        await t.input.click()
        await expect(t.suggestions).toHaveText(['apple', 'orange'])
        await t.suggestion('apple').click()

        await t.expectTags('apple')
        await expect(t.tag('apple')).toHaveClass(/color-green/)
        await expect(t.tag('apple')).toHaveAttribute('data-id', '3')
    })

    test('#240 #165 a click on an element nested in a custom item adds the item, with its data', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: [{ value: 'john', name: 'John Doe', email: 'j@x.com' }],
            dropdown: { enabled: 0 },
            templates: {
                dropdownItem(item) {
                    return `<div ${this.getAttributes(item)} class="tagify__dropdown__item"><div><strong>${item.name}</strong><br><span class="mail">${item.email}</span></div></div>`
                },
            },
        }))

        await t.input.click()
        await t.suggestions.first().locator('.mail').click()

        await t.expectTags('john')
        expect((await t.events('add')).map(event => event.data)).toEqual([{ value: 'john', name: 'John Doe', email: 'j@x.com' }])
    })

    // each row: the settings, and whether the item renders the markup (else it shows it as text)
    const escapes = [
        ['by default', {}, false],
        ['with `escapeHTML: false`', { escapeHTML: false }, true],
    ]

    for (const [how, dropdown, isMarkup] of escapes)
        test(`${how}, markup in an item ${isMarkup ? 'is rendered' : 'is shown as text'}`, async ({ mount }) => {
            const t = await mount('<input>', fruit, { whitelist: ['<b>x</b>', 'y'], dropdown: { enabled: 0, ...dropdown } })

            await t.input.click()

            const item = t.suggestions.first()

            await expect(item).toHaveText(isMarkup ? 'x' : '<b>x</b>')
            await expect(item.locator('b')).toHaveCount(isMarkup ? 1 : 0)
        })

    test('`dropdown.classname` adds its classes to the list', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a'], dropdown: { enabled: 0, classname: 'color-blue extra' } })

        await t.input.click()

        await expect.poll(() => t.dropdown.evaluate(dropdown => [...dropdown.classList])).toEqual(['tagify__dropdown', 'color-blue', 'extra'])
    })

    test('the templates `dropdownHeader` and `dropdownFooter` frame the items and get every suggestion, also those `maxItems` hides', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: ['a', 'b', 'c'],
            dropdown: { enabled: 0, maxItems: 2 },
            templates: {
                dropdownHeader: suggestions => `<header data-selector='tagify-suggestions-header' class="tagify__dropdown__header">head ${suggestions.length}</header>`,
                dropdownFooter: suggestions => `<footer data-selector='tagify-suggestions-footer' class="tagify__dropdown__footer">foot ${suggestions.length}</footer>`,
            },
        }))

        await t.input.click()

        await expect(t.dropdown.locator(sel.dropdownWrapper + ' > *')).toHaveText(['head 3', 'a', 'b', 'foot 3'])
        expect(await t.dropdown.locator(sel.dropdownWrapper + ' > *').evaluateAll(children => children.map(child => child.tagName)))
            .toEqual(['HEADER', 'DIV', 'DIV', 'FOOTER'])
    })
})

test.describe('the methods of the list', () => {
    test('`dropdown.show(value)` lists the matches of the value without focusing the field', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['ab', 'cd'] })

        await t.run(tagify => { tagify.dropdown.show('a') })

        await expect(t.suggestions).toHaveText(['ab'])
    })

    test('`dropdown.show()`, `toggle(true)`, `hide()` and `toggle()` open and close the list', async ({ mount, page }) => {
        const t = await mount('<input>', fruit, { whitelist: ['ab', 'cd'] })

        await t.run(tagify => { tagify.dropdown.show() })
        await expect(t.suggestions).toHaveText(['ab', 'cd'])

        await t.run(tagify => { tagify.dropdown.toggle(true) })
        await expect(t.suggestions).toHaveText(['ab', 'cd'])
        await t.settled(() => {})           // the render that toggle(true) scheduled has run

        await t.run(tagify => { tagify.dropdown.hide() })
        await expect(t.dropdown).toHaveCount(0)
        await expect.poll(() => page.evaluate(() => window.tagify.state.dropdown.visible)).toBe(false)

        await t.run(tagify => { tagify.dropdown.toggle() })
        await expect(t.suggestions).toHaveText(['ab', 'cd'])

        await t.run(tagify => { tagify.dropdown.toggle() })
        await expect(t.dropdown).toHaveCount(0)

        expect((await t.events('dropdown:show', 'dropdown:hide')).map(event => event.type))
            .toEqual(['dropdown:show', 'dropdown:show', 'dropdown:hide', 'dropdown:show', 'dropdown:hide'])
    })

    test('with `position: \'manual\'`, `hide()` leaves the list where it was put, and `hide(true)` removes it', async ({ mount, page }) => {
        const t = await mount('<input><div id="host"></div>', fruit, { whitelist: ['ab', 'cd'], dropdown: { position: 'manual' } })
        const items = page.locator('#host ' + sel.dropdownItem)

        await t.run(tagify => { tagify.dropdown.show(); document.querySelector('#host').append(tagify.DOM.dropdown) })
        await expect(items).toHaveCount(2)

        await t.run(tagify => { tagify.dropdown.hide() })
        await t.events()
        await expect(items).toHaveCount(2)

        await t.run(tagify => { tagify.dropdown.hide(true) })
        await expect(items).toHaveCount(0)
        expect(await t.run(tagify => document.contains(tagify.DOM.dropdown))).toBe(false)
    })

    test('`dropdown.selectAll()` adds every suggestion and removes the list', async ({ mount }) => {
        const t = await mount('<input value="b">', withWhitelist, ['a', 'b', 'c'])

        await t.input.click()
        await expect(t.suggestions).toHaveText(['a', 'c'])
        await t.run(tagify => { tagify.dropdown.selectAll() })

        await t.expectTags('b', 'a', 'c')
        expect(await t.events('add')).toHaveLength(2)
        await expect(t.dropdown).toHaveCount(0)
    })

    test('`dropdown.refilter()` lists the current whitelist again, filtered by its argument', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b'])

        await t.input.click()
        await expect(t.suggestions).toHaveText(['a', 'b'])

        await t.run(tagify => { tagify.whitelist = ['x', 'y', 'xz']; tagify.dropdown.refilter() })
        await expect(t.suggestions).toHaveText(['x', 'y', 'xz'])
        expect(await t.events('dropdown:updated')).toHaveLength(1)

        await t.run(tagify => { tagify.dropdown.refilter('x') })
        await expect(t.suggestions).toHaveText(['x', 'xz'])
        expect(await t.events('dropdown:updated')).toHaveLength(2)
    })
})

test.describe('`sortby`', () => {
    test('`startsWith` lists the exact match, then the items that start with the text, then the others', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['xab', 'abc', 'ab'], dropdown: { sortby: 'startsWith' } })

        await t.type('ab')

        await expect(t.suggestions).toHaveText(['ab', 'abc', 'xab'])
    })

    test('a function orders the list, and gets the filtered items and the typed text', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            window.sortCalls = []

            return new Tagify(el, {
                whitelist: ['ab1', 'ab2', 'ab3'],
                dropdown: {
                    maxItems: 2,
                    sortby: (list, query) => {
                        window.sortCalls.push(JSON.parse(JSON.stringify([list, query])))

                        return [...list].reverse()
                    },
                },
            })
        })

        await t.type('ab')

        await expect(t.suggestions).toHaveText(['ab3', 'ab2', 'ab1'])
        expect((await page.evaluate(() => window.sortCalls)).at(-1)).toEqual([[{ value: 'ab1' }, { value: 'ab2' }, { value: 'ab3' }], 'ab'])
    })

    test('#1701 with `duplicates: true`, opening a list that a function sorts in place leaves the whitelist in its order', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { duplicates: true, whitelist: ['b', 'a', 'c'], dropdown: { enabled: 0, sortby: list => list.sort() } }))

        await t.input.click()

        await expect(t.suggestions).toHaveText(['a', 'b', 'c'])
        expect(await t.run(tagify => tagify.whitelist)).toEqual(['b', 'a', 'c'])
    })

    test('#1701 with `duplicates: true` and a function that sorts in place, `dropdown.selectAll()` adds every item and keeps the whitelist', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { duplicates: true, whitelist: ['b', 'a', 'c'], dropdown: { sortby: list => list.sort() } }))

        await t.run(tagify => { tagify.dropdown.selectAll() })

        await t.expectTags('a', 'b', 'c')
        expect(await t.run(tagify => tagify.whitelist)).toEqual(['b', 'a', 'c'])
    })

    test('`dropdown.selectAll()` adds every item each time, also when the function returns an array the app keeps', async ({ mount }) => {
        const t = await mount('<input>', el => {
            const sorted = ['a', 'b', 'c']

            return new Tagify(el, { duplicates: true, whitelist: ['b', 'a', 'c'], dropdown: { sortby: () => sorted } })
        })

        await t.run(tagify => { tagify.dropdown.selectAll() })
        await t.run(tagify => { tagify.dropdown.selectAll() })

        await t.expectTags('a', 'b', 'c', 'a', 'b', 'c')
    })
})

test.describe('in mix mode, the typed text is listed first, and is not added to an array the app keeps', () => {
    // each row: how the app gives that array to Tagify
    for (const way of ['set as `suggestedListItems` on "dropdown:noMatch"', 'returned by a `sortby` function'])
        test(`#1704 ${way}`, async ({ mount }) => {
            const t = await mount('<textarea></textarea>', (el, isSortby) => {
                const items = window.appItems = [{ value: 'default' }],
                    tagify = new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['aaa'], dropdown: { enabled: 1, sortby: isSortby && (() => items) } })

                isSortby || tagify.on('dropdown:noMatch', () => tagify.suggestedListItems = items)

                return tagify
            }, way.includes('sortby'))

            await t.type('@x')
            await expect(t.suggestions).toHaveText(['x', 'default'])
            await t.type('y')
            await expect(t.suggestions).toHaveText(['xy', 'default'])
            expect(await t.run(() => window.appItems)).toEqual([{ value: 'default' }])
        })
})

test.describe('where the list is placed', () => {
    test('by default, the list is in the body, below the field', async ({ mount, page }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b', 'c'])

        await t.input.click()

        await expect(t.dropdown).toHaveAttribute('placement', 'bottom')
        expect(await t.dropdown.evaluate(dropdown => dropdown.parentElement == document.body)).toBe(true)
        await expect.poll(async () => { const { scope, dropdown } = await boxes(page); return Math.abs(dropdown.top - scope.bottom) }).toBeLessThanOrEqual(2)
    })

    // each row: the markup, `placeAbove`, and where the list opens
    const placements = [
        ['<input><div style="height: 3000px"></div>', true, 'top'],
        ['<style>.tagify{position:fixed; bottom:0; left:0; width:300px}</style><input>', false, 'bottom'],
    ]

    for (const [html, placeAbove, placement] of placements)
        test(`#754 with \`placeAbove: ${placeAbove}\`, the list opens at the ${placement}, whatever the room`, async ({ mount }) => {
            const t = await mount(html, fruit, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0, placeAbove } })

            await t.input.click()

            await expect(t.dropdown).toHaveAttribute('placement', placement)
        })

    test('without room below the field, the list opens above it', async ({ mount }) => {
        const t = await mount('<style>.tagify{position:fixed; bottom:0; left:0; width:300px}</style><input>', withWhitelist, ['a', 'b', 'c'])

        await t.input.click()

        await expect(t.dropdown).toHaveAttribute('placement', 'top')
    })

    test('with the default `position`, the list is as wide as the field and aligned with it', async ({ mount, page }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b'])

        await t.input.click()

        await expect(t.dropdown).toHaveAttribute('position', 'all')
        await expect.poll(async () => {
            const { scope, dropdown } = await boxes(page)

            return Math.max(Math.abs(dropdown.left - scope.left), Math.abs(dropdown.width - scope.width))
        }).toBeLessThanOrEqual(1)
    })

    test('with `position: \'text\'`, the list is narrower than the field and starts within its input', async ({ mount, page }) => {
        const t = await mount('<input value="one,two,three">', fruit, { whitelist: ['apple', 'apricot'], dropdown: { enabled: 1, position: 'text' } })

        await t.type('a')

        await expect(t.dropdown).toHaveAttribute('position', 'text')
        await expect.poll(async () => {
            const { scope, input, dropdown } = await boxes(page)

            return dropdown.width < scope.width && dropdown.left >= input.left && dropdown.left <= input.right
        }).toBe(true)
    })

    test('with `position: \'input\'`, the list is as wide as Tagify\'s input and aligned with it', async ({ mount, page }) => {
        const t = await mount('<input value="one,two,three">', fruit, { whitelist: ['apple', 'apricot'], dropdown: { enabled: 1, position: 'input' } })

        await t.type('a')

        await expect(t.dropdown).toHaveAttribute('position', 'input')
        await expect.poll(async () => {
            const { input, dropdown } = await boxes(page)

            return Math.max(Math.abs(dropdown.left - input.left), Math.abs(dropdown.width - input.width))
        }).toBeLessThanOrEqual(1)
    })

    test('in a viewport of 480 px or less, the list is placed as with `position: \'all\'`', async ({ mount, page }) => {
        await page.setViewportSize({ width: 400, height: 700 })

        const t = await mount('<input>', fruit, { whitelist: ['a', 'b'], dropdown: { enabled: 0, position: 'text' } })

        await t.input.click()

        await expect(t.dropdown).toHaveAttribute('position', 'all')
    })

    test('#450 with `position: \'text\'`, a click on the empty input shows the whole list inside the viewport', async ({ mount, page }) => {
        const t = await mount('<input>', fruit, { delimiters: ' ', whitelist: ['a1', 'a2', 'a3', 'a4', 'a5'], dropdown: { enabled: 0, maxItems: 5, position: 'text' } })

        await t.input.click()

        await expect(t.suggestions).toHaveCount(5)
        await expect(t.dropdown).toBeVisible()
        await expect.poll(async () => {
            const { dropdown } = await boxes(page)
            const { width, height } = page.viewportSize()

            return dropdown.left >= 0 && dropdown.top >= 0 && dropdown.right <= width && dropdown.bottom <= height
        }).toBe(true)
        expect(await t.events('dropdown:show')).toHaveLength(1)
    })

    // each row: where the selection of the page is, when it is not in the field
    for (const [what, select] of [
        ['no selection in the page', () => getSelection().removeAllRanges()],
        ['other text of the page selected', () => getSelection().selectAllChildren(document.querySelector('p'))],
    ]) {
        test(`#1565 with \`position: 'text'\` and ${what}, a list shown by code is placed at the field`, async ({ mount, page }) => {
            const t = await mount('<input><p style="margin:200px">some text</p>', fruit, { whitelist: ['a', 'b'], dropdown: { enabled: 0, position: 'text' } })

            await page.evaluate(select)
            await t.run(tagify => { tagify.dropdown.show() })
            await t.listReady()

            await expect(t.dropdown).toHaveAttribute('position', 'all')
            await expect.poll(async () => {
                const { dropdown, scope } = await boxes(page)

                return Math.max(Math.abs(dropdown.left - scope.left), Math.abs(dropdown.top - scope.bottom))
            }).toBeLessThanOrEqual(3)
        })
    }

    test('#1565 with `position: \'text\'` and the caret at the start of the typed text, the list is placed there', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['apple'], dropdown: { enabled: 1, position: 'text' } })

        await t.type('ap')
        await t.listReady()

        const distance = await t.run(tagify => {
            const range = document.createRange()

            range.selectNodeContents(tagify.DOM.input.firstChild)
            getSelection().collapse(tagify.DOM.input.firstChild, 0)
            tagify.dropdown.position()

            return tagify.DOM.dropdown.getBoundingClientRect().left - range.getBoundingClientRect().left
        })

        await expect(t.dropdown).toHaveAttribute('position', 'text')
        expect(Math.abs(distance)).toBeLessThanOrEqual(1)
    })

    test('with `position: \'text\'`, the list of an input whose text was deleted is placed at the input', async ({ mount, page }) => {
        const t = await mount('<input>', fruit, { whitelist: ['apple'], dropdown: { enabled: 0, position: 'text' } })

        await t.type('a')
        await t.listReady()
        await page.keyboard.press('Backspace') // the browser leaves a <br>, which the CSS hides
        await expect(t.input).toHaveText('')
        await t.run(tagify => { tagify.dropdown.show() })

        await expect.poll(() => t.run(tagify => {
            const list = tagify.DOM.dropdown.getBoundingClientRect(), input = tagify.DOM.input.getBoundingClientRect()

            return Math.max(Math.abs(list.left - input.left), Math.abs(list.top - input.bottom))
        })).toBeLessThanOrEqual(3)
    })

    for (const [start, what, value] of [
        [false, 'the end of wrapped text', 'aaaa bbbb cccc dddd eeee ffff gggg hhhh iii'],
        [false, 'the end of a text with an empty last line', 'hello world again\n'],
        [true, 'the start of a text of several lines', 'one\ntwo\nthree'],
    ]) {
        test(`in mix mode, a list shown after setRangeAtStartEnd() put the caret at ${what} is placed there`, async ({ mount }) => {
            const t = await mount('<style>.tagify{ width:220px }</style><textarea></textarea>', (el, value) => {
                el.value = value
                return new Tagify(el, { mode: 'mix', whitelist: ['foo'], dropdown: { enabled: 0, position: 'text' } })
            }, value)

            await t.input.focus()
            await t.run((tagify, start) => {
                tagify.setRangeAtStartEnd(start, tagify.DOM.input)
                tagify.dropdown.show('foo')
            }, start)
            await t.listReady()

            // the caret is before the first letter, or where the <br> that ends the field is
            await expect.poll(() => t.run((tagify, start) => {
                const { firstChild, lastChild } = tagify.DOM.input, letter = document.createRange()

                letter.setStart(firstChild, 0)
                letter.setEnd(firstChild, 1)

                const list = tagify.DOM.dropdown.getBoundingClientRect(), caret = (start ? letter : lastChild).getBoundingClientRect()

                return Math.max(Math.abs(list.left - caret.left), Math.abs(list.top - caret.bottom))
            }, start)).toBeLessThanOrEqual(3)
        })
    }

    test('#1421 in mix mode, the list of a field at the right edge of the viewport does not extend past it', async ({ mount, page }) => {
        const t = await mount('<style>.tagify.right{ margin-left:auto; width:100px }</style><textarea class="right"></textarea>', el => new Tagify(el, {
            mode: 'mix',
            pattern: /@/,
            whitelist: ['aaa', 'bbb'],
            dropdown: { enabled: 0, position: 'text' },
        }))
        const { width } = page.viewportSize()

        expect(width - (await boxes(page)).scope.right).toBeLessThanOrEqual(120)

        await t.caret('end')
        await page.keyboard.type('@')

        await expect(t.suggestions).toHaveCount(2)
        await expect.poll(() => t.dropdown.evaluate(dropdown => dropdown.style.right)).toBe('0px')
        // (half a pixel is allowed: the edge is a fraction, which a browser may report a hair past the viewport, as 1280.00005)
        await expect.poll(async () => (await boxes(page)).dropdown.right).toBeLessThanOrEqual(width + .5)
    })

    test('with `RTL`, the list is right to left and starts at the right edge of the field', async ({ mount, page }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a', 'b'], dropdown: { RTL: true, enabled: 0 } })

        await t.input.click()

        await expect(t.dropdown).toHaveAttribute('dir', 'rtl')
        await expect.poll(async () => {
            const { scope } = await boxes(page)
            const left = await t.dropdown.evaluate(dropdown => parseFloat(dropdown.style.left))

            return Math.abs(left - (scope.left + scope.width))
        }).toBeLessThanOrEqual(1)
    })

    test('`appendTarget` as an element puts the list in it, and a click on an item adds it', async ({ mount }) => {
        const t = await mount('<input><div id="host" style="position:relative"></div>', el =>
            new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0, appendTarget: document.querySelector('#host') } }))

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        expect(await t.dropdown.evaluate(dropdown => dropdown.parentElement.id)).toBe('host')

        await t.suggestion('a').click()
        await t.expectTags('a')
    })

    test('`appendTarget` as a function puts the list in the element it returns', async ({ mount }) => {
        const t = await mount('<input><div id="host" style="position:relative"></div>', el =>
            new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0, appendTarget: () => document.querySelector('#host') } }))

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        expect(await t.dropdown.evaluate(dropdown => dropdown.parentElement.id)).toBe('host')
    })
})

test.describe('a list placed by the page (`position: \'manual\'`)', () => {
    test('#244 typing fills the list without putting it in the document, and a click on an item put in the page adds it', async ({ mount, page }) => {
        const t = await mount('<input><div id="host"></div>', fruit, { whitelist: ['aaa', 'aab'], dropdown: { position: 'manual', enabled: 1 } })

        await t.type('a')

        expect(await t.events('dropdown:show')).toHaveLength(1)
        expect(await t.run(tagify => document.contains(tagify.DOM.dropdown))).toBe(false)
        expect(await t.run(tagify => [...tagify.DOM.dropdown.content.querySelectorAll('.tagify__dropdown__item')].map(item => item.textContent.trim())))
            .toEqual(['aaa', 'aab'])

        await t.run(tagify => { document.querySelector('#host').append(tagify.DOM.dropdown) })
        await page.locator('#host ' + sel.dropdownItem).filter({ hasText: 'aaa' }).click()

        await t.expectTags('aaa')
    })

    test('#654 items can be clicked one after the other, and the list stays where it was put, unstyled', async ({ mount, page }) => {
        const t = await mount('<input><div id="host"></div>', fruit, { whitelist: ['a', 'b', 'c'], dropdown: { position: 'manual', enabled: 0 } })
        const items = page.locator('#host ' + sel.dropdownItem)

        await t.run(tagify => { tagify.dropdown.show(); document.querySelector('#host').append(tagify.DOM.dropdown) })
        await items.filter({ hasText: 'a' }).click()
        await t.expectTags('a')
        await items.filter({ hasText: 'b' }).click()

        await t.expectTags('a', 'b')
        expect(await t.run(tagify => {
            const dropdown = tagify.DOM.dropdown

            return { parent: dropdown.parentElement.id, style: dropdown.hasAttribute('style'), dropdownClass: dropdown.classList.contains('tagify__dropdown') }
        })).toEqual({ parent: 'host', style: false, dropdownClass: false })
    })

    test('#525 a whitelist set after the list was put in the page is listed, and a click adds its item once', async ({ mount, page }) => {
        const t = await mount('<input><div id="host"></div>', fruit, { whitelist: [], dropdown: { position: 'manual', enabled: 0 } })
        const items = page.locator('#host ' + sel.dropdownItem)

        await t.run(tagify => {
            tagify.dropdown.show()
            document.querySelector('#host').append(tagify.DOM.dropdown)
            tagify.whitelist = ['aaa', 'bbb']
        })

        await t.type('a')
        await expect(items).toHaveText(['aaa'])
        await items.filter({ hasText: 'aaa' }).click()

        await t.expectTags('aaa')
        await expect(t.input).toHaveText('')
        expect(await t.events('add')).toHaveLength(1)
        await t.events()
        await t.expectTags('aaa')
    })

    test('#286 a click on the list of one field adds the tag to that field only', async ({ mount, page }) => {
        const t = await mount('<input><div id="host"></div><textarea></textarea>', el => [
            new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0, position: 'manual' } }),
            new Tagify(document.querySelector('textarea'), { whitelist: ['x', 'z'] }),
        ])

        await t.run(tagify => { tagify.dropdown.show(); document.querySelector('#host').append(tagify.DOM.dropdown) })
        await page.locator('#host ' + sel.dropdownItem).filter({ hasText: 'x' }).click()

        await t.expectTags('x')
        await t.other(1).expectTags()
        expect(await t.other(1).events('add')).toEqual([])
    })
})

test.describe('clicks and the list', () => {
    test('#1423 a click on a tag of another field removes the list', async ({ mount }) => {
        const t = await mount('<input><input value="a,b">', el => [
            new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } }),
            new Tagify(document.querySelectorAll('input')[1]),
        ])

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.other(1).tag('a').click()

        await expect(t.dropdown).toHaveCount(0)
        expect(await t.events('dropdown:hide')).toHaveLength(1)
    })

    test('#1054 a click on a suggestion that lies over another field selects it, and leaves the other field alone', async ({ mount, page }) => {
        const t = await mount('<div><input></div><div><input></div>', el => [
            new Tagify(el, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 } }),
            new Tagify(document.querySelectorAll('input')[1], { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 } }),
        ])
        const other = t.other(1)

        await t.input.click()
        await expect(t.suggestions).toHaveCount(3)

        // the list has finished its transition once the suggestion "a" lies on the other field
        await expect.poll(async () => {
            const item = await t.suggestion('a').boundingBox()
            const field = await other.scope.boundingBox()

            return item.x < field.x + field.width && field.x < item.x + item.width && item.y < field.y + field.height && field.y < item.y + item.height
        }).toBe(true)

        await t.suggestion('a').click()

        await t.expectTags('a')
        await expect(t.input).toBeFocused()
        await other.expectTags()
        expect(await other.events('focus', 'dropdown:show')).toEqual([])
        await expect(other.scope).not.toHaveClass(new RegExp(sel.focus.slice(1)))
    })

    test('#1321 a click on a tag of an unfocused field shows no list', async ({ mount }) => {
        const t = await mount('<input value="a,b">', withWhitelist, ['a', 'b', 'c', 'd'])

        await t.tag('a').click()

        expect((await t.events('click', 'dropdown:show')).map(event => event.type)).toEqual(['click'])
        await expect(t.dropdown).toHaveCount(0)
    })

    test('#1321 a click on a tag while the list is open leaves it open', async ({ mount }) => {
        const t = await mount('<input value="a,b">', withWhitelist, ['a', 'b', 'c', 'd'])

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.tag('a').click()

        expect((await t.events('click', 'dropdown:show', 'dropdown:hide')).map(event => event.type)).toEqual(['dropdown:show', 'click'])
        await expect(t.suggestions).toHaveCount(2)
    })

    test('#1383 a click on the padding of an unfocused field shows the list', async ({ mount }) => {
        const t = await mount('<style>.tagify{padding:20px}</style><input>', withWhitelist, ['a', 'b'])

        await t.scope.click({ position: { x: 5, y: 5 } })

        expect((await t.events('dropdown:show', 'dropdown:hide')).map(event => event.type)).toEqual(['dropdown:show'])
        await expect(t.suggestions).toHaveCount(2)
    })

    test('a second click on the input, later than 500 ms after the focus, removes the list, and typing goes on', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', withWhitelist, ['aaa', 'bbb'])

        await page.clock.pauseAt(Date.now() + 60_000)
        await t.input.click()
        await page.clock.runFor(50)
        await expect(t.suggestions).toHaveCount(2)

        await page.clock.runFor(700)
        await t.input.click()
        await page.clock.runFor(300)
        await expect(t.dropdown).toHaveCount(0)

        await t.type('xy')

        await expect(t.input).toHaveText('xy')
        expect((await t.run(tagify => tagify.testEvents)).filter(event => event.type == 'input').map(event => event.value)).toEqual(['x', 'xy'])
    })

    for (const mode of [null, 'select'])
        test(`${mode ? 'in select mode, ' : ''}the list opened by a press on the input stays open when the mouse is released late, and a later click removes it`, async ({ mount, page }) => {
            await page.clock.install()

            const t = await mount('<input>', (el, mode) => new Tagify(el, { mode, whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } }), mode)

            await t.pauseClock()
            await t.input.hover()
            await page.mouse.down()
            await page.clock.runFor(700)
            await expect(t.suggestions).toHaveCount(2)

            await page.mouse.up()
            await page.clock.runFor(300)
            await expect(t.suggestions).toHaveCount(2)
            expect((await t.run(tagify => tagify.testEvents)).filter(event => event.type == 'dropdown:hide')).toEqual([])

            // held as long: only the press that gave the focus leaves the list alone
            await page.mouse.down()
            await page.clock.runFor(700)
            await page.mouse.up()
            await page.clock.runFor(300)
            await expect(t.dropdown).toHaveCount(0)
        })
})

test.describe('the list in special places', () => {
    test('#1286 #1282 `addEmptyTag()` appends a tag being edited, with the focus, and shows the list', async ({ mount }) => {
        const t = await mount('<input>', withWhitelist, ['a', 'b'])

        await t.run(tagify => { tagify.addEmptyTag() })

        await expect(t.tags).toHaveCount(1)
        await expect(t.tags).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await expect(t.tags.locator(sel.tagText)).toBeFocused()
        await expect(t.suggestions).toHaveText(['a', 'b'])
    })

    test('#741 a press on the scrolling wrapper of the list selects nothing and keeps the list', async ({ mount }) => {
        const whitelist = Array.from({ length: 30 }, (_, index) => 'aaa' + index)
        const t = await mount('<input>', fruit, { whitelist, dropdown: { enabled: 1, maxItems: 30 } })

        await t.type('aaa')
        await expect(t.suggestions).toHaveCount(30)

        // none of the headless engines draws a scrollbar that a real press can hit: a press on it is a "mousedown"
        // whose target is the wrapper itself
        await t.dropdown.locator(sel.dropdownWrapper).evaluate(wrapper => wrapper.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 })))

        expect(await t.events('dropdown:select')).toEqual([])
        await t.expectTags()
        await expect(t.suggestions).toHaveCount(30)
    })

    test('#1101 the list stays below the field when a container of the field scrolls', async ({ mount, page }) => {
        const t = await mount('<div id="sc" style="height:200px; overflow:auto"><input><div style="height:1000px"></div></div>', withWhitelist, ['a', 'b'])
        const gap = async () => { const { scope, dropdown } = await boxes(page); return Math.abs(dropdown.top - scope.bottom) }

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await expect.poll(gap).toBeLessThanOrEqual(2)

        await page.evaluate(() => { document.querySelector('#sc').scrollTop = 50 })

        await expect.poll(async () => (await boxes(page)).scope.top).toBeLessThan(0)
        await expect.poll(gap).toBeLessThanOrEqual(2)
    })

    test('#72 in a page scrolled sideways, the list is aligned with the field', async ({ mount, page }) => {
        const t = await mount('<style>body{width:3000px} .tagify{margin-left:1500px; width:300px}</style><input>', withWhitelist, ['a', 'b'])

        await page.evaluate(() => window.scrollTo(1000, 0))
        await t.input.click()

        await expect(t.suggestions).toHaveCount(2)
        expect(await page.evaluate(() => window.scrollX)).toBe(1000)
        await expect.poll(async () => { const { scope, dropdown } = await boxes(page); return Math.abs(dropdown.left - scope.left) }).toBeLessThanOrEqual(1)
    })

    test('#1108 in an element shown fullscreen, a list appended to it is placed below the field and painted', async ({ mount, page }) => {
        const t = await mount('<div id="fs" style="margin:100px 0 0 200px; background:#fff"><button id="go">fs</button><input></div>', el => {
            const fs = document.querySelector('#fs')

            document.querySelector('#go').addEventListener('click', () => fs.requestFullscreen())

            return new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0, appendTarget: fs } })
        })

        await page.locator('#go').click()
        await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('fs')
        await t.input.click()

        await expect(t.suggestions).toHaveCount(2)
        await expect.poll(async () => {
            const { scope, dropdown } = await boxes(page)

            return Math.max(Math.abs(dropdown.left - scope.left), Math.abs(dropdown.top - scope.bottom))
        }).toBeLessThanOrEqual(2)
        await expect.poll(() => page.evaluate(() => {
            const box = window.tagify.DOM.dropdown.getBoundingClientRect()

            return window.tagify.DOM.dropdown.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
        })).toBe(true)
    })

    // each row: what is around the field and where the list goes; the page; `init`, which opens what the field is in and
    // creates Tagify; and what the test does before it opens the list. The element with the id "host", where a row has
    // one, is a dialog, popover or fullscreen element that must stay open
    const placements = [
        ['#1222 in a modal dialog, a list appended to the dialog', '<dialog id="host" style="width:300px"><input></dialog>', el => {
            const host = document.querySelector('#host')

            host.showModal()

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: host } })
        }],
        ['#1222 in a modal dialog, a list appended to an element inside it',
            '<dialog id="host" style="width:300px"><div style="margin:20px 0 0 10px"><input></div><div id="target" style="position:relative; margin-top:30px"></div></dialog>', el => {
                document.querySelector('#host').showModal()

                return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: document.querySelector('#target') } })
            }],
        ['#1222 in a modal dialog, with `position: \'text\'`, a list appended to the dialog', '<dialog id="host" style="width:300px"><input></dialog>', el => {
            const host = document.querySelector('#host')

            host.showModal()

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: host, position: 'text' } })
        }],
        ['#893 #1185 a list appended to a positioned element, in a page with margins',
            '<div style="margin:100px 0 0 50px"><div style="margin:20px 0 0 10px"><input></div><div id="target" style="position:relative; margin-top:30px"></div></div>', el =>
                new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: document.querySelector('#target') } })],
        ['#1185 a list appended to an element inside a transformed one',
            '<div style="margin:80px 0 0 60px; transform:translateX(0); border:5px solid"><div style="padding:20px"><input></div><div id="target"></div></div>', el =>
                new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: document.querySelector('#target') } })],
        ['#963 a list of a field in a panel with a higher z-index', '<div style="position:fixed; inset:0; z-index:1000000; background:#fff; padding:100px"><input></div>', el =>
            new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })],
        ['a list appended to a small element with `overflow: hidden`', '<div id="target" style="position:relative; overflow:hidden; height:60px; margin:50px"><input></div>', el =>
            new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: document.querySelector('#target') } })],
        ['a list appended to a positioned element, in a page scrolled down',
            '<div style="height:600px"></div><input><div id="target" style="position:relative; margin:40px"></div><div style="height:2000px"></div>', el =>
                new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: document.querySelector('#target') } }),
            page => page.evaluate(() => window.scrollTo(0, 300))],
        ['in an open popover, a field without `appendTarget`', '<div id="host" popover style="margin:0; top:100px; left:100px; padding:20px"><input></div>', el => {
            document.querySelector('#host').showPopover()

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })
        }],
        ['#1222 in a modal dialog, a field without `appendTarget`', '<dialog id="host" style="width:300px"><input></dialog>', el => {
            document.querySelector('#host').showModal()

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })
        }],
        ['#1108 in an element shown fullscreen, a field without `appendTarget`',
            '<div id="host" style="margin:100px 0 0 200px; background:#fff"><button id="go">fs</button><input></div>', el => {
                document.querySelector('#go').addEventListener('click', () => document.querySelector('#host').requestFullscreen())

                return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })
            },
            async page => {
                await page.locator('#go').click()
                await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('host')
            }],
    ]

    for (const [where, html, init, before] of placements)
        test(`${where}: the list is placed below the field, shown whole, and a click on an item adds it`, async ({ mount, page }) => {
            const t = await mount(html, init)

            if (before) await before(page)
            await t.input.click()
            await t.listReady()
            await expect(t.suggestions).toHaveCount(2)

            // with `position: 'text'` the list is placed below the caret, which in an empty field is Tagify's input
            const byText = await t.run(tagify => tagify.settings.dropdown.position == 'text')

            await expect.poll(async () => {
                const { scope, input, dropdown } = await boxes(page)
                const below = byText ? input : scope

                return Math.max(Math.abs(dropdown.left - below.left), Math.abs(dropdown.top - below.bottom))
            }).toBeLessThanOrEqual(2)

            // nothing covers the first and the last item, and nothing cuts them off
            await expect.poll(() => page.evaluate(() => [...window.tagify.DOM.dropdown.querySelectorAll('.tagify__dropdown__item')].every(item => {
                const box = item.getBoundingClientRect()

                return item.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
            }))).toBe(true)

            await t.suggestion('aaa').click()
            await t.expectTags('aaa')

            expect(await page.evaluate(() => document.querySelector('#host')?.matches(':modal, :popover-open, :fullscreen') ?? true)).toBe(true)
        })

    test('#1222 in a modal dialog, `appendTarget: document.body` puts the list in the body, as set', async ({ mount }) => {
        const t = await mount('<dialog id="host"><input></dialog>', el => {
            document.querySelector('#host').showModal()

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, appendTarget: document.body } })
        })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)

        expect(await t.run(tagify => tagify.DOM.dropdown.parentElement == document.body)).toBe(true)
    })

    test('#1222 with the whole page shown fullscreen, the list is in the body, and closes when the field loses the focus', async ({ mount, page }) => {
        const t = await mount('<button id="go">fs</button><input><p id="outside" style="margin-top:300px">outside</p>', el => {
            document.querySelector('#go').addEventListener('click', () => document.documentElement.requestFullscreen())

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })
        })

        await page.locator('#go').click()
        await expect.poll(() => page.evaluate(() => document.fullscreenElement == document.documentElement)).toBe(true)
        await t.input.click()
        await t.listReady()
        await expect(t.suggestions).toHaveCount(2)

        // not in <html>, where the list would lose the styles the page gives its body
        expect(await t.run(tagify => tagify.DOM.dropdown.parentNode.nodeName)).toBe('BODY')

        await page.locator('#outside').click()

        await expect(t.dropdown).toHaveCount(0)
    })

    test('a click in a field of a web component in a tag leaves the list open', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => {
            customElements.get('x-box') || customElements.define('x-box', class extends HTMLElement {
                connectedCallback() { this.shadowRoot || (this.attachShadow({ mode: 'open' }).innerHTML = '<input>') }
            })

            return new Tagify(el, {
                whitelist: ['b'], dropdown: { enabled: 0 }, editTags: false,
                templates: { tag(data) { return `<tag class="${this.settings.classNames.tag}" ${this.getAttributes(data)}><x-box></x-box><span class="${this.settings.classNames.tagText}">${data.value}</span></tag>` } },
            })
        })

        await t.input.focus()
        await t.listReady()
        await page.locator('x-box input').click()

        expect(await t.settled(tagify => [!!tagify.state.hasFocus, tagify.DOM.dropdown.isConnected])).toEqual([true, true])
    })

    test('#1222 in a modal dialog inside a shadow root, `dropdown.hide()` removes the list', async ({ mount }) => {
        const t = await mount('<div id="root"></div><input>', el => {
            const dialog = document.createElement('dialog')

            document.querySelector('#root').attachShadow({ mode: 'open' }).append(dialog)
            dialog.append(el)
            dialog.showModal()

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })
        })

        await t.run(tagify => { tagify.dropdown.show() })
        await t.listReady()
        expect(await t.run(tagify => tagify.DOM.dropdown.parentNode.nodeName)).toBe('DIALOG')

        await t.run(tagify => { tagify.dropdown.hide() })

        expect(await t.run(tagify => tagify.DOM.dropdown.isConnected)).toBe(false)
    })

    // each row: when the dialog leaves the page
    for (const [when, whileOpen] of [['while the list is open', true], ['before the list is drawn', false]])
        test(`#1222 a dialog removed from the page ${when}: no error, and \`destroy()\` leaves no listener on the page`, async ({ mount }) => {
            const t = await mount('<dialog id="host"><input></dialog>', el => {
                // the listeners now on the window and the document, by event name
                window.listening = { keydown: new Set(), scroll: new Set(), resize: new Set() }

                for (const target of [window, document]) {
                    const { addEventListener, removeEventListener } = target

                    target.addEventListener = function (name, fn, ...rest) { window.listening[name]?.add(fn); return addEventListener.call(this, name, fn, ...rest) }
                    target.removeEventListener = function (name, fn, ...rest) { window.listening[name]?.delete(fn); return removeEventListener.call(this, name, fn, ...rest) }
                }

                document.querySelector('#host').showModal()

                return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })
            })

            await t.run((tagify, whileOpen) => {
                tagify.dropdown.show()
                if (!whileOpen) document.querySelector('#host').remove()
            }, whileOpen)
            await t.listReady()

            // the list's own listeners are there, so that their absence below means something
            expect(await t.run(() => window.listening.scroll.size)).toBe(1)

            await t.run(tagify => {
                document.querySelector('#host')?.remove()
                tagify.destroy()
            })

            expect(await t.run(() => Object.values(window.listening).map(listeners => listeners.size))).toEqual([0, 0, 0])
        })

    test('#1222 the styles a page gives the list through `dropdown.classname` apply', async ({ mount }) => {
        const t = await mount('<style>.mine { background:rgb(1, 2, 3); color:rgb(4, 5, 6); padding:4px; margin-left:7px; border:2px solid }</style><input>', el => {
            // after tagify.css, as a page that customizes it loads its styles
            document.head.append(document.querySelector('style'))

            return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0, classname: 'mine' } })
        })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)

        for (const [property, value] of [['background-color', 'rgb(1, 2, 3)'], ['color', 'rgb(4, 5, 6)'], ['padding-left', '4px'], ['margin-left', '7px'], ['border-left-width', '2px']])
            await expect(t.dropdown).toHaveCSS(property, value)
    })
})

test.describe('a list closed before it was drawn', () => {
    test('`dropdown.hide()` right after `dropdown.show()` leaves no list', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', fruit, { whitelist: ['ab', 'cd'] })

        await t.run(tagify => { tagify.dropdown.show(); tagify.dropdown.hide() })
        await page.clock.runFor(300)

        expect(await t.run(tagify => document.contains(tagify.DOM.dropdown))).toBe(false)
        await expect(t.dropdown).toHaveCount(0)
        // it was never on the page, so neither event fires
        expect(await t.run(tagify => tagify.testEvents.filter(event => /^dropdown:(show|hide)$/.test(event.type)))).toEqual([])
    })

    // each row: the issue, the field, the whitelist, the text before the last key, and the last key
    const typed = [
        ['#829', '<input>', ['Java', 'JavaScript'], 'Jav', 'a'],
        ['#262 #233', '<textarea></textarea>', ['bravo', 'brake'], 'br', 'a'],
    ]

    for (const [issue, html, whitelist, start, last] of typed)
        test(`${issue} Enter before the list of the last key was drawn adds the typed text and leaves no list`, async ({ mount, page }) => {
            await page.clock.install()

            const t = await mount(html, fruit, { whitelist, dropdown: { enabled: 1, highlightFirst: false } })

            await t.pauseClock()
            await t.type(start)
            await page.clock.runFor(500)
            await expect(t.suggestions).toHaveCount(2)
            await t.type(last)
            await t.press('Enter')
            await page.clock.runFor(500)

            await expect(t.dropdown).toHaveCount(0)
            await t.resumeClock()
            await t.expectTags(start + last)
        })

    // each row: what Enter does, whether the first suggestion is highlighted, the settings, and the tag
    for (const [what, highlightFirst, settings, tag] of [
        ['adds the typed text', false, {}, 'J'],
        ['chooses the highlighted suggestion', true, {}, 'Java'],
        ['chooses the highlighted suggestion in select mode', true, { mode: 'select' }, 'Java'],
    ])
        test(`Enter right after the first typed character, before its list was drawn, ${what}`, async ({ mount, page }) => {
            await page.clock.install()

            const t = await mount('<input>', fruit, { whitelist: ['Java', 'JavaScript'], dropdown: { enabled: 1, highlightFirst }, ...settings })

            await t.pauseClock()
            await t.type('J')
            await t.press('Enter')
            await page.clock.runFor(500)

            await expect(t.dropdown).toHaveCount(0)
            await t.resumeClock()
            await t.expectTags(tag)
        })

    test('Escape right after the first typed character, before its list was drawn, closes the list and keeps the text and the focus', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', fruit, { whitelist: ['Java'], dropdown: { enabled: 1 } })

        await t.pauseClock()
        await t.type('J')
        await t.press('Escape')
        await page.clock.runFor(500)

        await expect(t.dropdown).toHaveCount(0)
        await expect(t.input).toBeFocused()
        expect(await t.run(tagify => tagify.state.inputText)).toBe('J')
    })

    test('a list shown again right after that listens to the keys', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', fruit, { whitelist: ['Homer'], dropdown: { enabled: 1, highlightFirst: true } })

        await t.pauseClock()
        await t.type('Homx')
        await t.press('Backspace')
        await page.clock.runFor(50)
        await expect(t.suggestions).toHaveText(['Homer'])
        await t.press('Enter')
        await t.resumeClock()

        await t.expectTags('Homer')
    })

    // each row: what a button outside the field does on `mouseup`. The `click` follows before the list is drawn
    for (const [what, focuses] of [['calls `dropdown.show()`', false], ['focuses the field', true]])
        test(`a button outside the field that ${what} on mouseup opens the list, and its click does not close it`, async ({ mount, page }) => {
            const t = await mount('<input><button id="outside">open</button>', fruit, { dropdown: { enabled: 0 } })

            await t.run((tagify, focuses) => {
                document.querySelector('#outside').addEventListener('mouseup', () => focuses ? tagify.DOM.input.focus() : tagify.dropdown.show())
            }, focuses)
            await page.locator('#outside').click()

            await t.listReady()
            await expect(t.suggestions).toHaveText(['apple', 'banana'])
        })

    test('`dropdown.show(null)` shows the whole list', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['ab', 'cd'] })

        await t.run(tagify => { tagify.dropdown.show(null) })

        await expect(t.suggestions).toHaveText(['ab', 'cd'])
    })

    test('a key that ends the match before the list of the previous key was drawn leaves no list', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', fruit, { whitelist: ['Homer'], dropdown: { enabled: 1 } })

        await t.pauseClock()
        await t.type('Homex')
        await page.clock.runFor(500)

        await expect(t.input).toHaveText('Homex')
        await expect(t.dropdown).toHaveCount(0)
    })
})

test('a string item of a list opened without typed text gives "dropdown:select" its data as an object', async ({ mount, page }) => {
    const t = await mount('<input>', el => {
        window.selected = []

        // `t.events()` cannot show this: it garbles a string
        return new Tagify(el, { whitelist: ['aaa', 'bbb'], dropdown: { enabled: 0 } })
            .on('dropdown:select', e => window.selected.push(JSON.parse(JSON.stringify(e.detail.data))))
    })

    await t.input.click()
    await t.listReady()
    await t.suggestion('aaa').click()

    await t.expectTags('aaa')
    expect(await page.evaluate(() => window.selected)).toEqual([{ value: 'aaa' }])
})

test('"dropdown:updated" fires for every tag added and removed, also when the list never opened', async ({ mount }) => {
    const t = await mount('<input value="a">', fruit, { whitelist: ['a', 'b'] })

    await t.run(tagify => { tagify.addTags('x') })
    await t.expectTags('a', 'x')
    expect(await t.events('dropdown:updated')).toHaveLength(1)

    await t.tag('a').locator(sel.tagX).click()
    await t.expectTags('x')
    expect(await t.events('dropdown:updated')).toHaveLength(2)
    expect(await t.events('dropdown:show')).toEqual([])
})

test('`dropdown.selectAll()` adds every item of the whitelist, beyond `maxItems`', async ({ mount }) => {
    const whitelist = Array.from({ length: 12 }, (_, i) => `item${i + 1}`)
    const t = await mount('<input>', fruit, { whitelist })

    await t.run(tagify => { tagify.dropdown.selectAll() })

    await t.expectTags(...whitelist)
})

test('#382 scrolling the list fires "dropdown:scroll" with the scrolled percentage, a whole number', async ({ mount, page }) => {
    const whitelist = Array.from({ length: 50 }, (_, i) => `item${i + 1}`)
    const t = await mount('<input>', (el, whitelist) => {
        window.percentages = []

        // `t.events()` drops `detail.percentage`
        return new Tagify(el, { whitelist, dropdown: { enabled: 0, maxItems: 50 } })
            .on('dropdown:scroll', e => window.percentages.push(e.detail.percentage))
    }, whitelist)
    const scrollTo = to => t.run((tagify, to) => {
        const wrapper = tagify.DOM.dropdown.querySelector('.tagify__dropdown__wrapper')

        wrapper.scrollTop = to == 'half' ? (wrapper.scrollHeight - wrapper.clientHeight) / 2 : to == 'end' ? wrapper.scrollHeight : 0
    }, to)
    const percentages = () => page.evaluate(() => window.percentages)

    await t.input.click()
    await expect(t.suggestions).toHaveCount(50)
    await t.listReady()
    // the list grows to its height with a transition, and a scroll during it fires an event at every step
    await expect.poll(() => t.run(tagify => tagify.DOM.dropdown.getAnimations({ subtree: true }).every(animation => animation.playState == 'finished'))).toBe(true)

    // the list is at the top already: this fires nothing (decision 51)
    await scrollTo(0)
    await scrollTo('half')
    await expect.poll(async () => (await percentages()).length).toBe(1)
    await scrollTo('end')
    await expect.poll(async () => (await percentages()).length).toBe(2)

    const [half, end] = await percentages()

    expect(Number.isInteger(half) && Number.isInteger(end)).toBe(true)
    expect(half).toBeGreaterThanOrEqual(49)
    expect(half).toBeLessThanOrEqual(51)
    expect(end).toBeGreaterThanOrEqual(99)
    expect(end).toBeLessThanOrEqual(101)
})

test('#1565 "dropdown:scroll" gives 100 at the end of a list with thick borders, and 0 once the list is too short to scroll', async ({ mount, page }) => {
    const whitelist = Array.from({ length: 10 }, (_, i) => `item${i + 1}`)
    // no transition: the list has its full height at once
    const t = await mount('<style>.tagify__dropdown .tagify__dropdown__wrapper{ border-width:10px; max-height:200px; transition:none }</style><input>', (el, whitelist) => {
        window.percentages = []

        // `t.events()` drops `detail.percentage`
        return new Tagify(el, { whitelist, dropdown: { enabled: 0 } })
            .on('dropdown:scroll', e => window.percentages.push(e.detail.percentage))
    }, whitelist)
    const percentages = () => page.evaluate(() => window.percentages)

    await t.input.click()
    await expect(t.suggestions).toHaveCount(10)
    await t.listReady()

    await t.run(tagify => { tagify.DOM.dropdown.content.scrollTop = tagify.DOM.dropdown.content.scrollHeight })
    await expect.poll(percentages).toEqual([100])

    // one suggestion is left, so the browser scrolls the list back to its start
    await t.type('item10')
    await expect(t.suggestions).toHaveCount(1)
    await expect.poll(async () => (await percentages()).at(-1)).toBe(0)
})

// several heights, since how the browser rounds the sizes of a zoomed list depends on the fraction each leaves
for (const zoom of [.5, 1.1]) {
    test(`#1565 "dropdown:scroll" gives 100 at the end of the list in a page zoomed to ${zoom}`, async ({ mount }) => {
        const t = await mount(`<style>html{ zoom:${zoom} } .tagify__dropdown .tagify__dropdown__wrapper{ transition:none }</style><input>`, fruit,
            { whitelist: Array.from({ length: 10 }, (_, i) => `item${i + 1}`), dropdown: { enabled: 0 } })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(10)
        await t.listReady()

        const percentages = await t.run(tagify => {
            const { content } = tagify.DOM.dropdown
            let percentage

            tagify.on('dropdown:scroll', e => { percentage = e.detail.percentage })

            return [200, 200.3, 200.7, 201, 201.4, 202].map(height => {
                content.style.maxHeight = height + 'px'
                content.scrollTop = content.scrollHeight
                content.dispatchEvent(new Event('scroll'))

                return percentage
            })
        })

        expect(percentages).toEqual([100, 100, 100, 100, 100, 100])
    })
}

// `dropdown.hide()` counts the list as closed only 100 ms later, so that the focus coming back does not open it again.
// The clock moves only by runFor(): the second list is then shown within that time on any machine
test.describe('a list shown again within 100 ms after it closed', () => {
    async function mountPaused(mount, page, settings) {
        await page.clock.install()

        const t = await mount(settings ? '<textarea></textarea>' : '<input>',
            (el, settings) => new Tagify(el, { whitelist: ['aaa', 'bbb', 'ccc'], dropdown: { enabled: 0 }, ...settings }), settings)

        await t.pauseClock()
        settings ? await t.caret('end') : await t.run(tagify => tagify.DOM.input.focus())
        await page.clock.runFor(200)

        return t
    }

    async function press(page, key, wait) {
        key.length == 1 ? await page.keyboard.type(key) : await page.keyboard.press(key)
        await page.clock.runFor(wait)
    }

    // each row: the first letter, the key that closes the list, how long after the second letter Enter comes, the tags
    for (const [letter, key, wait, tags] of [['a', 'Enter', 40, ['aaa', 'bbb']], ['a', 'Enter', 500, ['aaa', 'bbb']], ['b', 'Escape', 40, ['bbb']]])
        test(`closed with ${key}, Enter ${wait} ms after the next letter chooses the suggestion`, async ({ mount, page }) => {
            const t = await mountPaused(mount, page)

            await press(page, letter, 50)
            await press(page, key, 50)
            await press(page, 'b', wait)
            await press(page, 'Enter', 1000)

            await t.expectTags(...tags)
        })

    test('with dropdown.show() right after dropdown.hide(), Enter chooses the suggestion', async ({ mount, page }) => {
        const t = await mountPaused(mount, page)

        await t.run(tagify => {
            tagify.dropdown.hide()
            tagify.dropdown.show()
        })
        await page.clock.runFor(40)
        await press(page, 'Enter', 1000)

        await t.expectTags('aaa')
    })

    test('text that matches nothing, typed in that time, is added with Enter', async ({ mount, page }) => {
        const t = await mountPaused(mount, page)

        await press(page, 'a', 50)
        await press(page, 'Enter', 50)
        await press(page, 'z', 5)
        await press(page, 'z', 100)
        await press(page, 'Enter', 1000)

        await t.expectTags('aaa', 'zz')
    })

    test('a focus that comes back in that time does not open it', async ({ mount, page }) => {
        const t = await mountPaused(mount, page)

        await t.run(tagify => {
            tagify.dropdown.hide()
            tagify.DOM.input.blur()
            tagify.DOM.input.focus()
        })
        await page.clock.runFor(300)

        expect(await t.run(tagify => tagify.DOM.dropdown.isConnected)).toBe(false)
    })

    const mix = { mode: 'mix', pattern: /@/ }

    test('in mix mode, a click chooses the suggestion', async ({ mount, page }) => {
        const t = await mountPaused(mount, page, mix)

        await press(page, '@', 50)
        await press(page, 'Enter', 50)
        await press(page, '@', 40)
        await t.suggestion('bbb').dispatchEvent('mousedown', { button: 0 })
        await page.clock.runFor(1000)

        await t.expectTags('aaa', 'bbb')
    })

    test('in mix mode, ArrowDown and Enter choose the second suggestion', async ({ mount, page }) => {
        const t = await mountPaused(mount, page, mix)

        await press(page, '@', 50)
        await press(page, 'Enter', 50)
        await press(page, '@', 40)
        await press(page, 'ArrowDown', 10)
        await press(page, 'Enter', 1000)

        await t.expectTags('aaa', 'ccc')
    })

    test('in mix mode, it still counts as open after the 100 ms, and Escape closes it', async ({ mount, page }) => {
        const t = await mountPaused(mount, page, mix)
        const isOpen = () => t.run(tagify => [tagify.DOM.dropdown.isConnected, !!tagify.state.dropdown.visible])

        await press(page, '@', 50)
        await press(page, 'Enter', 50)
        await press(page, '@', 200)
        expect(await isOpen()).toEqual([true, true])

        await press(page, 'Escape', 200)
        expect(await isOpen()).toEqual([false, false])
    })
})

test.describe('#366 values that are tags already', () => {
    // each row: settings, what the list offers when the field holds "apple"
    const offered = [
        [{}, ['apricot']],
        [{ duplicates: true }, ['apple', 'apricot']],
        [{ duplicates: true, dropdown: { includeSelectedTags: false } }, ['apricot']],
        [{ dropdown: { includeSelectedTags: true } }, ['apple', 'apricot']],
    ]

    for (const [settings, items] of offered)
        for (const text of ['', 'ap'])
            test(`with ${JSON.stringify(settings)}, the list offers ${items.join(' and ')} ${text ? 'after typing' : 'on focus'}`, async ({ mount }) => {
                const t = await mount('<input value="apple">',
                    (el, settings) => new Tagify(el, { whitelist: ['apple', 'apricot'], ...settings, dropdown: { enabled: 0, ...settings.dropdown } }), settings)

                await t.input.click()
                await t.listReady()
                if (text) await t.type(text)

                expect(await t.settled(tagify => tagify.dropdown.getAllSuggestionsRefs().map(item => item.getAttribute('value')))).toEqual(items)
            })

    test('with `duplicates: true`, dropdown.selectAll() adds the values that are tags already again', async ({ mount }) => {
        const t = await mount('<input value="apple">', el => new Tagify(el, { duplicates: true, whitelist: ['apple', 'apricot'] }))

        await t.run(tagify => { tagify.dropdown.selectAll() })

        await t.expectTags('apple', 'apple', 'apricot')
    })

    test('with `duplicates: true`, a suggestion that is a tag already is added again', async ({ mount }) => {
        const t = await mount('<input value="apple">', el => new Tagify(el, { duplicates: true, whitelist: ['apple', 'apricot'], dropdown: { enabled: 0 } }))

        await t.input.click()
        await t.listReady()
        await t.suggestions.first().click()

        await t.expectTags('apple', 'apple')
    })
})
