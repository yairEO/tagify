import { test, expect, sel, ORIGIN, TagifyDriver } from './support/fixtures'

// the React wrapper, src/react.tagify.js
test.skip(({ bundle }) => bundle == 'dist', 'the wrapper always imports src/tagify.js')

// renders in an empty page what `init` gives to show(), and returns the driver of the first Tagify. `init` runs inside the
// page, like that of mount(), and gets { show, Tags, MixedTags, refs }, then `arg`. React.createElement is the global `h`.
// - show(element) renders, or renders again, and returns once the effects have run
// - refs[0] is for the `tagifyRef` of the first component, refs[1] for that of the second, which t.other(1) drives
// rerender(t, fn, arg) calls `fn` in the same way later on
async function mountReact(page, init, arg) {
    await page.goto(ORIGIN + '/tests/support/react/harness.html')
    await page.addStyleTag({ url: '/src/tagify.css' })

    await page.evaluate(async () => {
        const { default: Tags, MixedTags } = await import('/src/react.tagify.js')
        const root = ReactDOM.createRoot(document.getElementById('root'))
        const refs = [{ current: null }, { current: null }]

        const show = element => {
            ReactDOM.flushSync(() => root.render(element))

            window.tagifies = refs.map(ref => ref.current).filter(Boolean)
            // how a driver finds the elements of its own instance
            tagifies.forEach(({ DOM }, index) => { DOM.scope.dataset.testInstance = DOM.originalInput.dataset.testInstance = index })
        }

        window.h = React.createElement
        window.testReact = { show, Tags, MixedTags, refs }
    })

    const t = new TagifyDriver(page)
    await rerender(t, init, arg)
    return t
}

// it answers once Tagify's delayed update has run
async function rerender(t, fn, arg) {
    await t.page.evaluate(([fn, arg]) => { new Function(`return (${fn})`)()(window.testReact, arg) }, [fn.toString(), arg])
    await t.settled(() => {})
}

test.describe('templates', () => {
    test('#1564 a template can be a React component, with hooks, called with the arguments of a template', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => {
            function Tag(tagData, tagify) {
                const [mark] = React.useState('!')
                const { classNames } = tagify.settings

                return h('tag', { className: classNames.tag, 'data-this': String(this === tagify) },
                    h('span', { className: classNames.tagText }, tagData.value),
                    h('b', null, mark, tagData.note))
            }

            show(h(Tags, { tagifyRef: refs[0], settings: { templates: { tag: Tag } }, value: [{ value: 'a', note: '<i>x</i>' }] }))
        })

        await t.expectTags('a')
        await expect(t.tag('a').locator('b')).toHaveText('!<i>x</i>')
        await expect(t.tag('a')).toHaveAttribute('data-this', 'true')
    })

    test('#1564 a template that returns a string is used as it is, next to one that is a component', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => {
            const templates = {
                tag(tagData) {
                    const { classNames } = this.settings
                    return `<tag class="${classNames.tag}"><span class="${classNames.tagText}">${tagData.value}</span><b>string</b></tag>`
                },
                dropdownItem: (item, tagify) => h('div', { className: tagify.settings.classNames.dropdownItem, value: item.value }, h('b', null, item.value)),
            }

            show(h(Tags, { tagifyRef: refs[0], settings: { templates, dropdown: { enabled: 0 } }, whitelist: ['b'], value: 'a' }))
        })

        await t.expectTags('a')
        await expect(t.tag('a').locator('b')).toHaveText('string')

        await t.input.click()
        await expect(t.suggestion('b').locator('b')).toHaveText('b')
    })

    test('#1564 a template that gives nothing draws nothing', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => {
            const templates = { dropdownHeader: () => null, dropdownFooter: () => false }

            show(h(Tags, { tagifyRef: refs[0], settings: { templates, dropdown: { enabled: 0 } }, whitelist: ['b'] }))
        })

        await t.input.click()
        await expect(t.suggestion('b')).toBeVisible()
        await expect(t.dropdown).toHaveText(/^\s*b\s*$/)
    })

    test('README: a React component as a template', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => {
            const Tag = (tagData, tagify) => {
                const { classNames } = tagify.settings

                return h('tag', { className: classNames.tag, contentEditable: false, tabIndex: -1 },
                    h('x', { className: classNames.tagX, role: 'button', 'aria-label': 'remove tag' }),
                    h('div', null, h('span', { className: classNames.tagText, dangerouslySetInnerHTML: { __html: tagData.value } })))
            }

            show(h(Tags, { tagifyRef: refs[0], settings: { templates: { tag: Tag } }, value: ['R&D', '<b>x</b>'] }))
        })

        await t.expectTags('R&D', '<b>x</b>')

        await t.tag('R&D').locator(sel.tagX).click()
        await t.expectTags('<b>x</b>')
    })
})

test('#1564 components that share one `settings` object do not change it, nor each other', async ({ page }) => {
    const t = await mountReact(page, ({ show, Tags, MixedTags, refs }) => {
        const Tag = ({ value }, { settings: { classNames } }) => h('tag', { className: classNames.tag }, h('span', { className: classNames.tagText }, value))

        window.shared = { maxTags: 5, templates: { tag: Tag } }
        window.before = { ...shared, templates: { ...shared.templates } }

        show([
            h(MixedTags, { key: 1, tagifyRef: refs[0], settings: shared, whitelist: ['x'], userInput: false }),
            h(Tags, { key: 2, tagifyRef: refs[1], settings: shared, value: 'a' }),
        ])
    })

    expect(await page.evaluate(() => ({
        same: Object.keys(shared).join() == Object.keys(before).join() && shared.templates.tag == before.templates.tag,
        modes: tagifies.map(tagify => tagify.settings.mode),
        whitelists: tagifies.map(tagify => tagify.settings.whitelist),
        userInput: tagifies.map(tagify => tagify.settings.userInput),
    }))).toEqual({ same: true, modes: ['mix', undefined], whitelists: [['x'], []], userInput: [false, true] })

    await t.other(1).expectTags('a')
})

test.describe('the initial value', () => {
    // each row: the props, the children, and the tags
    for (const [props, children, tags] of [
        [{}, 'a,b', ['a', 'b']],
        [{}, ['a', 'b'], ['a', 'b']],
        [{ value: ['v'] }, 'a', ['v']],
        [{ defaultValue: [{ value: 'd' }] }, 'a', ['d']],
        [{ value: '' }, 'a', []],
        [{}, null, []],
        [{}, false, []],
        [{}, [false, 'a'], ['a']],
    ])
        test(`#1564 with the props ${JSON.stringify(props)} and the children ${JSON.stringify(children)} the tags are ${JSON.stringify(tags)}`, async ({ page }) => {
            const t = await mountReact(page, ({ show, Tags, refs }, [props, children]) =>
                show(h(Tags, { ...props, tagifyRef: refs[0] }, children)), [props, children])

            await t.expectTags(...tags)
        })

    test('#1564 the children of <MixedTags> are its text', async ({ page }) => {
        const t = await mountReact(page, ({ show, MixedTags, refs }) =>
            show(h(MixedTags, { tagifyRef: refs[0] }, 'hello [[{"value":"a"}]] there')))

        await expect(t.tags).toHaveText(['a'])
        await expect(t.input).toHaveText(/hello\s*a\s*there/)
    })
})

test('#1564 a changed `name` prop renames the field', async ({ page }) => {
    const t = await mountReact(page, ({ show, Tags, refs }) => show(h(Tags, { tagifyRef: refs[0], name: 'one', value: 'a' })))
    const names = () => page.evaluate(() => [...new FormData(document.forms[0]).keys()])

    expect(await names()).toEqual(['one'])

    await rerender(t, ({ show, Tags, refs }) => show(h(Tags, { tagifyRef: refs[0], name: 'two', value: 'a' })))
    expect(await names()).toEqual(['two'])

    await rerender(t, ({ show, Tags, refs }) => show(h(Tags, { tagifyRef: refs[0], value: 'a' })))
    expect(await names()).toEqual([])
    await t.expectTags('a')
})

test('#1564 a changed `className` prop changes the classes, also from none and to none', async ({ page }) => {
    const render = ({ show, Tags, refs }, className) => show(h(Tags, { tagifyRef: refs[0], className: className ?? undefined }))
    const t = await mountReact(page, render)

    await rerender(t, render, 'x y')
    await expect(t.scope).toHaveClass(/ x y/)

    await rerender(t, render)
    await expect(t.scope).not.toHaveClass(/\b[xy]\b/)
})

test.describe('a changed `value` prop', () => {
    // renders `value`, notes the tag elements, renders `next`, and tells whether the elements are still the same ones
    async function change(page, { value, next, settings, mode }) {
        const render = ({ show, Tags, MixedTags, refs }, { value, settings, mode }) => {
            if (settings?.originalInputValueFormat) settings.originalInputValueFormat = tags => tags.map(tag => tag.value).join()
            show(h(mode ? MixedTags : Tags, { tagifyRef: refs[0], settings, value }))
        }
        const t = await mountReact(page, render, { value, settings, mode })

        await t.run(tagify => { tagify.testTags = tagify.getTagElms() })
        await rerender(t, render, { value: next, settings, mode })

        return [t, await t.run(tagify => {
            const now = tagify.getTagElms()
            return now.length == tagify.testTags.length && now.every((tag, index) => tag == tagify.testTags[index])
        })]
    }

    // each row: what is the same, the value, what it is rendered again with, and the settings
    for (const [what, value, next, settings] of [
        ['an array of strings', ['a', 'b'], ['a', 'b']],
        ['an array of objects', [{ value: 'a', id: 1 }], [{ value: 'a', id: 1 }]],
        ['objects with their properties in another order', [{ value: 'a', data: { x: 1, y: 2 } }], [{ data: { y: 2, x: 1 }, value: 'a' }]],
        ['text, then an array', 'a,b', ['a', 'b']],
        ['an array of numbers', [1, 2], [1, 2]],
        ['objects whose `value` is a number', [{ value: 1 }], [{ value: 1 }]],
        ['no tags', [], []],
        ['strings that are whitelist items', ['a'], ['a'], { whitelist: [{ value: 'a', id: 1 }] }],
        ['strings that are the shown text of whitelist items', ['Ann'], ['Ann'], { whitelist: [{ value: 1, name: 'Ann' }], tagTextProp: 'name', dropdown: { searchKeys: ['name'] } }],
        ['an array, with `originalInputValueFormat`', ['a', 'b'], ['a', 'b'], { originalInputValueFormat: true }],
        ['the text `originalInputValueFormat` gives', ['a', 'b'], 'a,b', { originalInputValueFormat: true, delimiters: null }],
    ])
        test(`#1564 keeps the tag elements when it holds the same tags: ${what}`, async ({ page }) => {
            const [, kept] = await change(page, { value, next, settings })

            expect(kept).toBe(true)
        })

    test('#1564 keeps a refused tag that is shown when it is an empty array again', async ({ page }) => {
        const render = ({ show, Tags, refs }) => show(h(Tags, { tagifyRef: refs[0], settings: { pattern: /^\d+$/, keepInvalidTags: true }, value: [] }))
        const t = await mountReact(page, render)

        await t.type('a')
        await t.press('Enter')
        await expect(t.invalidTags).toHaveCount(1)

        await rerender(t, render)
        await expect(t.invalidTags).toHaveCount(1)
    })

    test('#1564 loads tags that differ in any property', async ({ page }) => {
        const [t, kept] = await change(page, { value: [{ value: 'a', id: 1 }], next: [{ value: 'a', id: 2 }] })

        expect(kept).toBe(false)
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a', id: 2 }])
    })

    test('#1564 loads the same strings again when the whitelist has got the data of their tags', async ({ page }) => {
        const render = ({ show, Tags, refs }, whitelist) =>
            show(h(Tags, { tagifyRef: refs[0], settings: { tagTextProp: 'name' }, value: ['1'], whitelist }))
        const t = await mountReact(page, render, [])

        await expect(t.tags).toHaveText(['1'])

        await rerender(t, render, [{ value: '1', name: 'Ann' }])
        await expect(t.tags).toHaveText(['Ann'])
    })

    // each row: the value, the next one, and the tags it gives
    for (const [value, next, tags] of [
        [['a', 'b'], ['b', 'a'], ['b', 'a']],
        [['a'], [], []],
        [['a'], '', []],
        ['a', 'a,b', ['a', 'b']],
    ])
        test(`#1564 loads ${JSON.stringify(next)} in place of ${JSON.stringify(value)}`, async ({ page }) => {
            const [t] = await change(page, { value, next })

            await t.expectTags(...tags)
        })

    test('#1564 in <MixedTags>, keeps the tag elements for the same text, and loads another text around the same tags', async ({ page }) => {
        const [, kept] = await change(page, { mode: 'mix', value: 'one [[{"value":"a"}]]', next: 'one [[{"value":"a"}]]' })
        expect(kept).toBe(true)

        const [t] = await change(page, { mode: 'mix', value: 'one [[{"value":"a"}]]', next: 'two [[{"value":"a"}]]' })
        await expect(t.input).toHaveText(/two\s*a/)
    })
})

// each row: `settings.userInput`, the `userInput` prop, what applies, the next prop, and what applies then
for (const [setting, prop, applies, next, then] of [
    [false, undefined, false, true, true],
    [undefined, undefined, true, false, false],
    [false, true, true, undefined, false],
    [true, false, false, true, true],
])
    test(`#1564 with \`settings.userInput: ${setting}\` and the prop \`userInput: ${prop}\`, the user ${applies ? 'can' : 'cannot'} type, and ${then ? 'can' : 'cannot'} once the prop is ${next}`, async ({ page }) => {
        const render = ({ show, Tags, refs }, [setting, prop]) =>
            show(h(Tags, { tagifyRef: refs[0], settings: setting == null ? {} : { userInput: setting }, userInput: prop ?? undefined }))
        const t = await mountReact(page, render, [setting, prop])
        const canType = () => t.input.evaluate(input => input.isContentEditable)

        expect(await canType()).toBe(applies)

        await rerender(t, render, [setting, next])
        expect(await canType()).toBe(then)
    })
