import { test, expect, sel } from './support/fixtures'

// the names of the attributes of an element, sorted
const attributeNames = locator => locator.evaluate(element => element.getAttributeNames().sort())

test('#1417 the remove button works when `classNames.tagX` holds two classes', async ({ mount }) => {
    const t = await mount('<input value="a,b">', el => new Tagify(el, { classNames: { tagX: 'tagify__tag__removeBtn extra' } }))

    await t.tag('a').locator('.extra').click()

    await t.expectTags('b')
})

test.describe('a value with HTML in it is shown as text', () => {
    test('#1411 through addTags()', async ({ mount, page }) => {
        const value = '<b>x</b><img src=x onerror="window.__xss=1"><script>window.__xss=2</script>'
        const t = await mount('<input>')

        await t.run((tagify, value) => { tagify.addTags([{ value }]) }, value)

        await t.expectTags(value)
        await expect(t.tags).toHaveAttribute('title', value)
        await expect(t.tags.locator('b, img, script')).toHaveCount(0)
        expect(await page.evaluate(() => window.__xss)).toBeUndefined()
        expect(await t.run(tagify => tagify.value[0].value)).toBe(value)
    })

    test('#1411 through loadOriginalValues()', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.loadOriginalValues('<Something>') })

        await t.expectTags('<Something>')
    })

    test('typed markup becomes a tag that shows it as text', async ({ mount, page }) => {
        const value = '<img src=x onerror="window.__xss=1">'
        const t = await mount('<input>')

        await t.type(value)
        await t.press('Enter')

        await t.expectTags(value)
        await expect(t.scope.locator('img')).toHaveCount(0)
        expect(await page.evaluate(() => window.__xss)).toBeUndefined()
    })

    test('a suggestion with markup shows it as text, and clicking it adds it as a tag', async ({ mount, page }) => {
        const value = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>'
        const t = await mount('<input>', (el, value) => new Tagify(el, { whitelist: [value, 'b'], dropdown: { enabled: 0 } }), value)

        await t.input.click()
        await t.listReady()

        await expect(t.suggestions.first()).toHaveText(value)
        await expect(t.suggestions.first()).toHaveAttribute('value', value)
        await expect(t.dropdown.locator('img, script')).toHaveCount(0)

        await t.suggestions.first().click()

        await t.expectTags(value)
        expect(await page.evaluate(() => window.__xss)).toBeUndefined()
    })
})

test.describe('#1567 markup in the other properties of a tag does not run', () => {
    const img = '<img src=x onerror="window.__xss=1">'

    // each item breaks out, or runs script, in another way
    const items = [
        { value: 'a', class: `x">${img}` },
        { value: 'b', class: [`x">${img}`] },
        { value: 'c', 'x><img src=x onerror=window.__xss=1>': '1' },
        { value: 'd', 'x onclick=window.__xss=1 y': '1' },
        { value: 'e', onmouseover: 'window.__xss=1', ONCLICK: 'window.__xss=1' },
        { value: 'f', extra: [`">${img}`] },
        // an empty name: the browser reads the "=" after it as the start of a name, so the quotes end nothing
        { value: 'g', '': 'x onmouseover=window.__xss=1 y' },
    ]
    const values = items.map(item => item.value)
    const mixed = 'hi ' + items.map(item => `[[${JSON.stringify(item)}]]`).join(' ')

    const expectNoMarkup = async (t, container) => {
        expect(await container.evaluate(element => ({
            images: element.querySelectorAll('img').length,
            handlers: [...element.querySelectorAll('*')].flatMap(node => node.getAttributeNames()).filter(name => name.startsWith('on')),
        }))).toEqual({ images: 0, handlers: [] })
        // an image that fails to load reports it from a task: by the time the field was written back, it has
        expect(await t.settled(() => window.__xss)).toBeUndefined()
    }

    // mounts a field that holds `value`. With `custom`, the templates are an app's own, written as the README shows
    const field = (mount, { custom, ...options }) => mount(options.mode == 'mix' ? '<textarea></textarea>' : '<input>', (el, { value = '', custom, refuse, ...settings }) => {
        el.value = value

        return new Tagify(el, {
            ...settings,
            // a reason that repeats what the user gave
            validate: refuse && (tagData => `${tagData.value} is refused`),
            templates: custom ? {
                tag(tagData) {
                    return `<tag title="${tagData.title || tagData.value}" contenteditable="false" class="${this.settings.classNames.tag} ${tagData.class ? tagData.class : ''}" ${this.getAttributes(tagData)}>
                        <x class="${this.settings.classNames.tagX}"></x><div><span class="${this.settings.classNames.tagText}">${tagData.value}</span></div></tag>`
                },
                dropdownItem(item) {
                    return `<div ${this.getAttributes(item)} class="${this.settings.classNames.dropdownItem} ${item.class ? item.class : ''}" tabindex="0" role="option">${item.mappedValue || item.value}</div>`
                },
            } : {},
        })
    }, { custom, ...options })

    for (const custom of [false, true]) {
        const templates = custom ? 'custom templates' : 'the default templates'

        test(`in addTags(), with ${templates}`, async ({ mount }) => {
            const t = await field(mount, { custom })

            await t.run((tagify, items) => { tagify.addTags(items) }, items)

            await t.expectTags(...values)
            await expectNoMarkup(t, t.scope)
            // only the attributes are left out, the data is kept
            expect(await t.run(tagify => tagify.getCleanValue())).toEqual(items)
        })

        test(`in a refused tag, and in the reason \`validate\` gives, with ${templates}`, async ({ mount }) => {
            const t = await field(mount, { custom, refuse: true, keepInvalidTags: true })
            const value = `h">${img}`

            await t.run((tagify, items) => { tagify.addTags(items) }, [...items, { value }])

            await expect(t.invalidTags).toHaveText([...values, value])
            await expectNoMarkup(t, t.scope)
            await expect(t.invalidTags.last()).toHaveAttribute('title', `${value} is refused`)
        })

        test(`in the saved value of the field, with ${templates}`, async ({ mount }) => {
            const t = await field(mount, { custom, value: JSON.stringify(items) })

            await t.expectTags(...values)
            await expectNoMarkup(t, t.scope)
        })

        test(`in the saved value of a mix-mode field, with ${templates}`, async ({ mount }) => {
            const t = await field(mount, { custom, mode: 'mix', pattern: '@', value: mixed })

            await t.expectTags(...values)
            await expectNoMarkup(t, t.scope)
        })

        test(`in a paste into a mix-mode field with \`pasteAsTags\`, with ${templates}`, async ({ mount }) => {
            const t = await field(mount, { custom, mode: 'mix', pattern: '@', pasteAsTags: true })

            await t.paste(mixed)

            await t.expectTags(...values)
            await expectNoMarkup(t, t.scope)
        })

        test(`in the suggestions, with ${templates}`, async ({ mount }) => {
            const t = await field(mount, { custom, whitelist: items, dropdown: { enabled: 0 } })

            await t.input.click()
            await t.listReady()

            await expect(t.suggestions).toHaveText(values)
            await expectNoMarkup(t, t.dropdown)
        })
    }

    // each row: what is special about the item, its value, and what `mapValueTo` gives
    const texts = [
        ['a value that is an array', [img], item => item.value],
        ['a `mapValueTo` function that gives nothing', img, () => undefined],
    ]

    for (const [special, value, mapValueTo] of texts)
        test(`in the text of a suggestion, with ${special}`, async ({ mount }) => {
            const t = await mount('<input>', (el, [value, mapValueTo]) => new Tagify(el, {
                whitelist: [{ value }],
                dropdown: { enabled: 0, mapValueTo: new Function(`return (${mapValueTo})`)() },
            }), [value, mapValueTo.toString()])

            await t.input.click()
            await t.listReady()

            await expect(t.suggestions).toHaveText([img])
            await expectNoMarkup(t, t.dropdown)

            // highlights it, which looks for a text to complete
            await t.suggestions.hover()
            await expect(t.suggestions).toHaveClass(/tagify__dropdown__item--active/)
        })

    test('a saved value with a `__proto__` key changes no other object of the page', async ({ mount, page }) => {
        const t = await field(mount, { value: '[{"value":"a","__proto__":{"polluted":1},"b":{"__proto__":{"polluted":1}}}]' })

        await t.expectTags('a')
        expect(await page.evaluate(() => ({}).polluted)).toBeUndefined()
    })
})

test('a tag and a suggestion can have a property named "hasOwnProperty"', async ({ mount }) => {
    const t = await mount('<input>', el => {
        el.value = '[{"value":"a","hasOwnProperty":1}]'

        return new Tagify(el, { whitelist: [{ value: 'b', hasOwnProperty: 1, nested: { hasOwnProperty: 1 } }], dropdown: { enabled: 0 } })
    })

    await t.expectTags('a')
    await expect(t.tags).toHaveAttribute('hasownproperty', '1')

    await t.input.click()
    await t.listReady()
    await t.suggestion('b').click()

    await t.expectTags('a', 'b')
})

test('the reason of a refused tag is right in a `tag` template that leaves the title to `getAttributes()`', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, {
        keepInvalidTags: true,
        validate: () => "can't be used",
        templates: {
            tag(tagData) {
                return `<tag class="${this.settings.classNames.tag} ${tagData.class}" ${this.getAttributes(tagData)}><div><span class="${this.settings.classNames.tagText}">${tagData.value}</span></div></tag>`
            },
        },
    }))

    await t.run(tagify => { tagify.addTags('a') })

    await expect(t.invalidTags).toHaveAttribute('title', "can't be used")
})

test('a `dropdownItem` template can tell that `mapValueTo` gave nothing', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, {
        whitelist: [{ value: 17, name: 'Ann' }, { value: 18, name: 'Bob', nickname: 'B' }],
        dropdown: { enabled: 0, mapValueTo: item => item.nickname },
        templates: {
            dropdownItem(item) {
                return `<div ${this.getAttributes(item)} class="${this.settings.classNames.dropdownItem}" tabindex="0" role="option">${item.mappedValue || item.name}</div>`
            },
        },
    }))

    await t.input.click()
    await t.listReady()

    await expect(t.suggestions).toHaveText(['Ann', 'B'])
})

test.describe('the attributes of a tag', () => {
    test('#228 the properties of the tag data become attributes of the tag', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags([{ code: '1234', value: 'this is an example', title: 'this is other example', type: 'words' }]) })

        await t.expectTags('this is an example')
        await expect(t.tags).toHaveAttribute('value', 'this is an example')
        await expect(t.tags).toHaveAttribute('title', 'this is other example')
        await expect(t.tags).toHaveAttribute('code', '1234')
        await expect(t.tags).toHaveAttribute('type', 'words')
        await expect(t.tags).toHaveClass(/^\s*tagify__tag\s*$/)
        expect(await attributeNames(t.tags)).toEqual(['class', 'code', 'contenteditable', 'tabindex', 'title', 'type', 'value'])
    })

    test('#1567 a property becomes an attribute when its name can be one and does not start with "on"', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags([{ value: 'a', _id: 7, 'data-x': ['b', 'c'], 'aria-label': 'd', 'data.x': null, 'xml:lang': false, 'a b': 1, 'a=b': 1, 'a/b': 1, 'a>b': 1, online: true }]) })

        await t.expectTags('a')
        expect(await attributeNames(t.tags)).toEqual(['_id', 'aria-label', 'class', 'contenteditable', 'data-x', 'data.x', 'tabindex', 'title', 'value', 'xml:lang'])
        await expect(t.tags).toHaveAttribute('_id', '7')
        await expect(t.tags).toHaveAttribute('data-x', 'b,c')
        await expect(t.tags).toHaveAttribute('data.x', 'null')
        await expect(t.tags).toHaveAttribute('xml:lang', 'false')
    })

    test('#391 an apostrophe in the value is kept in the text and the title', async ({ mount }) => {
        const value = "It's time to go home"
        const t = await mount('<input>')

        await t.run((tagify, value) => { tagify.addTags(value) }, value)

        await t.expectTags(value)
        await expect(t.tags.locator(sel.tagText)).toHaveText(value)
        await expect(t.tags).toHaveAttribute('title', value)
        expect(await attributeNames(t.tags)).toEqual(['class', 'contenteditable', 'tabindex', 'title', 'value'])
    })

    test('the `value` attribute of a tag is its value, also with "&" and an apostrophe', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags(['a&b', "it's"]) })

        await t.expectTags('a&b', "it's")
        expect(await t.tags.evaluateAll(tags => tags.map(tag => tag.getAttribute('value')))).toEqual(['a&b', "it's"])
    })
})

test('with a `max-width` on the tags, the text of a long tag of several words stays on one line and is cut with an ellipsis', async ({ mount }) => {
    const t = await mount('<style>.tagify__tag { max-width: 60px }</style><input>')
    const long = 'a very long value that does not fit in sixty pixels'

    // the tag "a" is one line high: the long tag is compared with it
    await t.run((tagify, long) => { tagify.addTags(['a', long]) }, long)
    await t.expectTags('a', long)

    const [short, tag] = [await t.tag('a').boundingBox(), await t.tag(long).boundingBox()]

    // Firefox gives 60.000003
    expect(Math.round(tag.width)).toBeLessThanOrEqual(60)
    expect(Math.round(tag.height - short.height) || 0).toBe(0)
    expect(await t.tag(long).locator(sel.tagText).evaluate(text => ({
        textOverflow: getComputedStyle(text).textOverflow,
        cut: text.scrollWidth > text.clientWidth,
    }))).toEqual({ textOverflow: 'ellipsis', cut: true })
})

// each row: what the long value is made of, and the value
const longValues = [
    ['several words', 'a very long value of many words that does not fit in three hundred pixels'],
    ['one word', 'a_very_long_value_of_many_words_that_does_not_fit_in_three_hundred_pixels'],
]

for (const [madeOf, long] of longValues)
    test(`a field without a width of its own stays inside its container, and a long tag of ${madeOf} is cut with an ellipsis`, async ({ mount }) => {
        const t = await mount('<div style="width:300px"><input></div>')

        await t.run((tagify, long) => { tagify.addTags(long) }, long)
        await t.expectTags(long)

        // Firefox gives fractions of a pixel
        expect(Math.round((await t.scope.boundingBox()).width)).toBe(300)
        expect(await t.tag(long).locator(sel.tagText).evaluate(text => {
            const range = document.createRange()

            range.selectNodeContents(text.firstChild)

            // the lines are the different tops: Chromium gives a cut text two rectangles on one line
            return { textOverflow: getComputedStyle(text).textOverflow, cut: text.scrollWidth > text.clientWidth, lines: new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size }
        })).toEqual({ textOverflow: 'ellipsis', cut: true, lines: 1 })
    })

test('the `dir="rtl"` of the field makes the scope right to left', async ({ mount }) => {
    test.fail(true, 'the `dir` attribute of the field is not carried to the scope, whose `direction` stays `ltr`')

    const t = await mount('<div style="width:600px"><input dir="rtl" value="a"></div>')

    await t.expectTags('a')
    expect(await t.scope.evaluate(scope => getComputedStyle(scope).direction)).toBe('rtl')
})

test('#209 a suggestion with an apostrophe is one plain item, and clicking it adds it', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { whitelist: ["it's", 'b', 'c'], dropdown: { enabled: 0 } }))

    await t.input.click()
    await t.listReady()

    await expect(t.suggestions).toHaveCount(3)
    // all three have the same parent, and none holds an element
    expect(await t.suggestions.evaluateAll(items => ({
        parents: new Set(items.map(item => item.parentElement)).size,
        children: items.map(item => item.children.length),
    }))).toEqual({ parents: 1, children: [0, 0, 0] })
    await expect(t.suggestions.first()).toHaveAttribute('value', "it's")
    await expect(t.suggestions.first()).toHaveText("it's")

    await t.suggestions.first().click()

    await t.expectTags("it's")
})

test('#701 "&" in a suggestion is never shown escaped while the arrow keys move through the list', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { whitelist: ['Banking & Finance', 'Books'], dropdown: { enabled: 1, highlightFirst: false } }))

    await t.type('Ban')
    await t.listReady()

    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowDown', 'ArrowUp', 'ArrowDown']) {
        await t.press(key)

        await expect(t.suggestions).toHaveText(['Banking & Finance'])
        await expect(t.input).toHaveAttribute('data-suggest', 'king & Finance')
        await expect(t.input).not.toHaveAttribute('data-suggest', /amp;/)
    }

    await t.press('Enter')

    await t.expectTags('Banking & Finance')
})

test('#872 a ">" in a property of a suggestion adds no stray element to the list', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, {
        whitelist: [{ value: 'Item a', info: 'x' }, { value: 'Item b', info: 'a > b' }, { value: 'Item c', info: 'y' }],
        dropdown: { enabled: 0 },
    }))

    await t.input.focus()

    await expect(t.suggestions).toHaveText(['Item a', 'Item b', 'Item c'])
    await expect(t.suggestions.nth(1)).toHaveAttribute('info', 'a > b')
    expect(await t.dropdown.locator(sel.dropdownWrapper).evaluate((wrapper, [header, item]) =>
        [...wrapper.children].map(child => child.matches(header) ? 'header' : child.matches(item) ? 'item' : child.outerHTML),
    [sel.dropdownHeader, sel.dropdownItem])).toEqual(['header', 'item', 'item', 'item'])
})

test('#563 custom `classNames` replace the default ones everywhere', async ({ mount, page }) => {
    // the list counts as open for 100 ms after it closed, and ArrowDown does not open it during that time
    await page.clock.install()

    const t = await mount('<input>', el => new Tagify(el, {
        classNames: { namespace: 'my-tags', input: 'my-input', tag: 'my-tag', tagX: 'my-tag__x', tagText: 'my-tag__text', focus: 'my-focus', dropdown: 'my-dd', dropdownItem: 'my-dd__item' },
        whitelist: ['apple'],
        dropdown: { enabled: 0, highlightFirst: false },
    }))

    // the driver's locators are built from the default class names: these are built from the custom ones
    const scope = page.locator('tags.my-tags')
    const input = scope.locator('.my-input')
    const tag = scope.locator('.my-tag')
    const list = page.locator('.my-dd')

    await input.pressSequentially('a')
    await input.press('Enter')
    await t.expectTags('a')

    await page.clock.runFor(200)
    await input.press('ArrowDown')

    await expect(scope).toHaveClass(/(^|\s)my-focus(\s|$)/)
    await expect(tag).toHaveCount(1)
    await expect(tag.locator('.my-tag__text')).toHaveText('a')
    await expect(list.locator('.my-dd__item')).toHaveCount(1)

    const replaced = [sel.namespace, sel.input, sel.tag, sel.tagX, sel.tagText, sel.focus, sel.dropdown, sel.dropdownItem]

    expect(await page.evaluate(selector => document.querySelectorAll(selector).length, replaced.join(', '))).toBe(0)

    await tag.locator('.my-tag__x').dispatchEvent('click')

    await t.expectTags()
})

test('#726 custom `classNames.selectMode` and `classNames.mixMode` replace the default mode classes', async ({ mount }) => {
    const t = await mount('<input><textarea></textarea>', el => [
        new Tagify(el, { mode: 'select', classNames: { selectMode: 'my-select' } }),
        new Tagify(document.querySelector('textarea'), { mode: 'mix', classNames: { mixMode: 'my-mix' } }),
    ])

    await expect(t.scope).toHaveClass(/(^|\s)my-select(\s|$)/)
    await expect(t.scope).not.toHaveClass(/tagify--select/)
    await expect(t.other(1).scope).toHaveClass(/(^|\s)my-mix(\s|$)/)
    await expect(t.other(1).scope).not.toHaveClass(/tagify--mix/)
})

test.describe('#1807 every name in `classNames` may hold two classes', () => {
    // the default class of each name, and one more after two spaces: 'tagify__tag  extra-tag'. The first stays, so that the driver finds its elements
    const twoClasses = Object.fromEntries(Object.entries(sel).map(([name, selector]) => [name, `${selector.slice(1)}  extra-${name}`]))

    test('Tagify loads, and marks its states with both', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', (el, classNames) => new Tagify(el, { classNames, maxTags: 2, pattern: /^[a-z]$/ }), twoClasses)
        const hasBoth = (locator, name) => expect(locator).toHaveClass(new RegExp(`${twoClasses[name].replace('  ', '\\b.* ')}( |$)`))
        const hasNone = (locator, name) => expect(locator).not.toHaveClass(new RegExp(`extra-${name}|${sel[name].slice(1)}( |$)`))

        await hasBoth(t.tags.first(), 'tagNoAnimation')
        await hasBoth(t.scope, 'hasMaxTags')

        await t.input.focus()
        await hasBoth(t.scope, 'focus')
        await t.type('1')
        await hasBoth(t.input, 'inputInvalid')
        await t.press('Backspace')
        await hasNone(t.input, 'inputInvalid')

        for (const isOn of [true, undefined]) {
            await t.run((tagify, isOn) => { tagify.loading(isOn).tagLoading(tagify.getTagElms()[0], isOn) }, isOn)
            await (isOn ? hasBoth : hasNone)(t.scope, 'scopeLoading')
            await (isOn ? hasBoth : hasNone)(t.tags.first(), 'tagLoading')
        }

        expect(await t.run(tagify => { tagify.flashTag(tagify.getTagElms()[0]); return tagify.getTagElms()[0].className })).toContain('extra-tagFlash')
        await hasNone(t.tags.first(), 'tagFlash')

        await t.run(tagify => { tagify.toggleClass('extra-namespace', false) }) // the app may take away one of them
        await expect(t.scope).not.toHaveClass(/extra-namespace/)

        await t.run(tagify => { tagify.removeAllTags() })
        await hasBoth(t.scope, 'hasNoTags')
        await hasBoth(t.scope, 'empty')
    })

    // each row: the classes of an edited tag. A refused text has "ring red"
    for (const tagEditing of ['ring blue', 'ring']) test(`with "${tagEditing}" in \`tagEditing\`, a double click edits a tag, and a refused text is not saved`, async ({ mount, page }) => {
        // both states are on while a refused text is typed, and share "ring". A tag and its text share "flex"
        const t = await mount('<input value="a,b">', (el, classNames) => new Tagify(el, { classNames }), { ...twoClasses, tag: 'flex tagify__tag', tagText: 'flex tagify__tag-text', tagEditing, tagInvalid: 'ring red' })
        const tag = t.tags.first()

        await tag.locator(sel.tagText).dblclick()
        await expect(tag).toHaveClass(new RegExp(tagEditing))

        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('b')
        await expect(tag).toHaveClass(/red/)
        await page.keyboard.press('Enter') // refused, so the edit stays open, without the focus
        await expect(tag.locator(sel.tagText)).not.toBeFocused()
        await t.run(tagify => { tagify.editTag(tagify.getTagElms()[0]) }) // goes on with it
        await page.keyboard.type('c')
        await expect(tag).not.toHaveClass(/red/)
        await expect(tag).toHaveClass(/ring/)
        expect(await t.run(tagify => { tagify.updateValueByDOMTags(); return tagify.value.map(tag => tag.value) })).toEqual(['a', 'b'])

        await page.keyboard.press('Enter')
        await t.expectTags('bc', 'b')
        await expect(t.tags.first()).not.toHaveClass(/ring|blue|red/)
    })

    // each row: the element of the tag
    for (const nodeName of ['tag', 'x-tag']) test(`an edited <${nodeName}> loses the classes of the edit when the focus goes to its own field`, async ({ mount, page }) => {
        const t = await mount('<input value="a">', (el, [classNames, nodeName]) => new Tagify(el, {
            classNames,
            templates: {
                tag(data, { settings: { classNames } }) {
                    return `<${nodeName} contenteditable="false" class="${classNames.tag}"><span class="${classNames.tagText}">${data.value}</span><input class="own"></${nodeName}>`
                },
            },
        }), [{ ...twoClasses, tagEditing: 'ring blue', tagLoading: 'ring busy' }, nodeName])

        await t.tags.locator(sel.tagText).dblclick()
        await page.keyboard.type('b')
        await t.tags.locator('.own').click()

        await expect(t.tags).not.toHaveClass(/ring|blue/)
        await expect(t.tags.locator('.own')).toBeFocused()

        await t.run(tagify => { tagify.tagLoading(tagify.getTagElms()[0], true).tagLoading(tagify.getTagElms()[0], false) })
        await expect(t.tags).not.toHaveClass(/ring|busy/)
    })

    test('a refused tag stays refused when another state that shares a class with it ends', async ({ mount }) => {
        const t = await mount('<input value="a,a">', (el, classNames) => new Tagify(el, { classNames, keepInvalidTags: true }), { ...twoClasses, tagNotAllowed: 'ring red', tagLoading: 'ring busy' })

        await t.run(tagify => {
            const refused = tagify.getTagElms()[1]
            tagify.tagLoading(refused, true).tagLoading(refused, false)
            tagify.updateValueByDOMTags()
        })

        await expect(t.tags.last()).toHaveClass(/ring red/)
        expect(await t.run(tagify => tagify.value.length)).toBe(1)
    })

    test('the arrow keys and Enter choose a suggestion', async ({ mount, page }) => {
        // every suggestion has the class "rounded"
        const classNames = { ...twoClasses, dropdownItem: 'tagify__dropdown__item rounded', dropdownItemActive: 'rounded bg-blue' }
        const t = await mount('<input>', (el, classNames) => new Tagify(el, { classNames, whitelist: ['a1', 'a2', 'a3'], dropdown: { enabled: 1, highlightFirst: false, closeOnSelect: false } }), classNames)

        await t.type('a')
        await t.listReady()
        await expect(t.dropdown).not.toHaveClass(/dropdownInital/)
        await t.press('ArrowDown')
        await t.press('ArrowDown')
        await expect(t.dropdown.locator('.bg-blue')).toHaveText('a2')
        await expect(t.dropdown.locator('.rounded')).toHaveCount(3) // "a1", highlighted before, keeps its class
        await t.press('Enter')

        await t.expectTags('a2')
    })

    test('a tag on its way out is not saved again, and Backspace takes the tag before it', async ({ mount }) => {
        const t = await mount('<style>.tagify{ --tag-hide-transition:20s }</style><input value="a,b,c">', (el, classNames) => new Tagify(el, { classNames }), twoClasses)
        const values = () => t.run(tagify => tagify.value.map(tag => tag.value))

        await t.run(tagify => { tagify.removeTags('c') })
        await expect(t.scope.locator('.extra-tagHide')).toHaveCount(1)
        await t.run(tagify => { tagify.updateValueByDOMTags() }) // as after the edit of another tag
        expect(await values()).toEqual(['a', 'b'])

        expect(await t.run(tagify => tagify.getLastTag().textContent.trim())).toBe('b')
    })

    test('in mix mode a typed tag is added, and Backspace removes it', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]]</textarea>', (el, classNames) => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['b'], dropdown: { enabled: 1 }, classNames }), twoClasses)

        await t.caret({ after: 'a' })
        await page.keyboard.type(' @b')
        await t.listReady()
        await page.keyboard.press('Enter')
        await expect(t.tag('b')).toHaveClass(/extra-tagNoAnimation/)

        await t.caret({ after: 'b' })
        await page.keyboard.press('Backspace')

        await expect(t.tags).toHaveCount(1)
        expect(await t.events('remove')).toHaveLength(1)
    })
})

test('#1821 names in `classNames` that are not valid CSS selectors, such as those of Tailwind, work', async ({ mount, page }) => {
    // every name that Tagify looks for in the page. The default class comes second, so that the driver finds the elements
    const classNames = {
        namespace: 'lg:w-1/2 tagify',
        input: '2xl:p-4 tagify__input',
        tag: 'px-2.5 tagify__tag',
        tagText: "before:content-['\\201C'] tagify__tag-text",
        tagX: 'hover:bg-red-500 tagify__tag__removeBtn',
        dropdownItem: "before:content-['→'] tagify__dropdown__item",
        dropdownItemActive: '!bg-[#fff] tagify__dropdown__item--active',
    }
    const t = await mount('<input value="a,b">', (el, classNames) => new Tagify(el, { classNames, whitelist: ['x1', 'x2'], dropdown: { enabled: 1 } }), classNames)
    await t.expectTags('a', 'b')

    await t.tags.first().locator(sel.tagText).dblclick()
    await page.keyboard.type('c')
    await page.keyboard.press('Enter')
    await t.expectTags('ac', 'b')

    await t.tags.last().locator(sel.tagX).click()
    await t.expectTags('ac')

    await t.type('x')
    await t.listReady()
    await t.press('ArrowDown') // from "x1", which is highlighted when the list opens
    await t.press('Enter')
    await t.expectTags('ac', 'x2')
})

test.describe('`templates`', () => {
    test('#1050 `templates.tag` gets the instance as `this` and as its second argument', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            templates: {
                tag(tagData, second) {
                    window.tagCall = { self: this, second, count: arguments.length }

                    const { classNames } = second.settings

                    return `<tag title="${tagData.value}" contenteditable="false" class="${classNames.tag} custom-tag" ${this.getAttributes(tagData)}>
                        <x class="${classNames.tagX}" role="button" aria-label="remove tag"></x>
                        <div><span class="${classNames.tagText}">${tagData.value}</span></div>
                    </tag>`
                },
            },
        }))

        await t.run(tagify => { tagify.addTags('a') })

        await t.expectTags('a')
        await expect(t.tags).toHaveClass(/(^|\s)custom-tag(\s|$)/)
        expect(await t.run(tagify => {
            const { self, second, count } = window.tagCall

            return { thisIsTagify: self === tagify, secondIsTagify: second === tagify, hasSettings: 'settings' in second, count }
        })).toEqual({ thisIsTagify: true, secondIsTagify: true, hasSettings: true, count: 2 })
    })

    test('a custom `templates.tag` is used for initial, typed and edited tags', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, {
            templates: {
                tag(tagData) {
                    const _s = this.settings

                    return `<tag title="${tagData.title || tagData.value}" contenteditable='false' tabIndex="-1" class="${_s.classNames.tag} ${tagData.class || ''}" ${this.getAttributes(tagData)}>
                        <x title='' tabIndex="-1" class="${_s.classNames.tagX}" role='button' aria-label='remove tag'></x>
                        <div>
                            <em class="mark">#</em>
                            <span autocapitalize="false" autocorrect="off" spellcheck='false' class="${_s.classNames.tagText}">${tagData[_s.tagTextProp] || tagData.value}</span>
                        </div>
                    </tag>`
                },
            },
        }))

        const everyTagIsMarked = async count => {
            await expect(t.tags).toHaveCount(count)
            await expect(t.tags.locator('em.mark')).toHaveCount(count)
        }

        await t.type('b')
        await t.press('Enter')
        await t.expectTags('a', 'b')
        await everyTagIsMarked(2)

        await t.tag('b').locator(sel.tagText).dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')
        await t.expectTags('a', 'c')
        await everyTagIsMarked(2)

        await t.tag('a').locator(sel.tagX).click()
        await t.expectTags('c')
        await everyTagIsMarked(1)
    })

    test('a custom `templates.dropdownItem` is used, and the data of its items is kept in the tags', async ({ mount, page }) => {
        // the list counts as open for 100 ms after it closed, and ArrowDown does not open it during that time
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: [{ value: 'apple', color: 'red' }, { value: 'banana', color: 'yellow' }],
            dropdown: { enabled: 0 },
            templates: {
                dropdownItem(item) {
                    return `<div ${this.getAttributes(item)} class="${this.settings.classNames.dropdownItem} my-item" tabindex="0" role="option"><b>${item.color}</b> <span>${item.value}</span></div>`
                },
            },
        }))

        await t.input.click()
        await t.listReady()

        await expect(t.dropdown.locator('.my-item b')).toHaveText(['red', 'yellow'])

        await t.dropdown.locator('.my-item', { hasText: 'banana' }).click()
        await t.expectTags('banana')

        await page.clock.runFor(200)
        await t.press('ArrowDown')
        await t.listReady(2)
        await t.press('Enter')

        await t.expectTags('banana', 'apple')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'banana', color: 'yellow' }, { value: 'apple', color: 'red' }])
    })

    test('a custom `templates.wrapper` is used, and tags go between its own content and the input', async ({ mount }) => {
        const t = await mount('<input class="mine" value="a">', el => new Tagify(el, {
            templates: {
                wrapper(input, _s) {
                    return `<tags class="${_s.classNames.namespace} ${input.className}" data-custom="yes" tabIndex="-1"><i class="lead">Tags:</i>${this.settings.templates.input.call(this)}​</tags>`
                },
            },
        }))

        const children = () => t.scope.evaluate(scope => [...scope.children].map(child => child.tagName))

        await expect(t.scope).toHaveAttribute('data-custom', 'yes')
        await expect(t.scope.locator('i.lead')).toHaveCount(1)
        await t.expectTags('a')

        await t.type('b')
        await t.press('Enter')
        await t.expectTags('a', 'b')
        expect(await children()).toEqual(['I', 'TAG', 'TAG', 'SPAN'])

        await t.tag('a').locator(sel.tagX).click()
        await t.expectTags('b')
        expect(await children()).toEqual(['I', 'TAG', 'SPAN'])
    })

    test('a custom `templates.input` is used, and typing and Backspace work in it', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, {
            templates: {
                input() {
                    const _s = this.settings

                    return `<span contenteditable data-can-editable tabIndex="0" data-placeholder="​" aria-placeholder=""
                        class="${_s.classNames.input} my-input" data-custom="yes" role="textbox"
                        aria-label="${_s.a11y.inputAriaLabel}" aria-autocomplete="both" aria-multiline="false"></span>`
                },
            },
        }))

        await expect(t.input).toHaveClass(/(^|\s)my-input(\s|$)/)
        await expect(t.input).toHaveAttribute('data-custom', 'yes')

        await t.type('b')
        await t.press('Enter')
        await t.expectTags('a', 'b')

        await t.press('Backspace')
        await t.expectTags('a')
    })
})

test.describe('`templates.dropdownItemNoMatch`', () => {
    const noMatch = el => new Tagify(el, {
        whitelist: ['apple', 'banana'],
        dropdown: { enabled: 1 },
        templates: {
            dropdownItemNoMatch(data) {
                return `<div class="${this.settings.classNames.dropdownItem} no-match" value="noMatch" tabindex="0" role="option">No suggestion for: <strong>${data.value}</strong></div>`
            },
        },
    })

    test('is the one item of the list when nothing matches, and "dropdown:noMatch" fires', async ({ mount }) => {
        const t = await mount('<input>', noMatch)

        await t.type('zz')

        await expect(t.suggestions).toHaveText(['No suggestion for: zz'])
        await expect(t.suggestions).toHaveClass(/(^|\s)no-match(\s|$)/)
        // it fires for every typed character that matches nothing: "z", then "zz"
        expect(await t.events('dropdown:noMatch')).toContainEqual(expect.objectContaining({ type: 'dropdown:noMatch', value: 'zz' }))
    })

    test('is not shown when something matches', async ({ mount }) => {
        const t = await mount('<input>', noMatch)

        await t.type('ap')

        await expect(t.suggestions).toHaveText(['apple'])
        await expect(t.dropdown.locator('.no-match')).toHaveCount(0)
    })
})

test.describe('custom `templates.dropdown` and `templates.dropdownContent`', () => {
    const custom = el => new Tagify(el, {
        whitelist: ['apple', 'banana'],
        dropdown: { enabled: 0 },
        templates: {
            dropdown(settings) {
                const _sd = settings.dropdown

                return `<div class="${settings.classNames.dropdown} ${_sd.classname}" role="listbox" aria-labelledby="dropdown" dir="${_sd.RTL ? 'rtl' : ''}" data-custom="yes">
                    <div data-selector='tagify-suggestions-wrapper' class="${settings.classNames.dropdownWrapper}"></div>
                </div>`
            },
            dropdownContent(HTMLContent) {
                return `<section class="my-wrap">${HTMLContent}</section>`
            },
        },
    })

    for (const [how, choose] of [
        ['a click', t => t.suggestion('banana').click()],
        ['the keys', async t => { await t.press('ArrowDown'); await t.press('Enter') }],
    ])
        test(`are used, and ${how} on a suggestion adds it`, async ({ mount }) => {
            const t = await mount('<input>', custom)

            await t.input.click()
            await t.listReady()

            await expect(t.dropdown).toHaveAttribute('data-custom', 'yes')
            await expect(t.dropdown.locator('section.my-wrap ' + sel.dropdownItem)).toHaveText(['apple', 'banana'])

            await choose(t)

            await t.expectTags('banana')
        })
})

test.describe('parseTemplate()', () => {
    test('turns the markup that a function returns into an element', async ({ mount }) => {
        const t = await mount('<input>')

        expect(await t.run(tagify => {
            const element = tagify.parseTemplate(d => '<b>' + d.x + '</b>', [{ x: 1 }])

            return { tagName: element.tagName, text: element.textContent }
        })).toEqual({ tagName: 'B', text: '1' })
    })

    test('with the name of a template, gives a tag element that is not in the document', async ({ mount }) => {
        const t = await mount('<input>')

        expect(await t.run(tagify => {
            const element = tagify.parseTemplate('tag', [{ value: 'x' }, tagify])

            return {
                tagName: element.tagName,
                isTag: element.classList.contains('tagify__tag'),
                value: element.getAttribute('value'),
                text: element.textContent.trim(),
                inDocument: document.contains(element),
            }
        })).toEqual({ tagName: 'TAG', isTag: true, value: 'x', text: 'x', inDocument: false })
    })
})

test.describe('the default markup', () => {
    test('of the scope and the input', async ({ mount }) => {
        const t = await mount('<input>')

        expect(await t.scope.evaluate(scope => ({ tagName: scope.tagName, nextIsTheField: scope.nextElementSibling == window.tagify.DOM.originalInput })))
            .toEqual({ tagName: 'TAGS', nextIsTheField: true })
        await expect(t.scope).toHaveAttribute('tabindex', '-1')
        for (const name of ['tagify', 'tagify--noTags', 'tagify--empty'])
            await expect(t.scope).toHaveClass(new RegExp(`(^|\\s)${name}(\\s|$)`))

        expect(await t.input.evaluate(input => input.tagName)).toBe('SPAN')
        await expect(t.input).toHaveClass(/(^|\s)tagify__input(\s|$)/)
        await expect(t.input).toHaveAttribute('contenteditable')
        for (const [name, value] of [
            ['tabindex', '0'],
            ['role', 'textbox'],
            ['aria-label', 'Tags input field'],
            ['aria-autocomplete', 'both'],
            ['aria-multiline', 'false'],
            ['autocapitalize', 'false'],
            ['autocorrect', 'off'],
            ['aria-placeholder', ''],
            ['data-placeholder', '​'],
        ])
            await expect(t.input).toHaveAttribute(name, value)

        await expect(t.scope).toMatchAriaSnapshot(`
            - textbox "Tags input field"
        `)

        await t.run(tagify => { tagify.addTags(['a', 'b']) })
        await t.expectTags('a', 'b')

        await expect(t.scope).toMatchAriaSnapshot(`
            - button "remove tag": ×
            - text: a
            - button "remove tag": ×
            - text: b
            - textbox "Tags input field"
        `)
    })

    test('of a tag', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags('a') })
        await t.expectTags('a')

        const tag = t.tag('a')

        expect(await tag.evaluate(tag => tag.tagName)).toBe('TAG')
        for (const [name, value] of [['title', 'a'], ['value', 'a'], ['contenteditable', 'false'], ['tabindex', '-1']])
            await expect(tag).toHaveAttribute(name, value)
        await expect(tag).toHaveClass(/^\s*tagify__tag\s*$/)

        expect(await tag.evaluate(tag => [...tag.children].map(child => child.tagName))).toEqual(['X', 'DIV'])

        const x = tag.locator('> x')

        await expect(x).toHaveClass(/^\s*tagify__tag__removeBtn\s*$/)
        for (const [name, value] of [['role', 'button'], ['aria-label', 'remove tag'], ['tabindex', '-1'], ['title', '']])
            await expect(x).toHaveAttribute(name, value)

        expect(await tag.locator('> div').evaluate(div => [...div.children].map(child => child.tagName + '.' + child.className))).toEqual(['SPAN.tagify__tag-text'])

        const text = tag.locator('> div > span')

        for (const [name, value] of [['autocapitalize', 'false'], ['autocorrect', 'off'], ['spellcheck', 'false']])
            await expect(text).toHaveAttribute(name, value)
    })

    test('of the suggestions list', async ({ mount }) => {
        // attribute assertions only: an aria snapshot of the list crashes the page in Playwright's Firefox
        const t = await mount('<input>', el => new Tagify(el, { whitelist: [{ value: 'apple', id: 7 }, 'banana'], dropdown: { enabled: 0 } }))

        await t.input.click()
        await t.listReady()

        expect(await t.dropdown.evaluate(list => list.parentElement == document.body)).toBe(true)
        await expect(t.dropdown).toHaveAttribute('role', 'listbox')

        const [first, second] = [t.suggestions.nth(0), t.suggestions.nth(1)]

        for (const [name, value] of [['role', 'option'], ['tabindex', '0'], ['value', 'apple'], ['id', '7'], ['aria-selected', 'true']])
            await expect(first).toHaveAttribute(name, value)
        await expect(first).toHaveClass(/(^|\s)tagify__dropdown__item(\s|$)/)
        await expect(first).toHaveClass(/(^|\s)tagify__dropdown__item--active(\s|$)/)
        await expect(second).not.toHaveAttribute('aria-selected')
        await expect(t.scope).toHaveAttribute('aria-expanded', 'true')
    })
})

test.describe('the placeholder', () => {
    test('#1476 with `userInput: false`, the placeholder is shown and the input keeps its size', async ({ mount }) => {
        const t = await mount('<input placeholder="Pick one">', el => new Tagify(el, { userInput: false }))

        await expect(t.input).toHaveAttribute('data-placeholder', 'Pick one')

        const box = await t.input.boundingBox()

        expect(box.height).toBeGreaterThanOrEqual(27)
        expect(box.width).toBeGreaterThan(40)
        expect(await t.input.evaluate(input => getComputedStyle(input, '::before').content)).toBe('"Pick one"')
    })

    test('#150 without a placeholder, the empty field is as high as one with a tag', async ({ mount }) => {
        const t = await mount('<input><input value="a">', () => [...document.querySelectorAll('input')].map(input => new Tagify(input)))

        await expect(t.input).toHaveAttribute('data-placeholder', '​')
        await expect(t.input).toHaveAttribute('aria-placeholder', '')
        await t.other(1).expectTags('a')

        const [empty, withTag] = [await t.scope.boundingBox(), await t.other(1).scope.boundingBox()]

        expect(empty.height).toBeCloseTo(withTag.height, 1)
    })

    // each row: the field, and the placeholder Tagify's input shows with `placeholder: 'Type here'`
    const cases = [
        ['<input>', 'Type here'],
        ['<input placeholder="From attr">', 'From attr'],
    ]

    for (const [html, placeholder] of cases)
        test(`#322 the setting "placeholder" with the field ${html} gives the input the placeholder "${placeholder}"`, async ({ mount }) => {
            const t = await mount(html, el => new Tagify(el, { placeholder: 'Type here' }))

            await expect(t.input).toHaveAttribute('data-placeholder', placeholder)
            await expect(t.input).toHaveAttribute('aria-placeholder', placeholder)
        })
})

test('#48 the scope takes the classes of the field, and the field is moved out of sight', async ({ mount }) => {
    const t = await mount('<input class="form-control foo" value="a">')

    for (const name of ['tagify', 'form-control', 'foo'])
        await expect(t.scope).toHaveClass(new RegExp(`(^|\\s)${name}(\\s|$)`))

    const field = await t.original.evaluate(field => ({
        display: getComputedStyle(field).display,
        position: getComputedStyle(field).position,
        right: field.getBoundingClientRect().right,
    }))

    expect(field.display).not.toBe('none')
    expect(field.position).toBe('absolute')
    expect(field.right).toBeLessThan(0)
    await expect(t.original).not.toBeInViewport()
})

test('#1386 the input has no `spellcheck` attribute', async ({ mount }) => {
    const t = await mount('<input>')

    await expect(t.input).not.toHaveAttribute('spellcheck')
})

test('#1353 the input and the text of a tag turn off autocapitalize and autocorrect', async ({ mount }) => {
    const t = await mount('<input value="a">')

    await t.expectTags('a')
    await expect(t.input).toHaveAttribute('autocapitalize', 'false')
    await expect(t.input).toHaveAttribute('autocorrect', 'off')

    const text = t.tag('a').locator(sel.tagText)

    for (const [name, value] of [['autocapitalize', 'false'], ['autocorrect', 'off'], ['spellcheck', 'false']])
        await expect(text).toHaveAttribute(name, value)
})

test('#1004 the scope of a select field has `spellcheck="false"`, and that of another field none', async ({ mount }) => {
    const t = await mount('<input><input>', () => {
        const [select, other] = document.querySelectorAll('input')

        return [new Tagify(select, { mode: 'select', whitelist: ['a', 'b'] }), new Tagify(other)]
    })

    await expect(t.scope).toHaveAttribute('spellcheck', 'false')
    await expect(t.other(1).scope).not.toHaveAttribute('spellcheck')
})

test('with `dropdown.RTL`, the field and the list are laid out right to left', async ({ mount, page }) => {
    const t = await mount('<div dir="rtl" style="width:600px"><input value="a"></div>', el => new Tagify(el, { whitelist: ['apple', 'banana'], dropdown: { enabled: 0, RTL: true } }))

    expect(await t.scope.evaluate(scope => getComputedStyle(scope).direction)).toBe('rtl')
    await t.expectTags('a')
    expect((await t.tag('a').boundingBox()).x).toBeGreaterThan((await t.input.boundingBox()).x)

    await t.input.click()
    await t.listReady()

    await expect(t.dropdown).toHaveAttribute('dir', 'rtl')
    // the list is placed after it shows
    await expect.poll(() => page.evaluate(() => {
        const [scope, list] = [window.tagify.DOM.scope, window.tagify.DOM.dropdown].map(element => element.getBoundingClientRect())

        // "|| 0": Math.round() gives -0 for a small negative difference, and toEqual() tells -0 from 0
        return [Math.round(list.left - scope.left) || 0, Math.round(list.right - scope.right) || 0]
    })).toEqual([0, 0])
})
