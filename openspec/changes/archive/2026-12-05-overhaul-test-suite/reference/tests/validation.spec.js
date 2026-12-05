import { test, expect } from './support/fixtures'
import texts from '../src/parts/texts'

test.describe('a refused value', () => {
    // each rule: the settings (a function, because a RegExp cannot travel to the page as data), a value it refuses,
    // and the reason Tagify gives. The field starts with the tag "a" in every case
    const rules = [
        ['a duplicate', el => new Tagify(el), 'a', texts.duplicate],
        ['a blacklisted value', el => new Tagify(el, { blacklist: ['bad'] }), 'bad', texts.notAllowed],
        ['a value that does not match `pattern`', el => new Tagify(el, { pattern: /^[a-z]+$/ }), 'B1', texts.pattern],
        ['one tag more than `maxTags`', el => new Tagify(el, { maxTags: 1 }), 'b', texts.exceed],
        ['a value outside an enforced whitelist', el => new Tagify(el, { whitelist: ['a', 'b'], enforceWhitelist: true }), 'zzz', texts.notAllowed],
    ]

    // each way a value can arrive after the field was created
    const ways = [
        ['typed', async (t, value) => { await t.type(value); await t.press('Enter') }],
        ['pasted', (t, value) => t.paste(value)],
        ['given to addTags()', (t, value) => t.run((tagify, value) => { tagify.addTags(value) }, value)],
    ]

    for (const [rule, init, refused, reason] of rules) {
        for (const [way, arrive] of ways)
            test(`${rule}, ${way}, adds no tag and fires "invalid" with the reason`, async ({ mount }) => {
                const t = await mount('<input value="a">', init)

                await arrive(t, refused)

                await t.expectTags('a')
                expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([[refused, reason]])
            })

        test(`${rule}, in the initial value, becomes no tag`, async ({ mount }) => {
            const t = await mount(`<input value="a,${refused}">`, init)

            await t.expectTags('a')
        })
    }
})

test.describe('`pattern`', () => {
    // each row: how the pattern is given, and why the test fails with it today (nothing when it works)
    const cases = [
        ['a RegExp setting', '<input>', el => new Tagify(el, { pattern: /^a/ })],
        ['the `pattern` attribute', '<input pattern="^a">', el => new Tagify(el)],
        ['a string setting', '<input>', el => new Tagify(el, { pattern: '^a' }), 'a string given as the setting is ignored: every value is accepted'],
    ]

    for (const [how, html, init, defect] of cases)
        test(`given as ${how}, refuses a value that does not match`, async ({ mount }) => {
            test.fail(!!defect, defect)

            const t = await mount(html, init)

            await t.run(tagify => { tagify.addTags(['apple', 'banana']) })

            await t.expectTags('apple')
        })
})

test('`keepInvalidTags` keeps a refused tag, marked, and out of the value', async ({ mount }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { keepInvalidTags: true }))

    await t.run(tagify => { tagify.addTags(['a']) })

    await expect(t.invalidTags).toHaveText(['a'])
    await expect(t.invalidTags).toHaveAttribute('title', texts.duplicate)
    await t.expectTags('a')
})

test('with `createInvalidTags: false` a refused value stays in the input', async ({ mount }) => {
    test.fail(true, 'no tag is created, but the typed text is cleared')

    const t = await mount('<input value="a">', el => new Tagify(el, { createInvalidTags: false }))

    await t.type('a')
    await t.press('Enter')

    await t.events()                        // let Tagify finish with the Enter before the input is read
    await expect(t.input).toHaveText('a')
    await t.expectTags('a')
})
