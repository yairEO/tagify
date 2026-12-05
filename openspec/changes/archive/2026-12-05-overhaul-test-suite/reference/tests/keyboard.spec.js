import { test, expect } from './support/fixtures'

test.describe('the Tab key', () => {
    test('#1480 moves to the next field when nothing is typed', async ({ mount, page }) => {
        const t = await mount('<input><button>next</button>')

        await t.input.click()
        await t.press('Tab')

        await t.expectTags()
        await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
    })

    test('#1475 adds the typed text and keeps the focus, every time', async ({ mount }) => {
        const t = await mount('<input><button>next</button>')

        await t.type('abc')
        await t.press('Tab')
        await t.expectTags('abc')
        await expect(t.input).toBeFocused()

        await t.type('def')
        await t.press('Tab')
        await t.expectTags('abc', 'def')
        await expect(t.input).toBeFocused()
    })
})

// Tagify asks the `beforeKeyDown` hook before it handles a key, and the hook answers with a promise. What the key
// would do by itself (a line break for Enter, moving the focus for Tab) must not depend on when that answer comes
test.describe('the `beforeKeyDown` hook', () => {
    // each row: what the hook does, as the body of a function that returns its promise
    const hooks = {
        'resolves at once': 'return Promise.resolve()',
        'resolves after 20 ms': 'return new Promise(resolve => setTimeout(resolve, 20))',
        'rejects': 'return Promise.reject()',
    }

    const withHook = (el, { body, settings }) => new Tagify(el, { ...settings, hooks: { beforeKeyDown: new Function(body) } })

    for (const [what, body] of Object.entries(hooks).filter(([what]) => what != 'rejects')) {
        test(`when it ${what}, Enter adds the typed text once`, async ({ mount }) => {
            const t = await mount('<input value="a">', withHook, { body })

            await t.type('foo')
            await t.press('Enter')

            await t.expectTags('a', 'foo')
            expect(await t.events('add', 'invalid')).toEqual([{ type: 'add', data: { value: 'foo' } }])
            await expect(t.input.locator('br')).toHaveCount(0)
        })

        test(`when it ${what}, Tab completes the highlighted suggestion and keeps the focus`, async ({ mount }) => {
            const t = await mount('<input><button>next</button>', withHook, { body, settings: { whitelist: ['apple', 'banana'] } })

            await t.type('ap')
            await expect(t.suggestion('apple')).toBeVisible()
            await t.press('Tab')

            await expect(t.input).toHaveText('apple')
            await expect(t.input).toBeFocused()
            await t.expectTags()
        })
    }

    for (const key of ['Enter', 'Tab'])
        test(`when it rejects, ${key} does nothing: no tag, and the typed text and the focus stay`, async ({ mount }) => {
            const t = await mount('<input value="a"><button>next</button>', withHook, { body: hooks.rejects })

            await t.type('foo')
            await t.press(key)

            expect(await t.events('add', 'invalid')).toEqual([])
            await expect(t.input).toHaveText('foo')
            await expect(t.input).toBeFocused()
            await t.expectTags('a')
        })
})

// For a moment after the suggestions closed, Tagify still believes they are open and leaves Enter to them.
// Enter then works through the line break it makes, so that line break must not be prevented in that moment
test('values typed and confirmed one right after the other, with suggestions opening and closing, are all added', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple', 'apricot', 'banana', 'bandana'] }))

    for (const value of ['apple', 'banana']) {
        await t.type(value)
        await t.press('Enter')
    }

    await t.expectTags('apple', 'banana')
})
