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
    test('#543 on a highlighted suggestion, the first Tab completes the text and the second adds the tag', async ({ mount }) => {
        const t = await mount('<input>', fruit)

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
