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
        await window.loadReact()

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

                const text = tagData[tagify.settings.tagTextProp] || tagData.value

                return h('tag', { className: classNames.tag, contentEditable: false, tabIndex: -1 },
                    h('x', { className: classNames.tagX, role: 'button', 'aria-label': 'remove tag' }),
                    h('div', null, h('span', { className: classNames.tagText, dangerouslySetInnerHTML: { __html: text } })))
            }

            show([
                h(Tags, { key: 1, tagifyRef: refs[0], settings: { templates: { tag: Tag } }, value: ['R&D', '<b>x</b>'] }),
                h(Tags, { key: 2, tagifyRef: refs[1], settings: { tagTextProp: 'name', templates: { tag: Tag } }, value: [{ value: '1', name: 'Ann' }] }),
            ])
        })

        await t.expectTags('R&D', '<b>x</b>')
        await expect(t.other(1).tags).toHaveText(['Ann'])

        await t.tag('R&D').locator(sel.tagX).click()
        await t.expectTags('<b>x</b>')
    })
})

test('README: A button that adds a tag to mixed text, where the caret was', async ({ page }) => {
    const t = await mountReact(page, ({ show, MixedTags, refs }) => {
        show([
            h('button', { key: 1, type: 'button', onClick: () => refs[0].current.addMixTags([{ value: 'first name' }]) }, 'Add "first name"'),
            h(MixedTags, { key: 2, tagifyRef: refs[0], settings: { duplicates: true }, defaultValue: 'Hello and welcome!' }),
        ])
    })

    await t.caret({ text: 'Hello ' })
    await page.getByRole('button', { name: 'Add' }).click()
    await expect(t.original).toHaveValue(/^Hello \[\[\{"value":"first name"\}\]\]\sand welcome!$/)

    await page.getByRole('button', { name: 'Add' }).click()
    await t.expectTags('first name', 'first name')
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

    // each row: the children, as JSX gives them, and the text
    for (const [children, text] of [
        [['Hello ', 'Bob', false, 1], 'Hello Bob1'],
        [[false, null], ''],
        [['a ', ['b', 'c']], 'a bc'],
    ])
        test(`#1564 the children ${JSON.stringify(children)} of <MixedTags> are the text "${text}"`, async ({ page }) => {
            const t = await mountReact(page, ({ show, MixedTags, refs }, children) =>
                show(h(MixedTags, { tagifyRef: refs[0] }, ...children)), children)

            expect(await t.run(tagify => tagify.DOM.input.textContent.trim())).toBe(text)
        })

    // each row: the component, the prop, its array, the texts of the tags, and what the field saves
    for (const [name, prop, array, texts, saved] of [
        ['MixedTags', 'value', ['a', '', 'b[0]'], ['a', 'b[0]'], '[[{"value":"a","id":1}]][[{"value":"b[0]"}]]'],
        ['MixedTags', 'defaultValue', [{ value: 'c' }], ['c'], '[[{"value":"c"}]]'],
        ['Tags', 'value', ['c'], ['c'], '[[{"value":"c"}]]'],
    ])
        test(`#1836 the array ${JSON.stringify(array)} in \`${prop}\` of <${name}> in mix mode gives its tags, in place of the tags saved by the setting \`id\`, and a form reset brings them back`, async ({ page }) => {
            const render = ({ show, Tags, MixedTags, refs }, [name, props]) => {
                localStorage['@yaireo/tagify/saved/v'] = '2'
                localStorage['@yaireo/tagify/saved/value'] = JSON.stringify('[[old]]')
                window.heard = []
                const hear = name => () => heard.push(name)
                const settings = { mode: 'mix', id: 'saved', whitelist: [{ value: 'a', id: 1 }], callbacks: { add: hear('add'), change: hear('change') } }

                show(h(React.StrictMode, null, h('form', null, h({ Tags, MixedTags }[name], { tagifyRef: refs[0], settings, ...props }))))
            }
            const t = await mountReact(page, render, [name, { [prop]: array }])

            await expect(t.tags).toHaveText(texts)
            await expect(t.original).toHaveValue(saved)
            expect(await page.evaluate(() => heard)).toEqual([])

            await rerender(t, render, [name, { [prop]: array }])
            await t.run(tagify => { tagify.loadOriginalValues('typed [[z]]') })
            await expect(t.tags).toHaveText(['z'])
            await t.run(tagify => { tagify.DOM.originalInput.form.reset() })
            await expect(t.tags).toHaveText(texts)
            await expect(t.original).toHaveValue(saved)
        })

    // each row: the component, what changes the field, and how (`null`: by keys)
    for (const [name, change, fn] of [
        ['MixedTags', 'typing', null],
        ['MixedTags', 'adding a tag', tagify => { tagify.addTags('c') }],
        ['MixedTags', 'removing a tag', tagify => { tagify.removeTags('a') }],
        ['Tags', 'adding a tag', tagify => { tagify.addTags('c') }],
    ])
        test(`#1856 a form reset brings the tags of an array in \`value\` of <${name}> in mix mode back after ${change}, without another render`, async ({ page }) => {
            const t = await mountReact(page, ({ show, Tags, MixedTags, refs }, name) => {
                window.changes = 0
                show(h('form', { onChange: () => { changes++ } }, h({ Tags, MixedTags }[name], { tagifyRef: refs[0], settings: { mode: 'mix' }, value: ['a', 'b'] })))
            }, name)
            const saved = '[[{"value":"a"}]][[{"value":"b"}]]'

            await expect(t.original).toHaveValue(saved)

            if (fn) await t.run(fn)
            else {
                await t.type('typed')
                await expect(t.original).toHaveValue(/typed/) // it is written 10 ms after a key, and leaving the field sooner fires no "change"
                await t.input.blur()
            }

            // React heard the change, and wrote its props to the field again
            await expect.poll(() => page.evaluate(() => changes)).toBeGreaterThan(0)
            await expect(t.original).not.toHaveValue(saved)

            await t.run(tagify => { tagify.DOM.originalInput.form.reset() })
            await expect(t.tags).toHaveText(['a', 'b'])
            await expect(t.input).toHaveText(/^[\s\u200B]*a[\s\u200B]*b[\s\u200B]*$/)
            await expect(t.original).toHaveValue(saved)
        })

    // each row: the setting `id`, and the text of the field
    for (const [id, text] of [[undefined, ''], ['saved', 'old']])
        test(`#1836 an empty array in \`value\` of <MixedTags> gives the text "${text}" with the setting \`id: ${id}\`, as an empty string does`, async ({ page }) => {
            const t = await mountReact(page, ({ show, MixedTags, refs }, id) => {
                localStorage['@yaireo/tagify/saved/v'] = '2'
                localStorage['@yaireo/tagify/saved/value'] = JSON.stringify('old')

                show(h(React.StrictMode, null, h(MixedTags, { tagifyRef: refs[0], settings: { id }, value: [] })))
            }, id)

            await expect(t.original).toHaveValue(text)
            expect(await t.run(tagify => tagify.DOM.input.textContent.trim())).toBe(text)
        })

    test('#1564 an element among the children is left out', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => {
            const App = () => h(Tags, { tagifyRef: refs[0] }, 'a', h('b', null, 'x'))
            show(h(App))
        })

        await t.expectTags('a')
    })
})

test.describe('in StrictMode, which runs the effects of a new component twice', () => {
    test('#1564 the field keeps its settings, its lock and its tags', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => show(h(React.StrictMode, null,
            h(Tags, { tagifyRef: refs[0], settings: { whitelist: ['x', 'y'] }, value: 'a', name: 'one', className: 'mine' }),
            h(Tags, { tagifyRef: refs[1], readOnly: true, value: 'b' }))))

        await t.expectTags('a')
        await t.other(1).expectTags('b')
        await expect(t.original).toHaveAttribute('name', 'one')
        expect(await t.run(tagify => tagify.settings.whitelist)).toEqual(['x', 'y'])
        expect(await t.other(1).input.evaluate(input => input.isContentEditable)).toBe(false)
        await expect(page.locator(sel.namespace)).toHaveCount(2)
    })

    // each row: the setting, and how the tags of `value={[{ value: 'a', id: 1 }]}` read
    for (const [setting, tag] of [
        ['originalInputValueFormat', { value: 'a', id: 1 }],
        ['transformTag', { value: '#a', id: 1 }],
    ])
        test(`#1564 the tags keep their data with the setting ${setting}`, async ({ page }) => {
            const t = await mountReact(page, ({ show, Tags, refs }, setting) => {
                const settings = { [setting]: {
                    originalInputValueFormat: tags => tags.map(tag => tag.value).join(),
                    transformTag: tag => { tag.value = '#' + tag.value },
                }[setting] }

                show(h(React.StrictMode, null, h(Tags, { tagifyRef: refs[0], settings, value: [{ value: 'a', id: 1 }] })))
            }, setting)

            expect(await t.run(tagify => tagify.getCleanValue())).toEqual([tag])

            // the setting still applies to the next tag
            await t.run(tagify => { tagify.addTags('b') })
            await expect(t.tags.nth(1)).toHaveText(setting == 'transformTag' ? '#b' : 'b')
        })

    test('#1564 `settings.callbacks` hear no "add" for the tags that were there', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => {
            window.added = 0
            show(h(React.StrictMode, null, h(Tags, { tagifyRef: refs[0], settings: { callbacks: { add: () => added++ } }, value: ['a', 'b'] })))
        })

        await t.expectTags('a', 'b')
        expect(await page.evaluate(() => added)).toBe(0)
    })

    test('#1564 the field keeps the focus of `autoFocus`', async ({ page }) => {
        const t = await mountReact(page, ({ show, Tags, refs }) => show(h(React.StrictMode, null, h(Tags, { tagifyRef: refs[0], autoFocus: true }))))

        await expect(t.input).toBeFocused()
        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')
    })
})

test.describe('in <Activity>, which runs the effects again, also in production', () => {
    // hides the component without its effects and shows it again, which runs them again: with the props `hidden` in between
    async function hideAndShow(page, props, hidden, act = () => {}) {
        const render = ({ show, Tags, refs }, [mode, props]) => show(h(React.Activity, { mode }, h(Tags, { tagifyRef: refs[0], ...props })))
        const t = await mountReact(page, render, ['visible', props])

        await t.run(act)
        await t.settled(() => {})
        await t.run(tagify => { window.first = tagify })
        await rerender(t, render, ['hidden', props])
        await rerender(t, render, ['hidden', hidden])
        await rerender(t, render, ['visible', hidden])

        // otherwise nothing ran again, and the test says nothing
        expect(await t.run(tagify => tagify != window.first)).toBe(true)
        return t
    }

    test('the field keeps the whitelist, and a tag the user added', async ({ page }) => {
        const props = { settings: { whitelist: ['x', 'y'] }, value: 'a' }
        const t = await hideAndShow(page, props, props, tagify => { tagify.addTags('b') })

        await t.expectTags('a', 'b')
        expect(await t.run(tagify => tagify.settings.whitelist)).toEqual(['x', 'y'])
    })

    test('#1836 the field keeps the text the user added to the tags of an array in mix mode', async ({ page }) => {
        const props = { InputMode: 'textarea', value: ['a'] }
        const t = await hideAndShow(page, props, props, tagify => { tagify.loadOriginalValues('typed [[a]]') })

        await expect(t.input).toHaveText(/typed\s*a/)
    })

    test('the field gets the props that changed while it was hidden', async ({ page }) => {
        const t = await hideAndShow(page, { value: 'a', name: 'one' }, { value: 'b', name: 'two', className: 'late', placeholder: 'late', readOnly: true })

        await t.expectTags('b')
        await expect(t.original).toHaveAttribute('name', 'two')
        await expect(t.scope).toHaveClass(/ late/)
        await expect(t.input).toHaveAttribute('data-placeholder', 'late')
        expect(await t.input.evaluate(input => input.isContentEditable)).toBe(false)
    })
})

test('#1564 the `loading` prop applies from the start, and when it changes', async ({ page }) => {
    const render = ({ show, Tags, refs }, loading) => show(h(Tags, { tagifyRef: refs[0], loading }))
    const isLoading = new RegExp(sel.scopeLoading.slice(1))
    const t = await mountReact(page, render, true)

    await expect(t.scope).toHaveClass(isLoading)

    await rerender(t, render, false)
    await expect(t.scope).not.toHaveClass(isLoading)
})

test('#1564 a `readOnly` field stays locked when the `userInput` prop changes, which applies once it is unlocked', async ({ page }) => {
    const render = ({ show, Tags, refs }, [readOnly, userInput]) => show(h(Tags, { tagifyRef: refs[0], readOnly, userInput }))
    const t = await mountReact(page, render, [true, false])
    const canType = () => t.input.evaluate(input => input.isContentEditable)

    await rerender(t, render, [true, true])
    expect(await canType()).toBe(false)

    await rerender(t, render, [false, true])
    expect(await canType()).toBe(true)
})

for (const component of ['Tags', 'MixedTags'])
    test(`#1564 #1838 in <${component}>, a changed or removed \`name\` stays that way when another prop changes`, async ({ page }) => {
        const render = (ctx, [component, name, className]) => ctx.show(h(ctx[component], { tagifyRef: ctx.refs[0], name, className, value: 'a' }))
        const t = await mountReact(page, render, [component, 'one', ''])
        const names = () => page.evaluate(() => [...new FormData(document.forms[0]).keys()])

        expect(await names()).toEqual(['one'])

        await rerender(t, render, [component, 'two', ''])
        expect(await names()).toEqual(['two'])
        await rerender(t, render, [component, 'two', 'changed'])
        expect(await names()).toEqual(['two'])

        await rerender(t, render, [component, undefined, 'changed'])
        expect(await names()).toEqual([])
        await rerender(t, render, [component, undefined, ''])
        expect(await names()).toEqual([])

        await rerender(t, render, [component, 'three', ''])
        expect(await names()).toEqual(['three'])
        if (component == 'Tags') await t.expectTags('a')
        else await expect(t.input).toHaveText('a')
    })

// React writes the props of its last render to the field again when Tagify fires "change" on it
test('#1838 in <Tags>, a changed `name` stays that way when the user adds a tag', async ({ page }) => {
    const render = ({ show, Tags, refs }, name) => show(h(Tags, { tagifyRef: refs[0], name, value: 'a' }))
    const t = await mountReact(page, render, 'one')

    await rerender(t, render, 'two')
    await t.type('b')
    await t.press('Enter')
    await t.expectTags('a', 'b')
    await t.settled(() => {})
    expect(await page.evaluate(() => [...new FormData(document.forms[0]).keys()])).toEqual(['two'])
})

test('#1564 a changed `className` prop changes the classes, also from none and to none', async ({ page }) => {
    const render = ({ show, Tags, refs }, className) => show(h(Tags, { tagifyRef: refs[0], className: className ?? undefined }))
    const t = await mountReact(page, render)

    await rerender(t, render, 'x y')
    await expect(t.scope).toHaveClass(/ x y/)

    await rerender(t, render)
    await expect(t.scope).not.toHaveClass(/\b[xy]\b/)
})

test('#1564 `className`, `placeholder` and `name` that are false give nothing, and a class can follow', async ({ page }) => {
    const render = ({ show, Tags, refs }, className) => show(h(Tags, { tagifyRef: refs[0], className, placeholder: false, name: false }))
    const t = await mountReact(page, render, false)

    expect(await page.evaluate(() => [...new FormData(document.forms[0]).keys()])).toEqual([])

    await expect(t.scope).not.toHaveClass(/false/)
    await expect(t.input).not.toHaveAttribute('data-placeholder', 'false')

    await rerender(t, render, 'x')
    await expect(t.scope).toHaveClass(/ x/)
})

test('#1816 a `showDropdown` prop that changes to `true` shows the list for the text in the field, and a string filters it', async ({ page }) => {
    const t = await mountReact(page, ({ show, Tags, refs }) => show(h(Tags, { tagifyRef: refs[0], whitelist: ['a1', 'b1'] })))
    const setShowDropdown = value => rerender(t, ({ show, Tags, refs }, showDropdown) => show(h(Tags, { tagifyRef: refs[0], whitelist: ['a1', 'b1'], showDropdown })), value)

    await setShowDropdown(true)
    await expect(t.suggestions).toHaveText(['a1', 'b1'])

    await setShowDropdown('a')
    await expect(t.suggestions).toHaveText(['a1'])

    await setShowDropdown(false)
    await expect(t.dropdown).toBeHidden()

    await t.type('b')
    await setShowDropdown(true)
    await expect(t.suggestions).toHaveText(['b1'])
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
        ['text, then an array', 'a,b', ['a', 'b']],
        ['an array of numbers', [1, 2], [1, 2]],
        ['no tags', [], []],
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
            show(h(Tags, { tagifyRef: refs[0], value: ['a'], whitelist }))
        const t = await mountReact(page, render, [])

        await rerender(t, render, [{ value: 'a', id: 1 }])
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a', id: 1 }])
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

    // each row: what an app gives back in `value`
    for (const what of ['getCleanValue()', 'value'])
        test(`#1817 in <MixedTags>, the tags of \`tagify.${what}\` keep the text between the tags, and an array of other tags replaces the content`, async ({ page }) => {
            const render = ({ show, MixedTags, refs }, value) => {
                const tagify = refs[0].current

                value = { 'getCleanValue()': () => tagify.getCleanValue(), value: () => [...tagify.value] }[value]?.() || value
                show(h(MixedTags, { tagifyRef: refs[0], settings: { whitelist: [{ value: 'a', id: 1 }] }, value }))
            }
            const t = await mountReact(page, render, 'one [[a]]')

            await rerender(t, render, what)
            await expect(t.input).toHaveText(/one\s*a/)

            await rerender(t, render, ['a', 'b'])
            await expect(t.original).toHaveValue('[[{"value":"a","id":1}]][[{"value":"b"}]]')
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
