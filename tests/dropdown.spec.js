import { test, expect, sel } from './support/fixtures'

const active = new RegExp(sel.dropdownItemActive.slice(1))

// a field whose suggestions open on focus
const withWhitelist = (el, whitelist) => new Tagify(el, { whitelist, dropdown: { enabled: 0 } })

// a field whose suggestions open after two typed characters (the default)
const fruit = (el, settings) => new Tagify(el, { whitelist: ['apple', 'banana'], ...settings })

test.describe('values that need care', () => {
    // each row: the whitelist, and why selecting its first item fails today (nothing when it works)
    const zeros = [
        [[{ value: 0 }, { value: 1 }]],
        [['0', '1']],
        [[0, 1], 'the click fires "dropdown:select" but adds no tag: a whitelist item that is the number 0 counts as "no value"'],
    ]

    for (const [whitelist, defect] of zeros)
        test(`#1363 the suggestion 0 of the whitelist ${JSON.stringify(whitelist)} can be selected`, async ({ mount }) => {
            test.fail(!!defect, defect)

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
        test.fail(true, 'the setting is ignored: the first Tab only completes the text, whatever its value')

        const t = await mount('<input>', fruit, { autoComplete: { tabKey: false } })

        await t.type('ap')
        await expect(t.suggestion('apple')).toHaveClass(active)
        await t.press('Tab')

        await t.expectTags('apple')
    })

    test('#1480 #293 with nothing typed, leaves a field whose list is open', async ({ mount, page }) => {
        test.fail(true, 'the first suggestion is copied into the input and the focus stays in the field')

        const t = await mount('<input><button>next</button>', fruit, { dropdown: { enabled: 0 } })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.press('Tab')

        await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
        await t.expectTags()
    })
})

test.describe('the right arrow key', () => {
    test('completes the suggested text', async ({ mount }) => {
        test.fail(true, 'nothing happens with the default settings: it completes only when `allowCaretBetweenTags` is off')

        const t = await mount('<input>', fruit)

        await t.type('ap')
        await expect(t.input).toHaveAttribute('data-suggest', 'ple')
        await t.press('ArrowRight')

        await expect(t.input).toHaveText('apple')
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
    test.fail(true, 'the footer never appears: its template is given the list after `maxItems` was applied')

    const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a', 'b', 'c', 'd', 'e'], dropdown: { enabled: 0, maxItems: 2 } }))

    await t.input.click()

    const footer = t.dropdown.locator(sel.dropdownFooter)

    await expect(t.suggestions).toHaveCount(2)
    await expect(footer).toHaveCount(1)
    await expect(footer).toHaveText(/3 more items/)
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

                window.seen.push({ type: e.type, dropdown, inDocument: document.contains(dropdown) })
            })
        })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.press('Escape')
        await expect(t.dropdown).toHaveCount(0)

        await expect.poll(() => page.evaluate(() => window.seen.map(({ type, dropdown, inDocument }) =>
            ({ type, inDocument, isTheList: dropdown == window.seen[0].dropdown && dropdown.classList.contains('tagify__dropdown') }))))
            .toEqual([
                { type: 'dropdown:show', inDocument: true, isTheList: true },
                { type: 'dropdown:hide', inDocument: false, isTheList: true },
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

    test('#600 with `clearOnSelect: false`, the typed text stays after a click on a suggestion', async ({ mount }) => {
        const t = await mount('<input>', fruit, { whitelist: ['a_1', 'b_1', 'b_2', 'b_3'], dropdown: { enabled: 1, clearOnSelect: false } })

        await t.type('b_')
        await t.suggestion('b_1').click()

        await t.expectTags('b_1')
        await expect(t.input).toHaveText('b_')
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
