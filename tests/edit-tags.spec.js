import { test, expect, sel, UNDO, REDO } from './support/fixtures'

const FIELD = '<input value="a,b">'

// the "edit:…" events Tagify fired, by name
const editEvents = async t => (await t.events()).map(event => event.type).filter(type => type.startsWith('edit:') && type != 'edit:keydown' && type != 'edit:input')

// the tags that are in edit mode
const editing = t => t.scope.locator(sel.tagEditing)

// matches a `class` attribute that has the class of the selector `selector`, e.g. hasClass(sel.tagEditing)
const hasClass = selector => new RegExp(`(^|\\s)${selector.slice(1)}(\\s|$)`)

// double-clicks a tag and replaces its text. The keys go to the page: the focus is in the tag, not in Tagify's input
async function retype(t, tagText, newText) {
    await t.tag(tagText).dblclick()
    await t.page.keyboard.press('ControlOrMeta+a')
    await t.page.keyboard.type(newText)
}

test('an edit confirmed with Enter saves the text and fires "edit:beforeUpdate" and "edit:updated" once each', async ({ mount, page }) => {
    const t = await mount(FIELD)

    await retype(t, 'b', 'c')
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'c')
    expect(await editEvents(t)).toEqual(['edit:start', 'edit:beforeUpdate', 'edit:updated'])
    expect(await t.changes()).toHaveLength(1)
})

// Firefox kept the tag in edit mode, with the old value saved, until the focus left it
for (const key of ['Enter', 'Tab']) {
    test(`#1620 in a shadow root, ${key} ends the edit of a tag and saves its text`, async ({ mount, page }) => {
        const t = await mount('<div id="host"></div>', () => {
            const root = document.querySelector('#host').attachShadow({ mode: 'open' }),
                input = document.createElement('input')

            input.value = 'a,b'
            // the styles of the page do not reach into a shadow root
            root.append(document.querySelector('link[rel=stylesheet]').cloneNode(), input)

            return new Tagify(input)
        })

        await retype(t, 'b', 'c')
        await page.keyboard.press(key)

        await t.expectTags('a', 'c')
        await expect(editing(t)).toHaveCount(0)
        expect(await editEvents(t)).toEqual(['edit:start', 'edit:beforeUpdate', 'edit:updated'])
    })
}

test('#289 #155 an edit confirmed with Enter gives both update events the new value and the index of the tag', async ({ mount, page }) => {
    const t = await mount('<input value="tag1,tag2">', el => {
        const tagify = new Tagify(el)

        window.updates = []
        tagify.on('edit:beforeUpdate edit:updated', ({ type, detail }) => window.updates.push({ type, value: detail.data.value, index: detail.index }))

        return tagify
    })

    await retype(t, 'tag2', 'second')
    await page.keyboard.press('Enter')

    await t.expectTags('tag1', 'second')
    expect(await editEvents(t)).toEqual(['edit:start', 'edit:beforeUpdate', 'edit:updated'])
    expect(await page.evaluate(() => window.updates)).toEqual([
        { type: 'edit:beforeUpdate', value: 'second', index: 1 },
        { type: 'edit:updated', value: 'second', index: 1 },
    ])
    expect(await t.changes()).toEqual(['[{"value":"tag1"},{"value":"second"}]'])
})

test('an edit confirmed with Enter gives both update events the data from before the edit as `previousData`', async ({ mount, page }) => {
    const t = await mount('<input value="tag1,tag2">', el => {
        const tagify = new Tagify(el)

        window.updates = []
        tagify.on('edit:beforeUpdate edit:updated', ({ type, detail }) => window.updates.push({ type, previous: detail.previousData.value, value: detail.data.value }))

        return tagify
    })

    await retype(t, 'tag2', 'second')
    await page.keyboard.press('Enter')

    await t.expectTags('tag1', 'second')
    expect(await page.evaluate(() => window.updates)).toEqual([
        { type: 'edit:beforeUpdate', previous: 'tag2', value: 'second' },
        { type: 'edit:updated', previous: 'tag2', value: 'second' },
    ])
})

test('text pasted into a tag being edited is inserted as plain text at the caret', async ({ mount, page }) => {
    const t = await mount('<input value="a,b">')

    await t.tag('b').dblclick()
    await t.paste('XY', t.tag('b').locator(sel.tagText))
    await page.keyboard.press('Enter')

    await expect(editing(t)).toHaveCount(0)
    await t.expectTags('a', 'bXY')
})

// each row: where the caret is when the text is pasted, the tag, the keys that put the caret there, the pasted text, and
// the tag once `Z` is typed and Enter is pressed
for (const [where, tag, keys, pasted, saved] of [
    ['at the end', 'a', [], 'bold', 'aboldZ'],
    ['in the middle', 'ab', ['ArrowLeft'], 'X', 'aXZb'],
])
    test(`text pasted into a tag being edited, ${where}, leaves the caret after it`, async ({ mount, page }) => {
        const t = await mount(`<input value="${tag}">`)
        const text = t.tags.locator(sel.tagText)

        await t.tag(tag).dblclick()
        await expect(text).toBeFocused()
        for (const key of keys) await page.keyboard.press(key)
        await t.paste(pasted, text)
        await page.keyboard.type('Z')
        await page.keyboard.press('Enter')

        await t.expectTags(saved)
    })

test('text pasted into a tag being edited leaves the caret after it, also when the template puts an element before the text', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, {
        templates: {
            tag(tagData) {
                return `<tag class="${this.settings.classNames.tag}" ${this.getAttributes(tagData)}><x class="${this.settings.classNames.tagX}"></x>
                    <div><span class="${this.settings.classNames.tagText}"><i>*</i>${tagData.value}</span></div></tag>`
            },
        },
    }))
    const text = t.tags.locator(sel.tagText)

    await t.tags.dblclick()
    await expect(text).toBeFocused()
    await t.paste('bold', text)
    await page.keyboard.type('Z')
    await page.keyboard.press('Enter')

    await expect(editing(t)).toHaveCount(0)
    expect(await t.settled(tagify => tagify.value.map(tag => tag.value))).toEqual(['aboldZ'])
})

test('an edit ended by a click outside saves the text and fires "edit:beforeUpdate", "edit:updated" and "change" once each', async ({ mount, page }) => {
    const t = await mount('<input value="a,b"><button>outside</button>')

    await retype(t, 'b', 'c')
    await page.getByRole('button', { name: 'outside' }).click()

    await t.expectTags('a', 'c')
    await expect(editing(t)).toHaveCount(0)
    expect(await t.events('edit:beforeUpdate')).toHaveLength(1)
    expect(await t.events('edit:updated')).toHaveLength(1)
    expect(await t.changes()).toEqual(['[{"value":"a"},{"value":"c"}]'])
})

test('Escape restores the text and fires neither', async ({ mount, page }) => {
    const t = await mount(FIELD)

    await retype(t, 'b', 'c')
    await page.keyboard.press('Escape')

    await t.expectTags('a', 'b')
    await expect(editing(t)).toHaveCount(0)
    expect(await editEvents(t)).toEqual(['edit:start'])
    expect(await t.changes()).toEqual([])
})

// each row: the mode, the field with the tag `Ann`, and the root of the template. The other tests have `<tag>`, which the browser
// does not know. `<my-tag>` is a custom element that nobody registered
for (const [mode, html, root] of [
    [null, '<input value="Ann">', 'div'],
    ['select', '<input value="Ann">', 'span'],
    ['mix', '<textarea>[[Ann]] w</textarea>', 'my-tag'],
])
    test(`#1640 with a tag template whose root is a <${root}>, Escape, and Enter without a change, end the edit, in ${mode ?? 'normal'} mode`, async ({ mount, page }) => {
        const t = await mount(html, (el, [mode, root]) => new Tagify(el, { mode, templates: {
            tag(tagData) {
                const { tag, tagText } = this.settings.classNames
                return `<${root} class="${tag}" contenteditable="false"><div><span class="${tagText}">${tagData.value}</span></div></${root}>`
            },
        } }), [mode, root])

        // twice: the second edit starts on the element that the first one brought back
        for (const [text, key] of [['z', 'Escape'], ['y', 'Escape'], ['', 'Enter']]) {
            await t.tag('Ann').locator(sel.tagText).dblclick()
            await expect(editing(t)).toHaveCount(1)
            await page.keyboard.press('End')
            await page.keyboard.type(text)
            await expect(t.tag('Ann' + text)).toHaveCount(1)
            await page.keyboard.press(key)

            await expect(editing(t)).toHaveCount(0)
            await expect(t.tags).toHaveText(['Ann'])
        }

        expect(await t.settled(tagify => tagify.value.map(tag => tag.value))).toEqual(['Ann'])
        await expect(t.original).toHaveValue(/{"value":"Ann"}/)
    })

// each way: how the edit is confirmed
const confirmations = [
    ['Enter', page => page.keyboard.press('Enter')],
    ['a click outside', page => page.mouse.click(700, 500)],
    // the saved text is trimmed, so spaces around it are no change
    ['a space typed after the text, and Enter', async page => {
        await page.keyboard.press('End')
        await page.keyboard.type(' ')
        await page.keyboard.press('Enter')
    }],
]

for (const [confirmation, confirm] of confirmations)
    test(`an edit confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated", with ${confirmation}`, async ({ mount, page }) => {
        const t = await mount(FIELD)

        await t.tag('b').dblclick()
        await confirm(page)

        await t.expectTags('a', 'b')
        await expect(editing(t)).toHaveCount(0)
        expect(await editEvents(t)).toEqual(['edit:start'])
        expect(await t.changes()).toEqual([])
    })

// in a mix field, Enter leaves a space after the text of the edited tag before the edit ends
for (const [confirmation, confirm] of confirmations.slice(0, 2))
    test(`an edit of a tag in a mix field confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated", with ${confirmation}`, async ({ mount, page }) => {
        const t = await mount('<textarea>x [[{"value":"a"}]] y</textarea>', el => new Tagify(el, { mode: 'mix', pattern: '@' }))

        await t.tag('a').dblclick()
        await expect(editing(t)).toHaveCount(1)
        await confirm(page)

        await expect(editing(t)).toHaveCount(0)
        await expect(t.tag('a')).toHaveCount(1)
        await expect(t.original).toHaveValue(/^x \[\[\{"value":"a"\}\]\] y/)
        expect(await editEvents(t)).toEqual(['edit:start'])
    })

test('#1450 a double-click puts only that tag in edit mode, with the focus in its text', async ({ mount }) => {
    const t = await mount(FIELD)

    await t.tag('a').dblclick()

    await expect(t.tag('a')).toHaveClass(hasClass(sel.tagEditing))
    await expect(t.tag('a').locator(sel.tagText)).toHaveAttribute('contenteditable', 'plaintext-only')
    await expect(t.tag('a').locator(sel.tagText)).toBeFocused()
    await expect(t.tag('b')).not.toHaveClass(hasClass(sel.tagEditing))
    expect(await t.events('edit:start')).toHaveLength(1)
})

for (const editTags of [1, { clicks: 1 }])
    test(`#325 with \`editTags: ${JSON.stringify(editTags)}\` one click puts the tag in edit mode`, async ({ mount }) => {
        const t = await mount('<input value="a, b">', (el, editTags) => new Tagify(el, { editTags }), editTags)

        await t.tag('a').click()

        await expect(t.tag('a')).toHaveClass(hasClass(sel.tagEditing))
        await expect(t.tag('a').locator(sel.tagText)).toHaveAttribute('contenteditable', 'plaintext-only')
        await expect(t.tag('a').locator(sel.tagText)).toBeFocused()
        expect(await t.events('edit:start')).toHaveLength(1)
    })

test('#381 with `editTags: false` neither a double-click nor a click edits a tag', async ({ mount }) => {
    const t = await mount('<input value="a, b">', el => new Tagify(el, { editTags: false }))

    await t.tag('a').dblclick()
    await t.tag('a').click()

    await expect(editing(t)).toHaveCount(0)
    await expect(t.tags.locator(sel.tagText + '[contenteditable]')).toHaveCount(0)
    expect(await t.events('edit:start')).toEqual([])
})

test('with `tagTextProp`, the tooltip of a tag is its text, also while it is edited, unless its data has a `title`', async ({ mount, page }) => {
    const t = await mount('<input>', el => {
        el.value = JSON.stringify([{ value: '1', name: 'Ann' }, { value: '2', name: 'Bob', title: 'The boss' }])
        return new Tagify(el, { tagTextProp: 'name' })
    })

    await expect(t.tags.first()).toHaveAttribute('title', 'Ann')
    await expect(t.tags.last()).toHaveAttribute('title', 'The boss')

    await t.tags.first().dblclick()
    await expect(editing(t)).toHaveCount(1)
    await page.keyboard.press('End')
    await page.keyboard.type('a')
    await expect(t.tags.first()).toHaveAttribute('title', 'Anna')

    await page.keyboard.press('Enter')
    await expect(editing(t)).toHaveCount(0)
    await expect(t.tags.first()).toHaveAttribute('title', 'Anna')
})

// Ctrl+B makes no bold text in Playwright's Firefox, so there this passes without the fix too
for (const mode of [undefined, 'select'])
    test(`#1717 text typed after Ctrl+B in an edit is saved, in ${mode ?? 'normal'} mode`, async ({ mount, page }) => {
        const t = await mount('<input value="Ann">', (el, mode) => new Tagify(el, { mode, editTags: 1 }), mode)

        await t.tag('Ann').locator(sel.tagText).click()
        await expect(editing(t)).toHaveCount(1)
        await page.keyboard.press('End')
        await page.keyboard.press('ControlOrMeta+b')
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')

        await t.expectTags('Annx')
    })

test('a tag with `editable: false` cannot be edited, and the other tags still can', async ({ mount }) => {
    const t = await mount(`<input value='[{"value":"foo","editable":false},{"value":"bar"}]'>`)

    await t.tag('foo').dblclick()

    await expect(editing(t)).toHaveCount(0)
    expect(await t.events('edit:start')).toEqual([])

    await t.tag('bar').dblclick()

    await expect(t.tag('bar')).toHaveClass(hasClass(sel.tagEditing))
    expect(await t.events('edit:start')).toHaveLength(1)
})

test('with `editTags: { clicks: 3 }` one click edits nothing and a double-click edits the tag', async ({ mount }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { editTags: { clicks: 3 } }))

    await t.tag('a').click()

    await expect(editing(t)).toHaveCount(0)
    expect(await t.events('edit:start')).toEqual([])

    await t.tag('a').dblclick()

    await expect(t.tag('a')).toHaveClass(hasClass(sel.tagEditing))
    expect(await t.events('edit:start')).toHaveLength(1)
})

test('#288 a tag whose text is deleted while editing is removed', async ({ mount, page }) => {
    const t = await mount('<input value="123456">', el => new Tagify(el, { keepInvalidTags: false }))

    await t.tag('123456').dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Enter')

    await expect(t.tags).toHaveCount(0)
    await t.expectTags()
    await expect(t.original).toHaveValue('')
    expect(await t.events('remove')).toHaveLength(1)
    expect(await t.changes()).toEqual([''])
})

test('#691 a tag emptied while editing can be added again, and is not removed later as a duplicate', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input value="tag1,tag2">')

    await t.tag('tag2').dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Backspace')
    await t.input.click()

    await t.expectTags('tag1')
    expect(await t.events('remove')).toHaveLength(1)

    await t.type('tag2')
    await t.press('Enter')

    await t.expectTags('tag1', 'tag2')
    await page.clock.runFor(1500)

    await expect(t.tags).toHaveCount(2)
    await expect(t.invalidTags).toHaveCount(0)
    await t.expectTags('tag1', 'tag2')
})

test('#1035 an edit into a duplicate fires "invalid" and keeps the tag in edit mode', async ({ mount, page }) => {
    const t = await mount('<input value="test,tes">')

    await t.tag('tes').dblclick()
    await page.keyboard.type('T')
    await page.keyboard.press('Enter')

    expect(await t.events('invalid')).toEqual([expect.objectContaining({ data: expect.objectContaining({ value: 'tesT' }), message: 'already exists' })])
    await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagEditing))
    await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagInvalid))
    expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['test', 'tes'])
    expect(await t.events('edit:beforeUpdate', 'edit:updated')).toEqual([])
})

test('#161 with `editTags: { keepInvalid: false }` an edit into a duplicate fires "invalid" and restores the tag', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, { editTags: { keepInvalid: false } }))

    await retype(t, 'b', 'a')
    await page.keyboard.press('Enter')

    expect(await t.events('invalid')).toEqual([expect.objectContaining({ data: expect.objectContaining({ value: 'a' }), message: 'already exists' })])
    await t.expectTags('a', 'b')
    await expect(editing(t)).toHaveCount(0)
    await expect(t.scope.locator(sel.tagInvalid)).toHaveCount(0)
    await expect(t.invalidTags).toHaveCount(0)
})

test('an edit into a blacklisted value marks the tag while typing, stays in edit mode on Enter, and Escape restores it', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, { blacklist: ['bad'] }))

    await retype(t, 'b', 'bad')

    await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagInvalid))
    await expect(t.tags.nth(1)).toHaveAttribute('title', 'not allowed')

    await page.keyboard.press('Enter')

    expect(await t.events('invalid')).toEqual([expect.objectContaining({ data: expect.objectContaining({ value: 'bad' }), message: 'not allowed' })])
    await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagEditing))
    await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagInvalid))
    expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['a', 'b'])

    // after Enter the tag has lost the focus: Escape works only in its text
    await t.tags.nth(1).locator(sel.tagText).click()
    await page.keyboard.press('Escape')

    await t.expectTags('a', 'b')
    await expect(editing(t)).toHaveCount(0)
})

test('with `editTags: { keepInvalid: false }` an edit into a blacklisted value fires "invalid" and restores the tag', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, { blacklist: ['bad'], editTags: { keepInvalid: false } }))

    await retype(t, 'b', 'bad')
    await page.keyboard.press('Enter')

    expect(await t.events('invalid')).toEqual([expect.objectContaining({ data: expect.objectContaining({ value: 'bad' }), message: 'not allowed' })])
    await t.expectTags('a', 'b')
    await expect(editing(t)).toHaveCount(0)
})

test.describe('with `tagTextProp`, an edited text that is refused', () => {
    const names = (el, settings) => new Tagify(el, { tagTextProp: 'name', whitelist: [{ value: '1', name: 'Ann' }, { value: '2', name: 'Bob' }], ...settings })
    const ANN = `<input value='[{"value":"1","name":"Ann"}]'>`

    // the names in `tagify.value`, and those the original field submits
    const saved = t => t.run(tagify => [tagify.value, JSON.parse(tagify.DOM.originalInput.value || '[]')].map(tags => tags.map(tag => `${tag.value} ${tag.name}`)))

    // each row: the settings that refuse "Annz", and the reason `invalid` gives
    for (const [settings, message] of [
        [{ blacklist: ['Annz'] }, 'not allowed'],
        [{ pattern: '^(Ann|1)$' }, 'pattern mismatch'],
        [{ enforceWhitelist: true }, 'not allowed'],
    ])
        test(`#1624 fires "invalid", stays in edit mode, and leaves the tag in the value, with \`${Object.keys(settings)[0]}\``, async ({ mount, page }) => {
            const t = await mount(ANN, names, settings)

            await retype(t, 'Ann', 'Annz')
            await page.keyboard.press('Enter')

            await expect.poll(async () => (await t.events('invalid')).map(event => [event.data.name, event.message])).toEqual([['Annz', message]])
            expect(await saved(t)).toEqual([['1 Ann'], ['1 Ann']])
            await expect(editing(t)).toHaveText('Annz')
            expect(await t.events('edit:beforeUpdate', 'edit:updated')).toEqual([])
        })

    test('#1624 goes back with `editTags: { keepInvalid: false }`, and the next valid edit is saved', async ({ mount, page }) => {
        const t = await mount(ANN, names, { blacklist: ['Annz'], editTags: { keepInvalid: false } })

        await retype(t, 'Ann', 'Annz')
        await page.keyboard.press('Enter')

        await expect(t.tags).toHaveText(['Ann'])
        await expect(t.invalidTags).toHaveCount(0)
        expect(await t.events('invalid')).toHaveLength(1)
        expect(await saved(t)).toEqual([['1 Ann'], ['1 Ann']])

        await retype(t, 'Ann', 'Anna')
        await page.keyboard.press('Enter')

        await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '1', name: 'Anna' }])
    })

    test('#1624 is kept with its name by `keepInvalidTags`, and saved once it is no duplicate any more', async ({ mount, page }) => {
        const t = await mount(`<input value='[{"value":"1","name":"Ann","class":"vip"},{"value":"bob","name":"Robert"}]'>`, names, { blacklist: ['Annz'], keepInvalidTags: true, editTags: { keepInvalid: false } })

        // refused twice in a row
        await retype(t, 'Ann', 'Annz')
        await page.keyboard.press('Enter')
        await expect(t.invalidTags).toHaveText(['Annz'])
        await expect(t.invalidTags).toHaveClass(/vip/)
        await retype(t, 'Annz', 'bob')
        await page.keyboard.press('Enter')

        await expect(editing(t)).toHaveCount(0)
        await expect(t.invalidTags).toHaveText(['bob'])
        await expect(t.invalidTags).toHaveClass(/vip/)
        expect(await saved(t)).toEqual([['bob Robert'], ['bob Robert']])

        await t.run(tagify => { tagify.removeTags('bob') })

        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.tags).toHaveText(['bob'])
        expect(await saved(t)).toEqual([['1 bob'], ['1 bob']])
        expect(await t.run(tagify => '__preInvalidData' in tagify.value[0])).toBe(false)
    })

    // each row: the mode, and the initial value of its field
    for (const [mode, field] of [
        [undefined, `<input value='[{"value":"1","name":"Ann"},{"value":"2","name":"Bob"}]'>`],
        ['mix', '<textarea>[[{"value":"1","name":"Ann"}]] and [[{"value":"2","name":"Bob"}]]</textarea>'],
    ])
        test(`#1624 is not submitted while its edit stays open and another tag is edited, in ${mode || 'normal'} mode`, async ({ mount, page }) => {
            const t = await mount(field, names, { ...(mode && { mode }), blacklist: ['Annz', 'Annzz'] })

            // the caret is at the end of a tag that goes into edit mode
            await t.tag('Ann').dblclick()
            await page.keyboard.type('z')
            await page.keyboard.press('Enter')
            await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
            await expect(t.original).toHaveValue(/"Ann".*"Bob"/)
            await t.tag('Bob').dblclick()
            await page.keyboard.type('by')
            await page.keyboard.press('Enter')

            await expect.poll(() => t.run(tagify => tagify.value.map(tag => tag.name))).toEqual(['Ann', 'Bobby'])
            await expect(t.original).toHaveValue(/"Ann".*"Bobby"/)
            await expect(editing(t)).toHaveText('Annz')

            // and can still be corrected. Not tried in mix mode, where Enter also splits the text of the tag
            if (mode) return

            await editing(t).locator(sel.tagText).click()
            await page.keyboard.press('End')
            await page.keyboard.type('z')
            await page.keyboard.press('Enter')
            await expect.poll(async () => (await t.events('invalid')).length).toBe(2)
            await expect(t.original).toHaveValue(/"Ann".*"Bobby"/)

            await editing(t).locator(sel.tagText).click()
            await page.keyboard.press('End')
            await page.keyboard.type('y')
            await page.keyboard.press('Enter')
            await expect(t.original).toHaveValue(/"Annzzy".*"Bobby"/)
            await expect(editing(t)).toHaveCount(0)
        })

    test('#1624 keeps the `class` of a tag that was refused when it was added too', async ({ mount, page }) => {
        const t = await mount('<input value=\'[{"value":"bad","class":"vip"}]\'>', el => new Tagify(el, { blacklist: ['bad', 'worse'], keepInvalidTags: true, editTags: { keepInvalid: false } }))

        await retype(t, 'bad', 'worse')
        await page.keyboard.press('Enter')

        await expect(editing(t)).toHaveCount(0)
        await expect(t.invalidTags).toHaveText(['worse'])
        await expect(t.invalidTags).toHaveClass(/vip/)
    })

    test('#1642 with `keepInvalidTags` a duplicate corrected by an edit keeps its `class` and `title`', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { keepInvalidTags: true }))

        await t.run(tagify => { tagify.addTags([{ value: 'a', class: 'vip', title: 'The boss' }]) })
        await t.invalidTags.dblclick()
        await page.keyboard.type('b')
        await page.keyboard.press('Enter')

        await expect(t.invalidTags).toHaveCount(0)
        await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a' }, { value: 'ab', class: 'vip', title: 'The boss' }])
    })

    test('#1642 is not saved when the duplicate it is typed in becomes valid: the tag is as before the edit', async ({ mount, page }) => {
        const t = await mount(ANN, names, { blacklist: ['Annz'], keepInvalidTags: true })

        await t.run(tagify => { tagify.addTags([{ value: '1', name: 'Ann' }]) })
        await t.invalidTags.dblclick()
        await page.keyboard.type('z')
        await expect(editing(t)).toHaveText('Annz')
        await t.run(tagify => { tagify.removeTags('1') })

        await expect(t.tags).toHaveText(['Ann'])
        await expect(t.invalidTags).toHaveCount(0)
        await expect(editing(t)).toHaveCount(0)
        expect(await saved(t)).toEqual([['1 Ann'], ['1 Ann']])
        expect(await t.run(tagify => tagify.state.editing)).toBe(false)
    })

    // each row: when the edit ends, the tags, which one is edited, and the keys pressed in it
    for (const [when, field, index, keys] of [
        ['after typing', 'a,b', 0, ['Backspace', 'b']],
        ['before typing', 'b,b', 1, []],
    ])
        test(`#1642 a duplicate whose edit \`replaceTag()\` ends ${when} stays refused, and is saved once it is no duplicate any more`, async ({ mount, page }) => {
            const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true }))

            await t.run((tagify, field) => { tagify.addTags(field) }, field)
            await t.tags.nth(index).dblclick()
            for (const key of keys) await page.keyboard.press(key)
            await t.run((tagify, index) => { tagify.replaceTag(tagify.getTagElms()[index]) }, index)

            await expect(editing(t)).toHaveCount(0)
            await expect(t.invalidTags).toHaveText(['b'])
            await t.run((tagify, index) => { tagify.removeTags(tagify.getTagElms()[1 - index]) }, index)

            await expect(t.tags).toHaveCount(1)
            await expect(t.invalidTags).toHaveCount(0)
            await t.expectTags('b')
        })

    // each row: the text typed in the input, which is refused, the settings, the text it is corrected to, and the tag in the field after that
    for (const [why, refused, settings, corrected, saved] of [
        ['blacklisted', 'foo', { blacklist: ['foo'] }, 'Cid', { name: 'Cid', value: 'Cid' }],
        ['not in the whitelist, and the new text is', 'foo', { enforceWhitelist: true }, 'Bob', { name: 'Bob', value: '2' }],
    ])
        test(`#1709 a typed tag that is ${why}, is allowed once its text is corrected, and the correction is its \`value\` too`, async ({ mount, page }) => {
            const t = await mount('<input>', names, { keepInvalidTags: true, dropdown: { enabled: false }, ...settings })

            await t.input.pressSequentially(refused)
            await page.keyboard.press('Enter')
            await expect(t.invalidTags).toHaveText([refused])

            await retype(t, refused, corrected)
            await page.keyboard.press('Enter')

            await expect(editing(t)).toHaveCount(0)
            await expect(t.invalidTags).toHaveCount(0)
            await expect(t.tags).toHaveText([corrected])
            expect(JSON.parse(await t.original.inputValue())).toEqual([saved])
        })

    test('#1709 a typed tag corrected to a whitelist item that is refused too, and then to another text, does not keep the `value` of that item', async ({ mount, page }) => {
        const t = await mount('<input>', names, { keepInvalidTags: true, blacklist: ['foo', 'Bob'], dropdown: { enabled: false }, editTags: { keepInvalid: false } })

        await t.input.pressSequentially('foo')
        await page.keyboard.press('Enter')
        for (const [text, corrected] of [['foo', 'Bob'], ['Bob', 'Cid']]) {
            await retype(t, text, corrected)
            await page.keyboard.press('Enter')
            await expect(editing(t)).toHaveCount(0)
        }

        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.original).toHaveValue('[{"name":"Cid","value":"Cid"}]')
    })

    test('#1709 a typed tag whose `value` is changed by `transformTag` can be corrected after a refused edit', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            tagTextProp: 'name', keepInvalidTags: true, blacklist: ['foo', 'bar'], editTags: { keepInvalid: false }, transformTag: tagData => { tagData.value = tagData.value.toLowerCase() },
        }))

        await t.input.pressSequentially('foo')
        await page.keyboard.press('Enter')
        for (const [text, corrected] of [['foo', 'Bar'], ['Bar', 'Cid']]) {
            await retype(t, text, corrected)
            await page.keyboard.press('Enter')
            await expect(editing(t)).toHaveCount(0)
        }

        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.original).toHaveValue('[{"name":"Cid","value":"cid"}]')
    })

    // each row: what the app refuses, the texts the refused "foo" is edited to, and the tag in the field after that
    for (const [when, refused, texts, saved] of [
        ['before the tag was ever allowed, the correction to another text does not keep the `value` of the whitelist item', 'Bob', ['Bob', 'Cid'], { name: 'Cid', value: 'Cid' }],
        ['after the tag was allowed, an edit keeps its `value`', 'later', ['bar', 'Bob', 'Bobby'], { name: 'Bobby', value: '2' }],
        ['and gives the tag an id, an edit keeps that id', 'id', ['bar', 'Dan'], { name: 'Dan', value: '17' }],
    ])
        test(`#1709 when the app refuses a tag ${when}`, async ({ mount, page }) => {
            const t = await mount('<input>', (el, refused) => {
                const tagify = new Tagify(el, {
                    tagTextProp: 'name', keepInvalidTags: true, blacklist: ['foo', 'bar'], whitelist: [{ value: '2', name: 'Bob' }], dropdown: { enabled: false }, editTags: { keepInvalid: false },
                })

                tagify.on('edit:beforeUpdate', ({ detail: { data } }) => { if (data.name == refused) data.__isValid = 'taken' })
                return tagify
            }, refused)

            await t.input.pressSequentially('foo')
            await page.keyboard.press('Enter')
            for (const text of texts) {
                await retype(t, await t.tags.innerText(), text)
                await page.keyboard.press('Enter')
                await expect(editing(t)).toHaveCount(0)

                // an answer of the server that comes after the edit
                if (text == { later: 'Bob', id: 'bar' }[refused])
                    await t.run((tagify, id) => {
                        const tagElm = tagify.getTagElms()[0]

                        tagify.replaceTag(tagElm, { ...tagElm.__tagifyTagData, ...id, __isValid: 'taken' })
                    }, refused == 'id' && { value: '17' })
            }

            await expect(t.invalidTags).toHaveCount(0)
            expect(JSON.parse(await t.original.inputValue())).toEqual([saved])
        })

    // each row: the tag, the texts it is edited to, and the tag in the field after that
    for (const [what, tag, texts, saved] of [
        ['an allowed tag', { value: 'Ann', name: 'Ann' }, ['Anna'], { value: 'Ann', name: 'Anna' }],
        ['a refused tag that shows another text', { value: '9', name: 'foo' }, ['Cid'], { value: '9', name: 'Cid' }],
        ['a refused tag without the text property', { value: '9' }, ['Cid'], { value: '9', name: 'Cid' }],
        ['an allowed tag, also after a refused edit to its `value`', { value: '9', name: 'Ann' }, ['9', 'Cid'], { value: '9', name: 'Cid' }],
    ])
        test(`#1709 an edit leaves the \`value\` of ${what} as it is`, async ({ mount, page }) => {
            const t = await mount(`<input value='${JSON.stringify([tag])}'>`, el => new Tagify(el, {
                tagTextProp: 'name', keepInvalidTags: true, editTags: { keepInvalid: false }, validate: ({ name }) => !!name && !['foo', '9'].includes(name),
            }))

            for (const text of texts) {
                await retype(t, await t.tags.innerText(), text)
                await page.keyboard.press('Enter')
                await expect(editing(t)).toHaveCount(0)
            }

            await expect(t.invalidTags).toHaveCount(0)
            expect(JSON.parse(await t.original.inputValue())).toEqual([saved])
        })

    test('#1624 is not looked for in a duplicate that was refused when it was added: it becomes valid by its `value`', async ({ mount }) => {
        const t = await mount('<input>', names, { keepInvalidTags: true, pattern: '^[0-9]$' })

        await t.run(tagify => { tagify.addTags([{ value: '1', name: 'Ann' }, { value: '1', name: 'Ann' }]) })
        await expect(t.invalidTags).toHaveCount(1)
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await expect(t.invalidTags).toHaveCount(0)
        expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['1'])
    })

    test('#1624 a `validate` that needs the `value` gets the whole tag, and the edit it allows is saved', async ({ mount, page }) => {
        const t = await mount(ANN, el => new Tagify(el, { tagTextProp: 'name', validate: tagData => tagData.value == '1' }))

        await retype(t, 'Ann', 'Anna')
        await page.keyboard.press('Enter')

        await expect(editing(t)).toHaveCount(0)
        await expect(t.invalidTags).toHaveCount(0)
        expect(await saved(t)).toEqual([['1 Anna'], ['1 Anna']])
    })

    test('#1624 an edit whose `value`, set by `transformTag`, is a duplicate is refused too', async ({ mount, page }) => {
        const t = await mount(`<input value='[{"value":"id-ann","name":"Ann"},{"value":"id-bob","name":"Bob"}]'>`, el =>
            new Tagify(el, { tagTextProp: 'name', transformTag: tagData => { tagData.value = 'id-' + tagData.name.toLowerCase() } }))

        await retype(t, 'Ann', 'Bob')
        await page.keyboard.press('Enter')

        await expect.poll(async () => (await t.events('invalid')).map(event => event.message)).toEqual(['already exists'])
        expect(await saved(t)).toEqual([['id-ann Ann', 'id-bob Bob'], ['id-ann Ann', 'id-bob Bob']])
    })
})

test.describe('with `tagTextProp`, a tag that lacks that property', () => {
    const ANN = `<input value='[{"value":"Ann","id":7}]'><button id="outside">outside</button>`
    const init = (el, settings) => new Tagify(el, { tagTextProp: 'name', ...settings })

    // each row: how the edit is confirmed, the field, and the field after it
    for (const [how, html, field] of [
        ['Enter', ANN, '[{"value":"Ann","id":7,"name":"Annx"}]'],
        ['a click outside', ANN, '[{"value":"Ann","id":7,"name":"Annx"}]'],
        ['Enter, in mix mode', '<textarea>[[{"value":"Ann","id":7}]]</textarea>', /\[\[{"value":"Ann","id":7,"name":"Annx"}\]\]/],
    ])
        test(`#1700 keeps the text of an edit confirmed with ${how}`, async ({ mount, page }) => {
            const t = await mount(html, init, how.endsWith('mix mode') ? { mode: 'mix' } : {})

            await t.tag('Ann').dblclick()
            await page.keyboard.type('x')
            how == 'a click outside' ? await page.locator('#outside').click() : await page.keyboard.press('Enter')

            await expect(t.original).toHaveValue(field)
            await expect(t.tags).toHaveText(['Annx'])
            expect(await editEvents(t)).toEqual(['edit:start', 'edit:beforeUpdate', 'edit:updated'])
        })

    // each row: what the tag shows, the field, and the template of its text
    for (const [what, field, label] of [
        ['its `value`', '[{"value":"Ann","id":7}]'],
        ['another property, by a custom template', '[{"value":"7","nick":"Ann"}]', 'nick'],
    ])
        test(`#1700 is left as it was when no text was changed, with a tag that shows ${what}`, async ({ mount, page }) => {
            const t = await mount(`<input value='${field}'>`, (el, label) => new Tagify(el, {
                tagTextProp: 'name',
                ...(label && { templates: { tag: data => `<tag class="tagify__tag"><div><span class="tagify__tag-text">${data[label]}</span></div></tag>` } }),
            }), label)

            await t.tag('Ann').dblclick()
            await page.keyboard.type('x')
            await page.keyboard.press('Backspace')
            await page.keyboard.press('Enter')

            await expect(editing(t)).toHaveCount(0)
            await expect(t.tags).toHaveText(['Ann'])
            expect(await editEvents(t)).toEqual(['edit:start'])
            await expect(t.original).toHaveValue(field)
        })

    test('#1700 keeps the text of an edit when the template of the tag is a <div>', async ({ mount, page }) => {
        const t = await mount(ANN, el => new Tagify(el, {
            tagTextProp: 'name',
            templates: { tag: data => `<div class="tagify__tag"><div><span class="tagify__tag-text">${data.name || data.value}</span></div></div>` },
        }))

        await t.tag('Ann').dblclick()
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')

        await expect(t.original).toHaveValue('[{"value":"Ann","id":7,"name":"Annx"}]')
    })

    test('#1700 stays when its `value` is 0 and its edit is refused', async ({ mount, page }) => {
        const t = await mount('<textarea>[[{"value":0}]]</textarea>', init, { mode: 'mix', blacklist: ['0x'], editTags: { clicks: 2, keepInvalid: false } })

        await t.tag('0').dblclick()
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')

        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await expect(editing(t)).toHaveCount(0)
        await expect(t.tags).toHaveText(['0'])
        await expect(t.original).toHaveValue(/\[\[{"value":0}\]\]/)
    })

    test('#1700 a refused edit with the default `tagTextProp` leaves the original field as it was', async ({ mount, page }) => {
        const t = await mount(ANN, init, { tagTextProp: 'value', blacklist: ['Annx'] })

        await t.tag('Ann').dblclick()
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')

        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        expect(await t.changes()).toEqual([])
        await expect(t.original).toHaveValue('[{"value":"Ann","id":7}]')
    })

    test('#1700 does not get a refused text, also when `replaceTag()` ends the edit', async ({ mount, page }) => {
        const t = await mount(ANN, init, { blacklist: ['Annx'] })

        await t.tag('Ann').dblclick()
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).map(event => event.data.name)).toEqual(['Annx'])
        await expect(editing(t)).toHaveText('Annx')
        expect(await t.run(tagify => 'name' in tagify.value[0])).toBe(false)
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0]) })

        await expect(t.tags).toHaveText(['Ann'])
        await expect(t.original).toHaveValue('[{"value":"Ann","id":7}]')
    })
})

test('#972 #839 #196 #1288 a tag can be edited when `maxTags` is reached', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, { maxTags: 2 }))

    await retype(t, 'b', 'c')
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'c')
    await expect(editing(t)).toHaveCount(0)
    await expect(t.invalidTags).toHaveCount(0)
    expect(await t.events('invalid')).toEqual([])
})

test('#1062 #221 #619 an edit that changes only the case is no duplicate', async ({ mount, page }) => {
    const t = await mount('<input value="css,html">')

    await retype(t, 'html', 'Html')
    await page.keyboard.press('Enter')

    await t.expectTags('css', 'Html')
    expect(await t.events('invalid')).toEqual([])
    await expect(t.scope.locator(sel.tagInvalid)).toHaveCount(0)
    await expect(t.invalidTags).toHaveCount(0)
    expect(await t.events('edit:updated')).toHaveLength(1)
})

test('#460 a character typed and deleted again while editing leaves the tag valid', async ({ mount, page }) => {
    const t = await mount('<input value="a, b">')

    await t.tag('a').dblclick()
    await page.keyboard.type('x')
    await page.keyboard.press('Backspace')

    await expect(t.tags.first().locator(sel.tagText)).toHaveText('a')
    await expect(t.tags.first()).not.toHaveClass(hasClass(sel.tagInvalid))
    await expect(t.tags.first()).toHaveAttribute('title', 'a')

    await page.keyboard.press('Enter')

    await t.expectTags('a', 'b')
    expect(await t.events('invalid')).toEqual([])
})

test('#746 an edit keeps the other properties of the tag', async ({ mount, page }) => {
    const t = await mount(`<input value='[{"value":"test1","id":1,"unit_id":19}]'>`)

    await t.tag('test1').dblclick()
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    const expected = [{ value: 'test1x', id: 1, unit_id: 19 }]

    await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual(expected)
    await expect.poll(async () => JSON.parse(await t.original.inputValue() || '[]')).toEqual(expected)
})

test('#232 `transformTag` applies to an edited tag', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { transformTag: d => { if (d.value[0] != '#') d.value = '#' + d.value } }))

    await t.expectTags('#a')

    await retype(t, '#a', 'foo')
    await page.keyboard.press('Enter')

    await t.expectTags('#foo')
})

test('#1019 an edit that `transformTag` makes valid leaves a valid tag', async ({ mount, page }) => {
    const t = await mount('<input value="123">', el => new Tagify(el, { keepInvalidTags: true, transformTag: d => { d.value = d.value.replace(/ +/g, '') } }))

    await retype(t, '123', '1 2 3')
    await page.keyboard.press('Enter')

    await expect(editing(t)).toHaveCount(0)
    await expect(t.tags).toHaveText(['123'])
    await expect(t.invalidTags).toHaveCount(0)
    expect(await t.events('invalid')).toEqual([])
    await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '123' }])
})

test('#1268 a suggestion chosen while editing goes through `transformTag`', async ({ mount, page }) => {
    const t = await mount('<input value="x">', el => new Tagify(el, {
        whitelist: ['banana', 'apple'],
        dropdown: { enabled: 1 },
        transformTag: d => { d.value = d.value.toUpperCase() },
    }))

    await t.expectTags('X')

    await retype(t, 'X', 'ban')
    await expect(t.suggestion('banana')).toBeVisible()
    await t.listReady()
    await t.suggestion('banana').click()

    await t.expectTags('BANANA')
    await expect(editing(t)).toHaveCount(0)
})

test('#1718 a suggestion chosen while editing replaces the tag, also when `transformTag` returns something', async ({ mount, page }) => {
    const t = await mount('<input value="x">', el => new Tagify(el, {
        whitelist: ['banana', 'apple'],
        dropdown: { enabled: 1 },
        transformTag: d => d.value = d.value.toUpperCase(),
    }))

    await retype(t, 'X', 'ban')
    await expect(t.suggestion('banana')).toBeVisible()
    await t.listReady()
    await t.suggestion('banana').click()

    await t.expectTags('BANANA')
    await expect(editing(t)).toHaveCount(0)
})

// chooses a suggestion with a click, or with the arrow keys and Enter
async function choose(t, text, how) {
    await expect(t.suggestion(text)).toBeVisible()
    await t.listReady()

    if (how == 'click') return t.suggestion(text).click()

    for (let i = 0; i < 5 && !hasClass(sel.dropdownItemActive).test(await t.suggestion(text).getAttribute('class')); i++) await t.page.keyboard.press('ArrowDown')
    await t.page.keyboard.press('Enter')
}

for (const how of ['click', 'Enter']) {
    test.describe(`a suggestion chosen with ${how} while editing`, () => {
        // each row: the mode, the initial value, the value of the field afterwards
        for (const [mode, value, saved] of [
            [null, 'a', '[{"value":"zzz, y"}]'],
            ['mix', 'hi [[{"value":"a"}]] bye', 'hi [[{"value":"zzz, y"}]] bye'],
            ['select', 'a', '[{"value":"zzz, y"}]'],
        ])
            test(`#1726 the item of \`dropdownItemNoMatch\` saves the typed text, ${mode || 'normal'} mode`, async ({ mount, page }) => {
                const t = await mount('<textarea></textarea>', (el, [mode, value]) => {
                    el.value = value
                    return new Tagify(el, {
                        mode,
                        whitelist: ['banana'],
                        dropdown: { enabled: 1 },
                        templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
                    })
                }, [mode, value])

                await (mode == 'select' ? t.tag('a').locator(sel.tagText).click() : t.tag('a').dblclick())
                // not with Ctrl+A in mix mode, where it selects the whole field
                await (mode == 'mix' ? page.keyboard.press('Backspace') : page.keyboard.press('ControlOrMeta+a'))
                await page.keyboard.type('zzz, y')
                await choose(t, 'No match', how)

                await expect(t.tags).toHaveText(['zzz, y'])
                await expect(editing(t)).toHaveCount(0)
                await expect.poll(async () => (await t.original.inputValue()).trim()).toBe(saved)
                expect(await t.events('remove', 'invalid')).toEqual([])
            })

        test('#1726 the item of `dropdownItemNoMatch` leaves the edit open when the typed text is refused', async ({ mount, page }) => {
            const t = await mount(FIELD, el => new Tagify(el, {
                whitelist: ['a', 'b', 'banana'],
                enforceWhitelist: true,
                dropdown: { enabled: 1 },
                templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
            }))

            await retype(t, 'b', 'zzz')
            await choose(t, 'No match', how)

            expect(await t.events('invalid')).toHaveLength(1)
            await expect(editing(t)).toHaveText('zzz')
            await page.keyboard.press('Escape')
            await t.expectTags('a', 'b')
        })

        test('#1727 is saved whole when it has a comma and nothing was typed', async ({ mount, page }) => {
            const t = await mount('<input value="abc">', el => new Tagify(el, { whitelist: ['New York, NY', 'abc'], enforceWhitelist: true, dropdown: { enabled: 0 } }))

            await t.tag('abc').dblclick()
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press('Backspace')
            await choose(t, 'New York, NY', how)

            await t.expectTags('New York, NY')
        })

        // each row: why it is refused, the settings, the tags, the refused suggestion, the saved values
        for (const [reason, settings, tags, pick, saved] of [
            ['`validate` refuses it', { refuse: 'bar' }, ['foo', 'abc'], 'bar', ['foo', 'abc']],
            ['`transformTag` makes it a duplicate', { prefix: '#' }, ['#foo', '#abc'], 'foo', ['#foo', '#abc']],
        ])
            test(`#1728 leaves the edit open when ${reason}`, async ({ mount, page }) => {
                const t = await mount('<input value="foo,abc">', (el, { refuse, prefix }) => new Tagify(el, {
                    whitelist: ['foo', 'bar'],
                    dropdown: { enabled: 1, includeSelectedTags: true },
                    validate: d => d.value != refuse || 'not allowed',
                    transformTag: d => { if (prefix && d.value[0] != prefix) d.value = prefix + d.value },
                }), settings)

                await retype(t, tags[1], pick.slice(0, 2))
                await choose(t, pick, how)

                expect(await t.events('invalid')).toHaveLength(1)
                expect(await t.events('edit:updated')).toEqual([])
                await expect(editing(t)).toHaveText(pick)
                await expect(editing(t)).toHaveClass(hasClass(sel.tagInvalid))
                await expect(editing(t)).toHaveAttribute('title', settings.refuse ? 'not allowed' : 'already exists')
                expect(await t.run(tagify => tagify.getCleanValue().map(d => d.value))).toEqual(saved)

                // the focus is still in the tag: typing corrects the text
                await page.keyboard.type('x')
                await expect(editing(t)).toHaveText(pick + 'x')
                await page.keyboard.press('Escape')
                await t.expectTags(...saved)
            })

        test('#1728 leaves the edit open when it is refused, in mix mode', async ({ mount, page }) => {
            const field = 'hi [[{"value":"abc"}]] bye'
            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, {
                mode: 'mix', whitelist: ['foo', 'bar'], dropdown: { enabled: 1 }, validate: d => d.value != 'bar' || 'not allowed',
            }))

            await t.tag('abc').dblclick()
            for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')
            await page.keyboard.type('ba')
            await choose(t, 'bar', how)

            expect(await t.events('invalid')).toHaveLength(1)
            await expect.poll(async () => (await t.original.inputValue()).trim()).toBe(field)

            await page.keyboard.type('x')
            await expect(editing(t)).toHaveText('barx')
            await page.keyboard.press('Escape')
            await expect(t.tags).toHaveText(['abc'])
            await expect.poll(async () => (await t.original.inputValue()).trim()).toBe(field)
        })

        test('#1728 is no duplicate of the edited tag itself', async ({ mount, page }) => {
            const t = await mount(FIELD, el => new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0, includeSelectedTags: true } }))

            await t.tag('b').dblclick()
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press('Backspace')
            await choose(t, 'b', how)

            await t.expectTags('a', 'b')
            await expect(editing(t)).toHaveCount(0)
            expect(await t.events('invalid')).toEqual([])
        })

        test('#1728 is dropped when it is refused, with `editTags.keepInvalid: false`', async ({ mount }) => {
            const t = await mount('<input value="foo,abc">', el => new Tagify(el, {
                whitelist: ['foo', 'bar'], dropdown: { enabled: 1 }, editTags: { keepInvalid: false }, validate: d => d.value != 'bar' || 'not allowed',
            }))

            await retype(t, 'abc', 'ba')
            await choose(t, 'bar', how)

            await t.expectTags('foo', 'abc')
            await expect(editing(t)).toHaveCount(0)
            expect(await t.events('invalid')).toHaveLength(1)
        })
    })
}

test('a suggestion chosen while editing is checked by its `value` alone, as for a new tag', async ({ mount }) => {
    const t = await mount('<input value=\'[{"value":1,"name":"Ann"}]\'>', el => new Tagify(el, {
        tagTextProp: 'name',
        pattern: /^\d+$/,
        whitelist: [{ value: 1, name: 'Ann' }, { value: 2, name: 'Bob' }],
        dropdown: { enabled: 1, searchKeys: ['name'], mapValueTo: 'name' },
    }))

    await retype(t, 'Ann', 'Bo')
    await choose(t, 'Bob', 'click')

    await expect(t.tags).toHaveText(['Bob'])
    expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '2', name: 'Bob' }])
})

test('#1728 a refused suggestion is not saved with the old `value` when the focus leaves the tag', async ({ mount, page }) => {
    const t = await mount('<input value=\'[{"value":"1","name":"Ann"}]\'><button>out</button>', el => new Tagify(el, {
        tagTextProp: 'name',
        blacklist: ['2'],
        whitelist: [{ value: '1', name: 'Ann' }, { value: '2', name: 'Bob' }],
        dropdown: { enabled: 1, searchKeys: ['name'], mapValueTo: 'name' },
    }))

    await retype(t, 'Ann', 'Bo')
    await choose(t, 'Bob', 'click')
    await expect(editing(t).locator(sel.tagText)).toBeFocused()
    await page.keyboard.press('Space') // a space at the end is no change
    await page.locator('button').click()

    expect(await t.events('invalid')).toHaveLength(2)
    await expect(editing(t)).toHaveText(/^Bob\s*$/)
    expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '1', name: 'Ann' }])
})

test('#1726 `selectOption()` called with the item of `dropdownItemNoMatch` ends the edit too', async ({ mount }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, {
        whitelist: ['banana'],
        dropdown: { enabled: 1, highlightFirst: false },
        templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
    }))

    await retype(t, 'a', 'zzz')
    await t.listReady()
    await t.run(tagify => { tagify.dropdown.selectOption(tagify.dropdown.getAllSuggestionsRefs()[0]) })

    await t.expectTags('zzz')
    await expect(editing(t)).toHaveCount(0)
})

test('#1726 in select mode the item of `dropdownItemNoMatch` keeps the other data of the value, as Enter does', async ({ mount, page }) => {
    const t = await mount('<input value=\'[{"value":"1","name":"Ann"}]\'>', el => new Tagify(el, {
        mode: 'select',
        tagTextProp: 'name',
        whitelist: [{ value: '1', name: 'Ann' }, { value: '2', name: 'Bob' }],
        dropdown: { enabled: 1, searchKeys: ['name'], mapValueTo: 'name' },
        templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
    }))

    await t.tag('Ann').locator(sel.tagText).click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('Anne')
    await choose(t, 'No match', 'click')

    await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '1', name: 'Anne' }])
})

test('#1726 in select mode the item of `dropdownItemNoMatch` keeps the typed text when the `suggestionClick` hook answers late', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, {
        mode: 'select',
        whitelist: ['banana'],
        dropdown: { enabled: 1 },
        templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
        hooks: { suggestionClick: () => new Promise(resolve => window.answer = resolve) },
    }))

    await t.tag('a').locator(sel.tagText).click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('zzz')
    await choose(t, 'No match', 'click')
    await t.expectTags('zzz')
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await t.expectTags('zzz')
})

test('#1728 a refused suggestion can be corrected when the focus never left the tag', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, { whitelist: ['bar'], dropdown: { enabled: 1 }, validate: d => d.value != 'bar' || 'not allowed' }))

    await retype(t, 'b', 'ba')
    await t.listReady()
    await t.run(tagify => { tagify.dropdown.selectOption(tagify.dropdown.getAllSuggestionsRefs()[0]) })
    await t.settled(() => 0)
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'barx')
    await expect(editing(t)).toHaveCount(0)
})

test('#1728 a refused suggestion fires `invalid` once when its listener focuses another field', async ({ mount }) => {
    const t = await mount(FIELD + '<input id="other">', el => new Tagify(el, {
        whitelist: ['bar'], dropdown: { enabled: 1 }, validate: d => d.value != 'bar' || 'not allowed',
        callbacks: { invalid: () => document.querySelector('#other').focus() },
    }))

    await retype(t, 'b', 'ba')
    await choose(t, 'bar', 'click')

    expect(await t.events('invalid')).toHaveLength(1)
})

test('#1728 a refused duplicate kept by `keepInvalidTags` becomes valid when the other tag is removed', async ({ mount }) => {
    const t = await mount('<input value=\'[{"value":"1","name":"Ann"},{"value":"2","name":"Bob"}]\'>', el => new Tagify(el, {
        tagTextProp: 'name',
        pattern: /^\d+$/, // for the ids: a suggestion is checked by its `value` alone, also later
        keepInvalidTags: true,
        editTags: { keepInvalid: false },
        whitelist: [{ value: '1', name: 'Ann' }, { value: '2', name: 'Bob' }],
        dropdown: { enabled: 1, includeSelectedTags: true, searchKeys: ['name'], mapValueTo: 'name' },
    }))

    await retype(t, 'Ann', 'Bo')
    await choose(t, 'Bob', 'click')
    await expect(t.invalidTags).toHaveText(['Bob'])
    await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[1]) })

    await expect(t.invalidTags).toHaveCount(0)
    await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '2', name: 'Bob' }])
})

test('a suggestion chosen while editing writes nothing into the whitelist, also with the value 0', async ({ mount, page }) => {
    const t = await mount('<input value="1">', el => new Tagify(el, { whitelist: [{ value: 0 }, { value: 1 }], dropdown: { enabled: 0 } }))

    await t.tag('1').dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Backspace')
    await choose(t, '0', 'click')

    await expect(t.tags).toHaveText(['0'])
    expect(await t.run(tagify => tagify.settings.whitelist)).toEqual([{ value: 0 }, { value: 1 }])
})

test('an edit that a listener of "edit:updated" starts after a suggestion was chosen ends when the focus leaves it', async ({ mount }) => {
    const t = await mount(FIELD, el => new Tagify(el, { whitelist: ['bar'], dropdown: { enabled: 1 } }))

    await t.run(tagify => { tagify.on('edit:updated', () => tagify.editTag(tagify.getTagElms()[0])) })
    await retype(t, 'b', 'ba')
    await choose(t, 'bar', 'click')

    await t.expectTags('a', 'bar')
    await expect(editing(t)).toHaveCount(0)
})

test('#1728 a number of the whitelist chosen while editing reaches `validate` as text, as for a new tag', async ({ mount }) => {
    const t = await mount(FIELD, el => new Tagify(el, { whitelist: [10, 200], dropdown: { enabled: 1 }, validate: d => d.value.trim().length <= 3 || 'too long' }))

    await retype(t, 'b', '2')
    await choose(t, '200', 'click')

    await t.expectTags('a', '200')
})

test('a suggestion chosen while editing leaves the edit as it was when `transformTag` throws', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        whitelist: ['bar'], dropdown: { enabled: 1 }, transformTag: d => { if (d.value == 'bar') throw Error('app') },
    }))

    await retype(t, 'b', 'ba')
    await choose(t, 'bar', 'click')

    // the click ends the edit with the typed text
    await t.expectTags('a', 'ba')
    await expect(editing(t)).toHaveCount(0)
})

test('#1728 a refused suggestion whose tag a listener removes leaves the focus in the input', async ({ mount }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        whitelist: ['bar'], dropdown: { enabled: 1 }, validate: d => d.value != 'bar' || 'not allowed',
        callbacks: { invalid: e => e.detail.tagify.removeTags(e.detail.tag) },
    }))

    await retype(t, 'b', 'ba')
    await choose(t, 'bar', 'click')

    await t.expectTags('a')
    await expect(t.input).toBeFocused()
})

test('#1726 the item of `dropdownItemNoMatch` chosen after the text was deleted leaves the focus in the input', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        whitelist: ['banana'],
        dropdown: { enabled: 1 },
        templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
        hooks: { beforeRemoveTag: () => new Promise(resolve => window.answer = resolve) },
    }))

    await retype(t, 'b', 'z')
    await expect(t.suggestion('No match')).toBeVisible()
    await page.keyboard.press('Backspace')
    await choose(t, 'No match', 'click')

    await expect(t.input).toBeFocused()
    await page.evaluate(() => window.answer())
    await t.expectTags('a')
    await expect(t.input).toBeFocused()
    expect(await t.events('edit:updated')).toHaveLength(1)
})

for (const data of [undefined, { value: 'x' }])
    test(`with \`maxTags\` reached, the text typed in the tag of \`addEmptyTag(${data ? '{ value }' : ''})\` is refused`, async ({ mount, page }) => {
        const t = await mount(FIELD, el => new Tagify(el, { maxTags: 2 }))

        await t.run((tagify, data) => { tagify.addEmptyTag(data) }, data)
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')

        expect(await t.events('invalid')).toHaveLength(1)

        // a second try is refused as well
        await editing(t).locator(sel.tagText).click()
        await page.keyboard.press('Enter')
        expect(await t.events('invalid')).toHaveLength(2)
        expect(await t.run(tagify => tagify.getCleanValue())).not.toContainEqual({ value: 'c' })
    })

// a `suggestionClick` hook that answers when the test calls `answer()`, or refuses with `answer(false)`
const lateHook = (el, settings) => new Tagify(el, {
    whitelist: ['banana'],
    dropdown: { enabled: 1 },
    ...settings,
    hooks: { suggestionClick: () => new Promise((resolve, reject) => window.answer = (ok = true) => ok ? resolve() : reject()) },
})

for (const how of ['click', 'Enter']) {
    for (const mode of [null, 'mix'])
        test(`#1740 a suggestion chosen with ${how} while editing replaces the tag when the \`suggestionClick\` hook answers late, ${mode || 'normal'} mode`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${mode ? 'hi [[{"value":"b"}]] bye' : 'b'}</textarea>`, lateHook, { mode })

            await t.tag('b').dblclick()
            await page.keyboard.press('Backspace')
            await page.keyboard.type('ban')
            await choose(t, 'banana', how)
            await expect(editing(t).locator(sel.tagText)).not.toBeFocused()
            expect(await t.events('edit:updated', 'invalid')).toEqual([])
            await page.evaluate(() => window.answer())

            await expect(t.tags).toHaveText(['banana'])
            await expect(editing(t)).toHaveCount(0)
            expect(await t.events('edit:updated')).toHaveLength(1)
            await expect.poll(async () => (await t.original.inputValue()).trim()).toBe(mode ? 'hi [[{"value":"banana"}]] bye' : '[{"value":"banana"}]')
            await expect(t.input).toBeFocused()
        })

    test(`#1740 a suggestion that a late \`suggestionClick\` hook refuses, chosen with ${how} while editing, saves the typed text`, async ({ mount, page }) => {
        const t = await mount(FIELD, lateHook)

        await retype(t, 'b', 'ban')
        await choose(t, 'banana', how)
        await expect(editing(t).locator(sel.tagText)).not.toBeFocused()
        await page.evaluate(() => window.answer(false))

        await t.expectTags('a', 'ban')
        await expect(editing(t)).toHaveCount(0)
    })
}

test('#1740 a suggestion chosen while editing leaves the focus in the field the user went on to before the `suggestionClick` hook answered', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook, { a11y: { focusableTags: true } })

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await page.locator('#other').click()
    await page.evaluate(() => window.answer())

    await t.expectTags('a', 'banana')
    await t.settled(() => 0)
    await expect(page.locator('#other')).toBeFocused()
})

test('#1740 a suggestion chosen while editing is for that tag, also when another one is edited before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook)

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await t.tag('a').dblclick()
    await page.evaluate(() => window.answer())
    await t.expectTags('a', 'banana')

    await page.keyboard.type('x')
    await page.keyboard.press('Enter')
    await t.expectTags('ax', 'banana')
})

test('#1740 a suggestion chosen while editing replaces the tag, also when text typed in the input changed the list before the `suggestionClick` hook answered', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook)

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await t.input.click()
    await page.keyboard.type('hey')
    await page.evaluate(() => window.answer())

    await t.expectTags('a', 'banana')
    await expect(t.input).toHaveText('hey')
})

test('#1740 a suggestion refused after a slow `suggestionClick` hook leaves the edit open, and another one can be chosen with the keyboard', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook, { whitelist: ['banana', 'bar'], blacklist: ['banana'] })

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await page.evaluate(() => window.answer())
    await expect(editing(t)).toHaveText('banana')
    await expect(editing(t).locator(sel.tagText)).toBeFocused()

    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('bar')
    await choose(t, 'bar', 'Enter')
    await page.evaluate(() => window.answer())
    await t.expectTags('a', 'bar')
})

test('#1740 a suggestion is not added when Escape ended the edit before the `suggestionClick` hook answered', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook)

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await editing(t).locator(sel.tagText).click()
    await page.keyboard.press('Escape')
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await t.expectTags('a', 'b')
    expect(await t.events('dropdown:select')).toEqual([])
})

for (const how of ['click', 'Enter'])
    test(`#1740 in select mode, a suggestion chosen with ${how} replaces the value once, when the \`suggestionClick\` hook answers late`, async ({ mount, page }) => {
        const t = await mount('<input value="b"><input id="other">', lateHook, { mode: 'select' })

        await t.tag('b').locator(sel.tagText).click()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('ban')
        await choose(t, 'banana', how)
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
        await t.tag('ban').locator(sel.tagText).click() // back in the text, and out again
        await page.locator('#other').click()
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'b' }])
        await page.evaluate(() => window.answer())

        await t.expectTags('banana')
        expect(await t.events('add', 'edit:updated')).toHaveLength(1)
        await expect(page.locator('#other')).toBeFocused()
    })

test('#1740 of two suggestions chosen while editing, the last one counts, whatever the `suggestionClick` hook answers for the first', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        whitelist: ['banana', 'bar'],
        dropdown: { enabled: 1, closeOnSelect: false },
        hooks: { suggestionClick: (e, { tagData }) => new Promise((resolve, reject) => { window[tagData.value] = { resolve, reject } }) },
    }))

    await retype(t, 'b', 'ba')
    await choose(t, 'banana', 'click')
    await t.suggestion('bar').click()
    await page.evaluate(() => window.banana.reject())
    await t.settled(() => 0)
    await page.evaluate(() => window.bar.resolve())

    await t.expectTags('a', 'bar')
})

test('#1740 text typed in mix mode stays at the caret when a late `suggestionClick` hook refuses the suggestion', async ({ mount, page }) => {
    const t = await mount('<textarea>[[{"value":"b"}]] hello</textarea>', lateHook, { mode: 'mix' })

    await t.tag('b').dblclick()
    await page.keyboard.press('Backspace')
    await page.keyboard.type('ban')
    await choose(t, 'banana', 'click')
    await expect(t.dropdown).toHaveCount(0)
    await t.caret('end')
    await page.keyboard.type('123')
    await t.settled(() => 0)
    await page.evaluate(() => window.answer(false))
    await expect(editing(t)).toHaveCount(0)
    await page.keyboard.type('456')

    await expect(t.original).toHaveValue(/^\u200B?\[\[\{"value":"ban"\}\]\] hello123456\s*$/)
})

test('#1740 after a late refusal by the `suggestionClick` hook, a suggestion chosen in the input makes a new tag', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook, { blacklist: ['ban'] })

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await t.input.click()
    await page.evaluate(() => window.answer(false))
    await expect.poll(() => t.events('invalid')).toHaveLength(1)
    await page.keyboard.type('bana')
    await choose(t, 'banana', 'click')
    await page.evaluate(() => window.answer())

    await expect.poll(() => t.run(tagify => tagify.getCleanValue().map(tag => tag.value))).toEqual(['a', 'b', 'banana'])
})

test('#1740 "blur" fires when the user leaves the field before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook)

    await retype(t, 'b', 'ban')
    const before = (await t.events('blur')).length
    await choose(t, 'banana', 'click')
    await page.locator('#other').click()
    await page.evaluate(() => window.answer())

    await t.expectTags('a', 'banana')
    expect((await t.events('blur')).length).toBeGreaterThan(before)
})

test('#1740 "blur" fires once when the user leaves the field, and the `suggestionClick` hook then refuses', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook)

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await page.locator('#other').click()
    const before = (await t.events('blur')).length
    await page.evaluate(() => window.answer(false))

    await t.expectTags('a', 'ban')
    expect(await t.events('blur')).toHaveLength(before)
})

test('#1740 the input gets the focus when a focusable box around the field took it before the `suggestionClick` hook answered', async ({ mount, page }) => {
    const t = await mount(`<div tabindex="-1" id="box">${FIELD}</div>`, lateHook)

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await page.locator('#box').evaluate(elm => elm.focus())
    await page.evaluate(() => window.answer())

    await t.expectTags('a', 'banana')
    await expect(t.input).toBeFocused()
})

test('the item of `dropdownItemNoMatch` adds nothing more when a listener of "dropdown:select" has added the typed text', async ({ mount, page }) => {
    const t = await mount('<input>', el => new Tagify(el, {
        whitelist: ['banana'], dropdown: { enabled: 1 },
        templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
        callbacks: { 'dropdown:select': e => e.detail.tagify.addTags([{ value: 'new ' + e.detail.tagify.state.inputText }], true) },
    }))

    await t.type('zzz')
    await choose(t, 'No match', 'click')

    await t.expectTags('new zzz')
})

test('#1740 a tag that is being removed does not come back when the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook)

    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await t.input.click()
    await t.run(async tagify => {
        tagify.DOM.scope.style.setProperty('--tag-hide-transition', '1s')
        await tagify.removeTags(tagify.getTagElms()[1])
        window.answer()
    })

    await t.expectTags('a')
    expect(await t.events('edit:updated')).toEqual([])
})

// each row: the dialog that the hook opens
for (const [title, isNative] of [['a native dialog', true], ["the app's own dialog", false]])
    for (const how of ['click', 'Enter'])
        test(`#1740 a suggestion chosen with ${how} while editing replaces the tag when the \`suggestionClick\` hook asks the user in ${title}`, async ({ mount, page }) => {
            const t = await mount(FIELD + `<${isNative ? 'dialog' : 'div hidden'} id="dialog"><button>OK</button></${isNative ? 'dialog' : 'div'}>`, (el, isNative) => new Tagify(el, {
                whitelist: ['banana'], dropdown: { enabled: 1 },
                hooks: { suggestionClick: () => new Promise(resolve => {
                    const dialog = document.querySelector('#dialog'), button = dialog.querySelector('button')
                    isNative ? dialog.showModal() : dialog.hidden = false
                    button.focus()
                    button.onclick = () => { resolve(); isNative ? dialog.close() : dialog.hidden = true }
                }) },
            }), isNative)

            await retype(t, 'b', 'ban')
            await choose(t, 'banana', how)
            await page.getByRole('button', { name: 'OK' }).click()

            await t.expectTags('a', 'banana')
            await expect(t.input).toBeFocused()
        })

for (const how of ['typed', 'pasted'])
    test(`#1740 text ${how} in the tag after a suggestion was chosen is saved, whatever the \`suggestionClick\` hook answers`, async ({ mount, page }) => {
        const t = await mount(FIELD, lateHook)

        await retype(t, 'b', 'ban')
        await choose(t, 'banana', 'click')
        await editing(t).locator(sel.tagText).click()
        await page.keyboard.press('ControlOrMeta+a')
        await (how == 'typed' ? page.keyboard.type('zzz') : t.paste('zzz', editing(t).locator(sel.tagText)))
        await page.keyboard.press('Enter')
        await t.expectTags('a', 'zzz')
        await page.evaluate(() => window.answer())
        await t.settled(() => 0)

        await t.expectTags('a', 'zzz')
    })

test('#1740 an edit that a listener starts when the late choice is saved ends when the focus leaves it', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook)

    await t.run(tagify => { tagify.on('edit:updated', () => window.started || (window.started = tagify.editTag(tagify.getTagElms()[0]))) })
    await retype(t, 'b', 'ban')
    await choose(t, 'banana', 'click')
    await t.input.click()
    await page.evaluate(() => window.answer())
    await expect(editing(t)).toHaveText('a')
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await t.expectTags('ax', 'banana')
})

test('#1740 no edit is left open when the choice makes another tag, opened for an edit meanwhile, valid', async ({ mount, page }) => {
    const t = await mount('<input value="foo">', lateHook, { keepInvalidTags: true })

    await t.run(tagify => { tagify.addTags('foo') })
    await expect(t.invalidTags).toHaveCount(1)
    await t.tags.first().dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('ban')
    await choose(t, 'banana', 'click')
    await t.tags.last().dblclick()
    await page.evaluate(() => window.answer())

    await t.expectTags('banana', 'foo')
    expect(await t.run(tagify => !!tagify.state.editing)).toBe(false)
})

// a suggestion for text typed in the input, chosen while a slow `suggestionClick` hook has yet to answer
const pickInInput = async (t, how, mode) => {
    await t.caret('end')
    await t.page.keyboard.type(mode == 'mix' ? '@ban' : 'ban')
    await choose(t, 'banana', how)
    await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false) // until then a blur adds no typed text
}

for (const how of ['click', 'Enter']) {
    // each row: the mode, the original value, and the value once the hook agreed, and then once the edit has ended
    for (const [mode, before, agreed, after] of [
        [null, 'a,b', ['a', 'b', 'banana'], ['ax', 'b', 'banana']],
        ['mix', '[[{"value":"a"}]] and [[{"value":"b"}]] hi ', ['a', 'b', 'banana'], ['ax', 'b', 'banana']],
    ])
        test(`#1762 a suggestion chosen in the input with ${how} is a new tag, also when another tag is edited before the \`suggestionClick\` hook answers, ${mode || 'normal'} mode`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${before}</textarea>`, lateHook, { mode, dropdown: { enabled: mode ? 1 : 0, position: 'text' } })
            const values = () => t.run(tagify => tagify.getCleanValue().map(tag => tag.value))

            await pickInInput(t, how, mode)
            await t.tag('a').dblclick()
            await page.keyboard.type('x')
            await page.evaluate(() => window.answer())

            await expect.poll(values).toEqual(agreed)
            await t.settled(() => 0)
            await expect(editing(t)).toHaveText('ax')
            await expect(editing(t).locator(sel.tagText)).toBeFocused()
            await page.keyboard.press('Enter')
            await expect.poll(values).toEqual(after)
            if (mode) await expect(t.original).toHaveValue(/^\u200B?\[\[\{"value":"ax"\}\]\] and \[\[\{"value":"b"\}\]\] hi \[\[\{"value":"banana","prefix":"@"\}\]\]\s*$/)
        })

    test(`#1762 the typed text is added when a late \`suggestionClick\` hook refuses the suggestion chosen for it with ${how}, and the edit of another tag goes on`, async ({ mount, page }) => {
        const t = await mount(FIELD, lateHook)

        await pickInInput(t, how)
        await t.tag('a').dblclick()
        await t.expectTags('a', 'b')
        await page.evaluate(() => window.answer(false))

        await t.expectTags('a', 'b', 'ban')
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')
        await t.expectTags('ax', 'b', 'ban')
    })
}

for (const [answer, added] of [[true, 'banana'], [false, 'ban']])
    test(`#1762 only \`${added}\` is added when the user leaves the field and a late \`suggestionClick\` hook then ${answer ? 'agrees' : 'refuses'}`, async ({ mount, page }) => {
        const t = await mount(FIELD + '<input id="other">', lateHook)

        await pickInInput(t, 'Enter')
        await page.locator('#other').click()
        await page.evaluate(answer => window.answer(answer), answer)

        await t.expectTags('a', 'b', added)
        await expect(t.input).toHaveText('')
    })

test('#1762 the typed text stays in the input when the user is back there before the `suggestionClick` hook refuses', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook)

    await pickInInput(t, 'Enter')
    await page.locator('#other').click()
    await t.input.click()
    await page.evaluate(() => window.answer(false))
    await t.settled(() => 0)

    await t.expectTags('a', 'b')
    await expect(t.input).toHaveText('ban')
    await page.locator('#other').click()
    await t.expectTags('a', 'b', 'ban')
})

test('#1762 a text that the user corrected before the `suggestionClick` hook refuses is added once, as corrected', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook)

    await pickInInput(t, 'Enter')
    await page.locator('#other').click()
    await t.caret('end')
    await page.keyboard.type('d')
    await page.locator('#other').click()
    await t.expectTags('a', 'b', 'band')
    await page.evaluate(() => window.answer(false))
    await t.settled(() => 0)

    await t.expectTags('a', 'b', 'band')
})

for (const mode of [null, 'mix'])
    test(`#1762 a suggestion chosen in the input is added when another tag was edited and saved before the \`suggestionClick\` hook answers, ${mode || 'normal'} mode`, async ({ mount, page }) => {
        const t = await mount(`<textarea>${mode ? '[[{"value":"a"}]] hi ' : 'a'}</textarea>`, lateHook, { mode })

        await pickInInput(t, 'click', mode)
        await t.tag('a').dblclick()
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')
        await expect(t.tag('ax')).toHaveCount(1)
        await page.evaluate(() => window.answer())

        await expect(t.tags).toHaveText(['ax', 'banana'])
        if (mode) await expect(t.original).toHaveValue(/ hi \[\[\{"value":"banana","prefix":"@"\}\]\]\s*$/)
    })

test('#1762 text typed after a suggestion was chosen is not lost when another tag is edited before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook, { addTagOnBlur: false })

    await pickInInput(t, 'Enter')
    await page.keyboard.type('a')
    await t.tag('a').dblclick()
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await t.expectTags('a', 'b')
    await expect(t.input).toHaveText('bana')
    await expect(editing(t)).toHaveText('a')
})

test('#1762 text typed after a suggestion was chosen is added when the user leaves the input, and so is the suggestion', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook)

    await pickInInput(t, 'Enter')
    await page.keyboard.type('d')
    await t.tag('a').dblclick()
    await t.expectTags('a', 'b', 'band')
    await page.evaluate(() => window.answer())

    await t.expectTags('a', 'b', 'band', 'banana')
    await expect(editing(t)).toHaveText('a')
})

test('#1762 of two suggestions chosen in the input, both are added when the `suggestionClick` hook agrees to both', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        whitelist: ['banana', 'bandit'],
        dropdown: { enabled: 1, closeOnSelect: false },
        hooks: { suggestionClick: () => new Promise(resolve => (window.answers ||= []).push(resolve)) },
    }))

    await pickInInput(t, 'click')
    await t.suggestion('bandit').click()
    await page.evaluate(() => window.answers.forEach(answer => answer()))

    await t.expectTags('a', 'b', 'banana', 'bandit')
})

test('#1762 of two suggestions chosen in the input, the typed text waits for the last one', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        whitelist: ['banana', 'bandit'],
        dropdown: { enabled: 1, closeOnSelect: false },
        hooks: { suggestionClick: (e, { tagData }) => new Promise((resolve, reject) => { window[tagData.value] = { resolve, reject } }) },
    }))

    await pickInInput(t, 'click')
    await t.suggestion('bandit').click()
    await page.evaluate(() => window.banana.reject())
    await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
    await t.input.click()
    await t.tag('a').dblclick()
    await t.settled(() => 0)
    await page.evaluate(() => window.bandit.resolve())

    await t.expectTags('a', 'b', 'bandit')
})

test('#1762 in mix mode, a mention that the user typed on in is not replaced when the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount('<textarea>hi </textarea>', lateHook, { mode: 'mix' })

    await pickInInput(t, 'Enter', 'mix')
    await page.keyboard.type('dit')
    await expect(t.original).toHaveValue(/^hi @bandit\s*$/)
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await expect(t.original).toHaveValue(/^hi @bandit\s*$/)
})

test('#1762 in mix mode, a suggestion is not added when its mention was deleted before another tag is edited and the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount('<textarea>[[{"value":"a"}]] hi  to everyone</textarea>', lateHook, { mode: 'mix' })

    await t.caret({ text: 'hi ' })
    await page.keyboard.type('@ban')
    await choose(t, 'banana', 'Enter')
    for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace')
    await expect(t.original).toHaveValue(/ hi\s+to everyone\s*$/)
    await t.tag('a').dblclick()
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await expect(editing(t)).toHaveText('a')
    expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a' }])
})

test('#1762 in mix mode, a suggestion of a list that the app opened, without a mention, is added at the caret', async ({ mount, page }) => {
    const t = await mount('<textarea>hi </textarea>', lateHook, { mode: 'mix' })

    await t.caret('end')
    await t.run(tagify => tagify.dropdown.show('ban'))
    await choose(t, 'banana', 'click')
    await page.evaluate(() => window.answer())

    await expect(t.original).toHaveValue(/^hi \[\[\{"value":"banana"\}\]\]\s*$/)
})

test('#1762 in mix mode, a typed tag is not replaced when the user typed on in it and in another tag before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount('<textarea>x [[{"value":"a"}]] hi </textarea>', lateHook, { mode: 'mix' })

    await pickInInput(t, 'Enter', 'mix')
    await page.keyboard.type('dit')
    const text = await t.settled(tagify => tagify.DOM.input.textContent)
    await t.tag('a').dblclick()
    await page.keyboard.type('b')
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await expect(t.input).toHaveText(text.replace(/a(?= )/, 'ab'), { useInnerText: false })
    await expect(t.tags).toHaveCount(1)
})

test('#1762 in mix mode, a mention that is gone from the field when the `suggestionClick` hook answers does not disturb the next `addTags()`', async ({ mount, page }) => {
    const t = await mount('<textarea>[[{"value":"a"}]] hi </textarea>', lateHook, { mode: 'mix' })

    await pickInInput(t, 'Enter', 'mix')
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('zz')
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)
    await t.run(tagify => { tagify.addTags('new') })

    await expect(t.original).toHaveValue(/^zz\s*\[\[[^\]]*"new"[^\]]*\]\]\s*$/)
})

for (const [how, duplicates] of [['click', false], ['Enter', false], ['click', true]])
    test(`#1762 a suggestion chosen twice with ${how} before the \`suggestionClick\` hook answers is added once, with \`duplicates: ${duplicates}\``, async ({ mount, page }) => {
        const t = await mount(FIELD, (el, duplicates) => new Tagify(el, {
            whitelist: ['banana'],
            duplicates,
            dropdown: { enabled: 1, includeSelectedTags: false },
            hooks: { suggestionClick: () => new Promise(resolve => (window.answers ||= []).push(resolve)) },
        }), duplicates)

        await pickInInput(t, how)
        await (how == 'click' ? t.suggestion('banana').click() : page.keyboard.press('Enter'))
        await expect.poll(() => page.evaluate(() => window.answers.length)).toBe(2)
        await page.evaluate(() => window.answers.forEach(answer => answer()))

        await t.expectTags('a', 'b', 'banana')
        expect(await t.events('invalid')).toEqual([])
    })

test('#1762 the typed text is added when the `suggestionClick` hook refuses, also with a space typed after the suggestion was chosen', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook)

    await pickInInput(t, 'Enter')
    await page.keyboard.press('Space')
    await page.locator('#other').click()
    await page.evaluate(() => window.answer(false))

    await t.expectTags('a', 'b', 'ban')
})

test('#1762 with `clearOnSelect: false`, the typed text is added too when another tag is edited before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook, { dropdown: { enabled: 1, clearOnSelect: false } })

    await pickInInput(t, 'Enter')
    await t.tag('a').dblclick()
    await page.evaluate(() => window.answer())

    await t.expectTags('a', 'b', 'banana', 'ban')
    await expect(editing(t)).toHaveText('a')
})

test('#1762 with `clearOnSelect: false`, the typed text goes on in the input when the user left the field before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook, { dropdown: { enabled: 1, clearOnSelect: false } })

    await pickInInput(t, 'Enter')
    await page.locator('#other').click()
    await page.evaluate(() => window.answer())

    await t.expectTags('a', 'b', 'banana')
    await expect(t.input).toHaveText('ban')
})

test('#1762 in select mode, a suggestion replaces the value and it has the focus, also when the user clicks the value before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount('<input value="a">', lateHook, { mode: 'select' })

    await t.run(tagify => tagify.dropdown.show('ban'))
    await choose(t, 'banana', 'click')
    await t.tag('a').locator(sel.tagText).click()
    await expect(editing(t)).toHaveText('a')
    await page.evaluate(() => window.answer())

    await t.expectTags('banana')
    await expect(t.tag('banana').locator(sel.tagText)).toBeFocused()
    await expect(t.dropdown).toHaveCount(0)
})

test('#1762 in mix mode, a suggestion replaces its typed tag, also when text typed before it has moved it before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount('<textarea>hi [[{"value":"a"}]] </textarea>', lateHook, { mode: 'mix' })

    await t.caret({ after: 'a' })
    await page.keyboard.type('@ban')
    await choose(t, 'banana', 'Enter')
    await t.caret({ after: 'a' })
    await page.keyboard.press('Space')
    await t.tag('a').dblclick()
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await expect(t.tags).toHaveText(['a', 'banana'])
    await expect(t.input).not.toContainText('@ban')
    expect(await t.run(tagify => tagify.value.length)).toBe(2)
})

test('#1762 the typed text is not added when the `suggestionClick` hook refuses the first of two suggestions chosen for it, and then agrees to the second', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', el => new Tagify(el, {
        whitelist: ['banana'],
        dropdown: { enabled: 1 },
        hooks: { suggestionClick: () => new Promise((resolve, reject) => (window.answers ||= []).push({ resolve, reject })) },
    }))

    for (let i = 0; i < 2; i++) {
        await t.input.click()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('ban')
        await choose(t, 'banana', 'Enter')
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
        await page.locator('#other').click()
    }
    await page.evaluate(() => window.answers[0].reject())
    await t.settled(() => 0)
    await t.expectTags('a', 'b')
    await page.evaluate(() => window.answers[1].resolve())

    await t.expectTags('a', 'b', 'banana')
})

for (const added of ['ban', 'banana'])
    test(`#1762 \`${added}\` is added when a suggestion is chosen again for a text that waits, and the \`suggestionClick\` hook refuses ${added == 'ban' ? 'both times' : 'the first time only'}`, async ({ mount, page }) => {
        const t = await mount(FIELD + '<input id="other">', el => new Tagify(el, {
            whitelist: ['banana'],
            dropdown: { enabled: 0 },
            hooks: { suggestionClick: () => new Promise((resolve, reject) => (window.answers ||= []).push(ok => ok ? resolve() : reject())) },
        }))

        for (const how of ['Enter', 'click']) {
            if (how == 'Enter') await t.type('ban')
            else await t.input.click()
            await choose(t, 'banana', how)
            await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
            await page.locator('#other').click()
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
        }
        await page.evaluate(() => window.answers[0](false))
        await t.settled(() => 0)
        await page.evaluate(ok => window.answers[1](ok), added == 'banana')

        await t.expectTags('a', 'b', added)
    })

test('#1762 typed text that the app cleared does not come back when the `suggestionClick` hook refuses', async ({ mount, page }) => {
    const t = await mount('<input><input id="other">', lateHook, { dropdown: { enabled: 0 } })

    await pickInInput(t, 'Enter')
    await page.locator('#other').click()
    await t.run(tagify => { tagify.addTags('x', true) }) // `true` clears the input
    await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
    await expect(t.input).toHaveText('')
    await t.input.click()
    await choose(t, 'banana', 'click')
    await page.evaluate(() => window.answer(false))
    await t.settled(() => 0)

    await t.expectTags('x')
})

test('#1762 text that Tab completed after a suggestion was chosen is added when the user leaves the input', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook)

    await pickInInput(t, 'Enter')
    await page.keyboard.press('Tab')
    await expect(t.input).toHaveText('banana')
    await page.locator('#other').click()

    await t.expectTags('a', 'b', 'banana')
    await page.evaluate(() => window.answer(false))
    await t.settled(() => 0)
    await t.expectTags('a', 'b', 'banana')
})

for (const [title, order] of [['first', [1, 0]], ['last', [0, 1]]])
    test(`#1762 a suggestion chosen twice is added when the \`suggestionClick\` hook agrees to the first click and refuses the second, which it answers ${title}`, async ({ mount, page }) => {
        const t = await mount(FIELD, el => new Tagify(el, {
            whitelist: ['banana'],
            dropdown: { enabled: 1 },
            hooks: { suggestionClick: () => new Promise((resolve, reject) => (window.answers ||= []).push(window.answers.length ? reject : resolve)) },
        }))

        await pickInInput(t, 'click')
        await t.suggestion('banana').click()
        await expect.poll(() => page.evaluate(() => window.answers.length)).toBe(2)
        for (const i of order) {
            await page.evaluate(i => window.answers[i](), i)
            await t.settled(() => 0)
        }

        await t.expectTags('a', 'b', 'banana')
    })

test('#1762 only the suggestion is added when it was chosen twice, the user left the field, and the `suggestionClick` hook refuses the second time first', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', el => new Tagify(el, {
        whitelist: ['banana'],
        dropdown: { enabled: 1 },
        hooks: { suggestionClick: () => new Promise((resolve, reject) => (window.answers ||= []).push(window.answers.length ? reject : resolve)) },
    }))

    await pickInInput(t, 'Enter')
    await page.keyboard.press('Enter')
    await expect.poll(() => page.evaluate(() => window.answers.length)).toBe(2)
    await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
    await page.locator('#other').click()
    await page.evaluate(() => window.answers[1]())
    await t.settled(() => 0)
    await t.expectTags('a', 'b')
    await page.evaluate(() => window.answers[0]())

    await t.expectTags('a', 'b', 'banana')
})

test('#1762 #1787 in mix mode, the same suggestion chosen for two typed tags before the `suggestionClick` hook answers makes two tags', async ({ mount, page }) => {
    const t = await mount('<textarea>hi </textarea>', el => new Tagify(el, {
        mode: 'mix',
        duplicates: true,
        whitelist: [{ value: 'banana' }],
        dropdown: { enabled: 1 },
        hooks: { suggestionClick: () => new Promise(resolve => (window.answers ||= []).push(resolve)) },
    }))

    await t.caret('end')
    // two texts: in Firefox and WebKit a mention whose list was closed can keep the list closed for one that starts with the same letter
    for (const text of ['ban', 'ana']) {
        await page.keyboard.type(' and @')
        await t.settled(() => 0) // the list of the mention before closes from a timer, and in Firefox and WebKit that could close this one
        await page.keyboard.type(text)
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.query)).toBe(text)
        await t.settled(() => 0) // the list is shown again from a timer after each key
        await page.keyboard.press('ArrowDown') // the first item is the typed text
        await page.keyboard.press('Enter')
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
    }
    await expect.poll(() => page.evaluate(() => window.answers.length)).toBe(2)
    await page.evaluate(() => window.answers[1]())
    await expect(t.tags).toHaveCount(1)
    await page.evaluate(() => window.answers[0]())

    await expect(t.tags).toHaveText(['banana', 'banana'])
    await expect(t.original).toHaveValue(/^hi\s+and \[\[[^\]]+\]\]\s+and \[\[[^\]]+\]\]\s*$/)
})

test('#1762 text typed later is added on blur, also when the `suggestionClick` hook never answered for the same text', async ({ mount, page }) => {
    const t = await mount(FIELD + '<input id="other">', lateHook)

    await pickInInput(t, 'Enter')
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('foo')
    await page.keyboard.press('Enter')
    await t.expectTags('a', 'b', 'foo')
    await page.keyboard.type('ban')
    await page.locator('#other').click()

    await t.expectTags('a', 'b', 'foo', 'ban')
})

// each row: whether duplicates are allowed, whether another tag is edited by then, and what is added once the hook agreed
for (const [duplicates, isEditing, added] of [[false, false, 'ban'], [false, true, 'ban'], [true, true, 'banana']])
    test(`#1762 with \`duplicates: ${duplicates}\`, a suggestion that is a tag by the time the \`suggestionClick\` hook answers adds \`${added}\`${isEditing ? ', while another tag is edited' : ''}`, async ({ mount, page }) => {
        const t = await mount(FIELD, lateHook, { duplicates, whitelist: ['banana', 'bxy'] })

        await pickInInput(t, 'Enter')
        await t.tag('a').dblclick() // takes the focus out of the input
        await page.keyboard.press('Escape')
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'banana' }) })
        await t.expectTags('banana', 'b')
        if (isEditing) {
            await t.tag('b').dblclick()
            await page.keyboard.type('x')
        }
        await page.evaluate(() => window.answer())

        await expect(t.tags).toHaveText(['banana', isEditing ? 'bx' : 'b', added])
        await t.settled(() => 0)
        if (isEditing) expect(await t.run(tagify => tagify.state.dropdown.query)).toBe('bx')
        expect(await t.events('invalid')).toEqual([])
    })

test('#1762 the list of the tag that is being edited stays open when the `suggestionClick` hook answers for the input', async ({ mount, page }) => {
    const t = await mount(FIELD, lateHook, { whitelist: ['banana', 'axe'] })

    await pickInInput(t, 'click')
    await t.tag('a').dblclick()
    await page.keyboard.type('x')
    await expect.poll(() => t.run(tagify => tagify.state.dropdown.query)).toBe('ax')
    await page.evaluate(() => window.answer())
    await expect(t.tags).toHaveText(['ax', 'b', 'banana'])
    await t.settled(() => 0)

    expect(await t.run(tagify => tagify.state.dropdown.query)).toBe('ax')
})

test('#1762 the item of `dropdownItemNoMatch`, chosen while editing, adds nothing and leaves alone another tag that is edited before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        whitelist: ['banana'],
        addTagOnBlur: false,
        dropdown: { enabled: 1 },
        templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch" tabindex="0">No match</div>' },
        hooks: { suggestionClick: () => new Promise(resolve => window.answer = resolve) },
    }))

    await t.type('left')
    await retype(t, 'b', 'zzz')
    await choose(t, 'No match', 'click')
    await t.expectTags('a', 'zzz')
    await t.tag('a').dblclick()
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)

    await t.expectTags('a', 'zzz')
    await expect(t.input).toHaveText('left')
    await expect(editing(t)).toHaveText('a')
})

for (const [how, mode] of [['click'], ['Enter'], ['click', 'mix'], ['Enter', 'mix']])
    test(`#1784 a suggestion chosen with ${how} in the input leaves the focus in the field the user went on to before the \`suggestionClick\` hook answered, ${mode || 'normal'} mode`, async ({ mount, page }) => {
        const t = await mount('<textarea></textarea><input id="other" style="position:fixed; right:0; bottom:0">', lateHook, { mode })

        await pickInInput(t, how, mode)
        await page.locator('#other').click()
        await page.evaluate(() => window.answer())
        await expect(t.tags).toHaveText(['banana'])
        await t.settled(() => 0)
        await page.keyboard.type('x')

        await expect(page.locator('#other')).toHaveValue('x')
        await expect(t.tags).toHaveText(['banana'])
        await expect(t.dropdown).toHaveCount(0)
    })

test('#1784 the input gets the focus when the button of a dialog, which stays on the page, answers the `suggestionClick` hook', async ({ mount, page }) => {
    const t = await mount('<textarea></textarea><button id="yes" onclick="answer()">yes</button>', lateHook)

    await pickInInput(t, 'Enter')
    await page.locator('#yes').click()

    await t.expectTags('banana')
    await expect(t.input).toBeFocused()
})

// a mix-mode field where each pick waits: `answers[0]()` agrees to the first one, `answers[0](false)` refuses it
const mountTwoPicks = (mount, { value = 'hi ', after = '', settings, inShadowRoot } = {}) => mount(`<textarea>${value}</textarea>${after}`, (el, [settings, inShadowRoot]) => {
    if (inShadowRoot) {
        const host = document.createElement('div'),
            style = document.createElement('style')

        // without the styles the browser joins the spaces around a tag, and moves the caret
        style.textContent = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]).map(rule => rule.cssText).join('')
        el.before(host)
        host.attachShadow({ mode: 'open' }).append(style, el)
    }

    return new Tagify(el, {
        ...settings,
        mode: 'mix',
        whitelist: ['banana', 'cherry', 'ban me'],
        dropdown: { enabled: 1 },
        ...(settings?.dropdownItemNoMatch && { templates: { dropdownItemNoMatch: data => `<div class="tagify__dropdown__item" value="noMatch">add ${data.value}</div>` } }),
        hooks: { suggestionClick: () => new Promise((resolve, reject) => (window.answers ||= []).push((ok = true) => ok ? resolve() : reject())) },
    })
}, [settings, inShadowRoot])

const typeAndPick = async (t, text, value, how) => {
    await t.settled(() => 0) // the list of the typed tag before closes from a timer
    await t.page.keyboard.type(text[0])
    await t.settled(() => 0) // and the "@" alone closes it again, 10 ms later
    await t.page.keyboard.type(text.slice(1))
    await t.settled(() => 0) // the list is shown again from a timer after each key, which moves the highlight
    await choose(t, value, how)
    await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
}

for (const how of ['click', 'Enter'])
    // each row: the answers in their order, and the text that is left
    for (const [title, answers, text] of [
        ['in their order', [[0], [1]], /^hi \[\[\{"value":"banana","prefix":"@"\}\]\] and \[\[\{"value":"cherry","prefix":"@"\}\]\]\s*!\s*$/],
        ['the last one first', [[1], [0]], /^hi \[\[\{"value":"banana","prefix":"@"\}\]\] and \[\[\{"value":"cherry","prefix":"@"\}\]\]\s*!\s*$/],
        ['with a refusal of the first', [[0, false], [1]], /^hi @ban and \[\[\{"value":"cherry","prefix":"@"\}\]\]\s*!\s*$/],
        ['with a refusal of the second', [[0], [1, false]], /^hi \[\[\{"value":"banana","prefix":"@"\}\]\] and @che!\s*$/],
    ])
        test(`#1787 in mix mode, suggestions chosen with ${how} for two typed tags each replace their own, when the \`suggestionClick\` hook answers ${title}`, async ({ mount, page }) => {
            const t = await mountTwoPicks(mount)

            await t.caret('end')
            await typeAndPick(t, '@ban', 'banana', how)
            if (how == 'click') await t.caret('end')
            await page.keyboard.type(' and ')
            await typeAndPick(t, '@che', 'cherry', how)
            for (const [n, ok] of answers) {
                await page.evaluate(([n, ok]) => window.answers[n](ok ?? true), [n, ok])
                await t.settled(() => 0)
            }
            if (how == 'click') await t.caret('end')
            await page.keyboard.type('!')

            await expect(t.original).toHaveValue(text)
        })

test('#1787 in mix mode, a tag being typed keeps its list and the caret when the `suggestionClick` hook answers for the one before', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount)

    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    await page.keyboard.type(' and ')
    await t.settled(() => 0)
    await page.keyboard.type('@')
    await t.settled(() => 0) // as in `typeAndPick`
    await page.keyboard.type('c')
    await expect(t.suggestion('cherry')).toBeVisible()
    await page.evaluate(() => window.answers[0]())
    await expect(t.tags).toHaveText(['banana'])
    await t.settled(() => 0)
    await expect(t.suggestion('cherry')).toBeVisible()
    await page.keyboard.type('he')
    await t.settled(() => 0)
    await choose(t, 'cherry', 'Enter')
    await page.evaluate(() => window.answers[1]())

    await expect(t.original).toHaveValue(/^hi \[\[\{"value":"banana","prefix":"@"\}\]\] and \[\[\{"value":"cherry","prefix":"@"\}\]\]\s*$/)
})

test('#1787 in mix mode, the suggestion for a typed tag is added when the user went on to type another one in front of it', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount)

    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    await t.caret('start')
    await page.keyboard.type('@c')
    await page.evaluate(() => window.answers[0]())
    await expect(t.tags).toHaveText(['banana'])
    await t.settled(() => 0)
    await page.keyboard.type('h')

    await expect(t.original).toHaveValue(/^@chhi \[\[\{"value":"banana","prefix":"@"\}\]\]\s*$/)
})

for (const inShadowRoot of [false, true])
    test(`#1787 ${inShadowRoot ? '#1780 in a shadow root, ' : ''}in mix mode, a typed tag that the user typed on after, with a space, is replaced when the \`suggestionClick\` hook answers, and typing goes on`, async ({ mount, page }) => {
        const t = await mountTwoPicks(mount, { inShadowRoot })

        // not t.caret(), which places none in a shadow root in WebKit
        await t.input.focus()
        await page.keyboard.press('End')
        await typeAndPick(t, '@ban', 'banana', 'Enter')
        await page.keyboard.type(' and')
        await page.evaluate(() => window.answers[0]())
        await expect(t.tags).toHaveText(['banana'])
        await t.settled(() => 0)
        await page.keyboard.type(' so on')

        await expect(t.original).toHaveValue(/^hi \[\[\{"value":"banana","prefix":"@"\}\]\] and so on\s*$/)
        await expect(t.dropdown).toHaveCount(0)
    })

test('#1787 in mix mode, a tag being typed is not replaced by the suggestion chosen for one that was deleted before the `suggestionClick` hook answers', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount)

    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace')
    await page.keyboard.type('so @b')
    await expect(t.suggestion('banana')).toBeVisible()
    await page.evaluate(() => window.answers[0]())
    await t.settled(() => 0)

    await expect(t.original).toHaveValue(/^hi so @b\s*$/)
})

const fourTimes = key => [key, key, key, key] // the length of `@ban`

// each row: what the user does before the hook answers for `@ban`, and the text in the end, once `!` is typed too
for (const [title, before, keys, after] of [
    ['is replaced when its last letter was typed again', 'hi ', ['Backspace', 'n'], /^hi TAG\s*!$/],
    ['adds nothing when it was deleted', 'hi ', fourTimes('Backspace'), /^hi !$/],
    ['adds nothing when another one was typed in its place', 'hi ', [...fourTimes('Backspace'), '@', 'b'], /^hi @b!$/],
    ['leaves the caret after the text typed on, on a new line', 'hi ', [' ', 'a', 'n', 'd'], /^hi\s+TAG and!$/],
    ['leaves the caret after the text typed before it', '', [...fourTimes('ArrowLeft'), 'h', 'i', ' '], /^hi !TAG\s*$/],
])
    test(`#1787 in mix mode, a typed tag whose suggestion waits for the \`suggestionClick\` hook ${title}`, async ({ mount, page }) => {
        const t = await mountTwoPicks(mount, { value: before })

        await t.caret('end')
        if (title.endsWith('new line')) await page.keyboard.press('Enter')
        await typeAndPick(t, '@ban', 'banana', 'Enter')
        for (const key of keys) await page.keyboard.press(key == ' ' ? 'Space' : key)
        await t.settled(() => 0)
        await page.evaluate(() => window.answers[0]())
        await t.settled(() => 0)
        await page.keyboard.type('!')

        await expect.poll(async () => (await t.original.inputValue()).replace(/\[\[.*?\]\]/g, 'TAG').replace(/\u200B/g, '').trim()).toMatch(after)
    })

for (const [title, settings, texts] of [
    ['`maxTags` is reached', { maxTags: 1 }, ['@ban', '@che']],
    ['it is the same one and `duplicates` is off', {}, ['@ban', '@ban']],
])
    for (const order of [[0, 1], [1, 0]])
        test(`#1787 in mix mode, of two typed tags with a chosen suggestion, the one answered last stays text when ${title}, answers ${order}`, async ({ mount, page }) => {
            const t = await mountTwoPicks(mount, { settings })

            await t.caret('end')
            await typeAndPick(t, texts[0], 'banana', 'Enter')
            await page.keyboard.type(' and ')
            await typeAndPick(t, texts[1], texts[1] == '@che' ? 'cherry' : 'banana', 'Enter')
            for (const n of order) {
                await page.evaluate(n => window.answers[n](), n)
                await t.settled(() => 0)
            }
            expect(await t.events('invalid')).toEqual([]) // a refused tag, and its text, would be removed after a second

            await expect(t.tags).toHaveCount(1)
            await expect(t.input).toContainText(texts[order[1]])
            await expect(t.dropdown).toHaveCount(0)
        })

test('#1787 in mix mode, of two suggestions chosen for one typed tag, the last one counts when the `suggestionClick` hook agrees to both', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount)

    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    await page.keyboard.type(' m')
    await t.settled(() => 0)
    await choose(t, 'ban me', 'Enter')
    for (const n of [0, 1]) {
        await page.evaluate(n => window.answers[n](), n)
        await t.settled(() => 0)
    }

    await expect(t.original).toHaveValue(/^hi \[\[\{"value":"ban me","prefix":"@"\}\]\]\s*$/)
})

test('#1787 in mix mode, the same new text chosen for two typed tags with the item of `dropdownItemNoMatch` makes one tag, and the other typed tag stays text', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount, { settings: { dropdownItemNoMatch: true } })

    await t.caret('end')
    await typeAndPick(t, '@foo', 'add foo', 'Enter')
    await page.keyboard.type(' and ')
    await typeAndPick(t, '@foo', 'add foo', 'Enter')
    for (const n of [0, 1]) {
        await page.evaluate(n => window.answers[n](), n)
        await t.settled(() => 0)
    }
    expect(await t.events('invalid')).toEqual([]) // a refused tag, and its text, would be removed after a second

    await expect(t.tags).toHaveText(['foo'])
    await expect(t.input).toContainText('and @foo')
})

test('#1787 in mix mode with `keepInvalidTags`, a typed tag that `maxTags` leaves no room for is shown as a refused tag', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount, { settings: { maxTags: 1, keepInvalidTags: true } })

    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    await page.keyboard.type(' and ')
    await typeAndPick(t, '@che', 'cherry', 'Enter')
    for (const n of [0, 1]) {
        await page.evaluate(n => window.answers[n](), n)
        await t.settled(() => 0)
    }

    await expect(t.invalidTags).toHaveText(['cherry'])
})

test('#1787 in mix mode, the caret stays after the text typed on when a button that stays on the page answers the `suggestionClick` hook', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount, { after: '<button id="yes" onclick="answers[0]()" style="position:fixed; right:0; bottom:0">yes</button>' })

    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    await page.keyboard.type(' and')
    await page.locator('#yes').click()
    await expect(t.tags).toHaveText(['banana'])
    await expect(t.input).toBeFocused()
    await t.settled(() => 0)
    await page.keyboard.type('!')

    await expect(t.original).toHaveValue(/^hi \[\[[^\]]+\]\] and!\s*$/)
})

test('#1787 in mix mode, the item of `dropdownItemNoMatch` makes a tag of a typed tag while the `suggestionClick` hook has not answered for a suggestion chosen for it before', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount, { settings: { dropdownItemNoMatch: true } })

    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    await page.keyboard.type('k')
    await t.settled(() => 0)
    await choose(t, 'add bank', 'click')
    await page.evaluate(() => window.answers[1]())

    await expect(t.original).toHaveValue(/^hi \[\[\{"value":"bank","prefix":"@"\}\]\]\s*$/)
})

test('#1787 in integrated mix mode, the caret stays after the text typed on when the `suggestionClick` hook answers late', async ({ mount, page }) => {
    const t = await mount('<input>', el => new Tagify(el)) // the driver needs a field of its own. Here it only waits for the timers

    await page.evaluate(() => {
        const div = document.body.appendChild(document.createElement('div'))
        div.contentEditable = true
        div.textContent = 'hi'
        window.integrated = new Tagify(div, {
            mode: 'mix', mixMode: { integrated: true }, whitelist: ['banana'], dropdown: { enabled: 1 },
            hooks: { suggestionClick: () => new Promise(resolve => window.answer = resolve) },
        })
        clearInterval(window.integrated.listeners.originalInputValueObserverInterval) // it throws in this mode (#1068)
        window.integrated.DOM.input.focus()
        getSelection().selectAllChildren(window.integrated.DOM.input)
        getSelection().collapseToEnd()
    })
    await page.keyboard.type(' @')
    await t.settled(() => 0)
    await page.keyboard.type('ban')
    await expect.poll(() => page.evaluate(() => window.integrated.state.dropdown.query)).toBe('ban')
    await t.settled(() => 0)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect.poll(() => page.evaluate(() => !!window.answer)).toBe(true)
    await page.keyboard.type(' and')
    await page.evaluate(() => window.answer())
    await t.settled(() => 0)
    await page.keyboard.type('!')
    await t.settled(() => 0)

    expect(await page.evaluate(() => window.integrated.DOM.input.textContent)).toMatch(/^hi\s+\u200B?\s*banana\s+and!/)
})

test('#1787 in mix mode, a listener of `add` that focuses another field keeps the focus there, when the user typed on before the `suggestionClick` hook answered', async ({ mount, page }) => {
    const t = await mountTwoPicks(mount, { after: '<input id="other">' })

    await t.run(tagify => { tagify.on('add', () => document.querySelector('#other').focus()) })
    await t.caret('end')
    await typeAndPick(t, '@ban', 'banana', 'Enter')
    await page.keyboard.type(' and')
    await page.evaluate(() => window.answers[0]())
    await expect(t.tags).toHaveText(['banana'])
    await t.settled(() => 0)

    await expect(page.locator('#other')).toBeFocused()
})

test('#1742 in mix mode, typing in the text does not bring the tag of `addEmptyTag({ value })` into the value', async ({ mount, page }) => {
    const t = await mount('<textarea>hi</textarea>', el => new Tagify(el, { mode: 'mix', blacklist: ['no'] }))

    await t.run(tagify => { tagify.addEmptyTag({ value: 'x' }) })
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('no')
    await page.keyboard.press('Enter')
    await expect.poll(() => t.events('invalid')).toHaveLength(1)
    await t.caret('end')
    await page.keyboard.type('y')

    await expect(t.original).toHaveValue(/^hiy\s*$/)
    expect(await t.run(tagify => tagify.value)).toEqual([])
})

// each row: how the edit ends, its key, the settings, the text typed over `x`, the values afterwards, whether the edit stays open
for (const [title, key, settings, text, saved, isOpen] of [
    ['a refused text saves nothing', 'Enter', {}, 'a', ['a'], true],
    ['a refused text saves nothing, with `editTags.keepInvalid: false`', 'Enter', { editTags: { keepInvalid: false } }, 'a', ['a'], false],
    ['Escape removes it', 'Escape', {}, 'c', ['a'], false],
    ['Enter saves the given value', 'Enter', {}, '', ['a', 'x'], false],
    ['Enter does not save the given value when `maxTags` is reached', 'Enter', { maxTags: 1 }, '', ['a'], true],
])
    test(`#1742 in the tag of \`addEmptyTag({ value: 'x' })\`, ${title}`, async ({ mount, page }) => {
        const t = await mount('<input value="a">', (el, settings) => new Tagify(el, settings), settings)

        await t.run(tagify => { tagify.addEmptyTag({ value: 'x' }) })
        if (text) {
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.type(text)
        }
        await page.keyboard.press(key)

        await expect(editing(t)).toHaveCount(isOpen ? 1 : 0)
        await expect(t.tags).toHaveCount(saved.length + isOpen)
        await expect.poll(() => t.original.inputValue()).toBe(JSON.stringify(saved.map(value => ({ value }))))
    })

test('#1742 the tag of `addEmptyTag({ value })` is not saved by a change of another tag while it is edited, nor by Escape after a refusal', async ({ mount, page }) => {
    const t = await mount('<input value="a,b">')

    await t.run(tagify => { tagify.addEmptyTag({ value: 'x' }) })
    await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'c' }) })
    await expect(t.original).toHaveValue('[{"value":"a"},{"value":"c"}]')

    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('a')
    await page.keyboard.press('Enter')
    await expect.poll(() => t.events('invalid')).toHaveLength(1)
    await editing(t).locator(sel.tagText).click()
    await page.keyboard.press('Escape')

    await t.expectTags('a', 'c')
})

test('#1742 in select mode, a refused text in the tag of `addEmptyTag({ value })` saves nothing', async ({ mount, page }) => {
    const t = await mount('<input>', el => new Tagify(el, { mode: 'select', blacklist: ['no'] }))

    await t.run(tagify => { tagify.addEmptyTag({ value: 'x' }) })
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('no')
    await page.keyboard.press('Enter')

    await expect.poll(() => t.events('invalid')).toHaveLength(1)
    expect(await t.run(tagify => tagify.getCleanValue())).toEqual([])
})

test('with `maxTags` reached, a suggestion replaces an edited tag that the app replaced before', async ({ mount }) => {
    const t = await mount('<input value="foo,abc">', el => new Tagify(el, { maxTags: 2, whitelist: ['foo', 'bar'], dropdown: { enabled: 1 } }))

    await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'abc' }) })
    await retype(t, 'abc', 'ba')
    await choose(t, 'bar', 'click')

    await t.expectTags('foo', 'bar')
})

test('#987 #926 a suggestion clicked while editing replaces the tag once', async ({ mount, page }) => {
    const t = await mount('<input value="aaa">', el => new Tagify(el, { whitelist: ['aaa', 'bbb', 'ccc'], dropdown: { enabled: 0 } }))

    await t.tag('aaa').dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Backspace')
    await expect(t.suggestion('bbb')).toBeVisible()
    await t.listReady()
    await t.suggestion('bbb').click()

    await t.expectTags('bbb')
    expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'bbb' }])
    await expect(editing(t)).toHaveCount(0)
    expect(await t.events('edit:beforeUpdate')).toHaveLength(1)
    expect(await t.events('edit:updated')).toHaveLength(1)
    expect(await t.changes()).toHaveLength(1)
})

test('#503 Enter while editing chooses the highlighted suggestion', async ({ mount, page }) => {
    const t = await mount('<input value="foo">', el => new Tagify(el, { whitelist: ['apple', 'apricot', 'banana'], dropdown: { enabled: 2, highlightFirst: true } }))

    await retype(t, 'foo', 'ap')
    await expect(t.suggestion('apple')).toHaveClass(hasClass(sel.dropdownItemActive))
    await t.listReady()
    await page.keyboard.press('Enter')

    await t.expectTags('apple')
    await expect(editing(t)).toHaveCount(0)
    expect(await t.events('edit:beforeUpdate')).toHaveLength(1)
    expect(await t.events('edit:updated')).toHaveLength(1)
    expect(await t.changes()).toHaveLength(1)
})

test('#617 a click outside while suggestions show saves the typed text and closes the list', async ({ mount, page }) => {
    const t = await mount('<input value="foo"><button>outside</button>', el => new Tagify(el, { whitelist: ['aaa', 'aaab', 'aaac'] }))

    await retype(t, 'foo', 'aa')
    await expect(t.suggestions).toHaveCount(3)
    await t.listReady()
    await page.getByRole('button', { name: 'outside' }).click()

    await expect(editing(t)).toHaveCount(0)
    await t.expectTags('aa')
    await expect(t.suggestions).toHaveCount(0)
    expect(await t.events('edit:beforeUpdate')).toHaveLength(1)
    expect(await t.events('edit:updated')).toHaveLength(1)
})

test('#850 #816 a kept invalid tag edited into a valid value becomes valid', async ({ mount, page }) => {
    const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true, pattern: /^\d+$/ }))

    await t.run(tagify => { tagify.addTags('abc') })
    await expect(t.invalidTags).toHaveCount(1)

    await retype(t, 'abc', '123')
    await page.keyboard.press('Enter')

    await expect(t.tags).toHaveText(['123'])
    await expect(t.invalidTags).toHaveCount(0)
    await expect(t.tags.first()).not.toHaveAttribute('aria-invalid')
    await expect(t.tags.first()).toHaveAttribute('title', '123')
    await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '123' }])
    await expect(t.original).toHaveValue('[{"value":"123"}]')
})

test('#519 a kept duplicate edited into a new value becomes valid', async ({ mount, page }) => {
    const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true }))

    await t.run(tagify => { tagify.addTags(['a', 'b', 'a']) })
    await expect(t.invalidTags).toHaveCount(1)

    await t.tags.nth(2).dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('c')
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'b', 'c')
    await expect(t.invalidTags).toHaveCount(0)
    await expect(t.tags.nth(2)).toHaveAttribute('title', 'c')
    await expect(t.tags.nth(2)).not.toHaveAttribute('aria-invalid')
    expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a' }, { value: 'b' }, { value: 'c' }])
})

test('#612 with `trim: false` a space typed at the start of a tag is kept', async ({ mount, page }) => {
    const t = await mount('<input value="Hello">', el => new Tagify(el, { trim: false }))

    await t.tag('Hello').dblclick()
    await page.keyboard.press('Home')
    await page.keyboard.type(' ')
    await page.keyboard.press('Enter')

    await expect.poll(() => t.run(tagify => tagify.value[0].value)).toBe(' Hello')
    await expect(editing(t)).toHaveCount(0)
    await expect(t.scope.locator(sel.tagInvalid)).toHaveCount(0)
    await expect(t.invalidTags).toHaveCount(0)
    expect(await t.events('invalid')).toEqual([])
})

test('#377 `tagify.value` already holds the new value in "edit:updated"', async ({ mount, page }) => {
    const t = await mount('<input value="foo, brazil">', el => {
        const tagify = new Tagify(el)

        tagify.on('edit:updated', e => { window.seen = e.detail.tagify.value.map(tag => tag.value) })

        return tagify
    })

    await retype(t, 'brazil', 'portugal')
    await page.keyboard.press('Enter')

    await expect.poll(() => page.evaluate(() => window.seen)).toEqual(['foo', 'portugal'])
    await t.expectTags('foo', 'portugal')
})

test('#1367 editTag() puts the tag in edit mode, and the edit is saved with Enter', async ({ mount, page }) => {
    const t = await mount(FIELD)

    await t.run(tagify => { tagify.editTag(tagify.getTagElms()[0]) })

    await expect(t.tag('a')).toHaveClass(hasClass(sel.tagEditing))
    await expect(t.tag('a').locator(sel.tagText)).toBeFocused()

    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await t.expectTags('ax', 'b')
    await expect(editing(t)).toHaveCount(0)
    expect(await editEvents(t)).toEqual(['edit:start', 'edit:beforeUpdate', 'edit:updated'])
})

test.describe('replaceTag()', () => {
    test('replaces the tag and fires "change", and no "edit:…" event', async ({ mount }) => {
        const t = await mount(FIELD)

        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'c' }) })

        await t.expectTags('a', 'c')
        expect(await editEvents(t)).toEqual([])
        expect(await t.changes()).toHaveLength(1)
    })

    test('on the only tag, replaces it and fires one "change" and no "edit:…" event', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'z' }) })

        await t.expectTags('z')
        expect(await t.changes()).toEqual(['[{"value":"z"}]'])
        expect(await editEvents(t)).toEqual([])
    })

    // each way: how the tag is put in edit mode
    const edits = [
        ['a double-click', t => t.tag('b').dblclick()],
        ['editTag()', t => t.run(tagify => { tagify.editTag(tagify.getTagElms()[1]) })],
    ]

    for (const [way, edit] of edits)
        test(`#1367 on a tag that is being edited, ends the edit and leaves the new data, after ${way}`, async ({ mount }) => {
            const t = await mount(FIELD)

            await edit(t)
            await expect(editing(t)).toHaveCount(1)
            await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'c' }) })

            await t.expectTags('a', 'c')
            await expect(editing(t)).toHaveCount(0)
            expect(await t.run(tagify => !!tagify.state.editing)).toBe(false)
        })
})

test.describe('editTag()', () => {
    test('#1149 without an argument edits the last tag, with the caret at the end', async ({ mount, page }) => {
        const t = await mount('<input value="abc">')

        await t.run(tagify => { tagify.editTag() })
        await page.keyboard.type('X')

        await expect(t.tags.first()).toHaveClass(hasClass(sel.tagEditing))
        await expect(t.tags.first().locator(sel.tagText)).toHaveText('abcX')

        await page.keyboard.press('Enter')

        await t.expectTags('abcX')
    })

    test("called while Tagify's input has the focus, puts the caret at the end of the tag", async ({ mount, page }) => {
        const t = await mount('<input value="abc">')

        await t.input.click()
        await t.run(tagify => { tagify.editTag() })
        await page.keyboard.type('X')
        await page.keyboard.press('Enter')

        await t.expectTags('abcX')
    })
})

test('#300 a double-click on a tag lets its text be typed in', async ({ mount, page }) => {
    const t = await mount('<input value="foo,bar">')

    await t.tag('foo').dblclick()
    await page.keyboard.type('X')

    await expect(t.tags.first()).toHaveClass(hasClass(sel.tagEditing))
    await expect(t.tags.first().locator(sel.tagText)).toHaveText('fooX')
})

test.describe('addEmptyTag()', () => {
    test('#1282 Escape in the empty tag removes it', async ({ mount, page }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addEmptyTag() })
        await expect(editing(t)).toHaveCount(1)
        await page.keyboard.press('Escape')

        await expect(t.tags).toHaveCount(0)
        await expect.poll(() => t.run(tagify => tagify.value)).toEqual([])
    })

    test('#1624 a refused text in the empty tag saves nothing, and the text can be corrected', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { blacklist: ['bad'] }))

        await t.run(tagify => { tagify.addEmptyTag() })
        await page.keyboard.type('bad')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await expect(t.original).toHaveValue('[{"value":"a"}]')

        await editing(t).locator(sel.tagText).click()
        await page.keyboard.press('End')
        await page.keyboard.type('ge')
        await page.keyboard.press('Enter')
        await t.expectTags('a', 'badge')
    })

    test('#1700 with `tagTextProp`, the text typed in the empty tag is saved as its `value` too, as for a tag typed in the input', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, { tagTextProp: 'name' }))

        await t.run(tagify => { tagify.addEmptyTag() })
        await page.keyboard.type('Ann')
        await page.keyboard.press('Enter')

        await expect(t.original).toHaveValue('[{"value":"Ann","name":"Ann"}]')
        await expect(editing(t)).toHaveCount(0)
    })

    test('#1700 with `tagTextProp`, the name of a whitelist item typed in the empty tag is saved with the `value` of that item, not of one whose `value` is that text', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, { tagTextProp: 'name', enforceWhitelist: true, whitelist: [{ value: 'Ann', name: 'Bob' }, { value: '1', name: 'Ann' }], dropdown: { enabled: false } }))

        await t.run(tagify => { tagify.addEmptyTag() })
        await page.keyboard.type('Ann')
        await page.keyboard.press('Enter')

        await expect(t.original).toHaveValue('[{"value":"1","name":"Ann"}]')
    })

    // each row: the text property, and the field once the text that the template shows is accepted
    for (const [tagTextProp, field] of [['value', '[{"value":"New"}]'], ['name', '[{"value":"New","name":"New"}]']])
        test(`#1700 a text that the template shows in the empty tag is saved with Enter, with \`tagTextProp: '${tagTextProp}'\``, async ({ mount, page }) => {
            const t = await mount('<input>', (el, tagTextProp) => new Tagify(el, {
                tagTextProp,
                // a <div>, not a <tag>
                templates: { tag: data => `<div class="tagify__tag"><div><span class="tagify__tag-text">${data.value || 'New'}</span></div></div>` },
            }), tagTextProp)

            await t.run(tagify => { tagify.addEmptyTag() })
            await page.keyboard.press('Enter')

            await expect(t.original).toHaveValue(field)
        })

    test('#1312 a click on the empty tag itself removes it and closes the suggestions', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0 } }))

        await t.run(tagify => { tagify.addEmptyTag() })
        await expect(t.suggestions).toHaveCount(2)
        await t.listReady()

        // 1px inside its right edge: the <tag> element itself, not its text or its ×
        const box = await t.tags.first().boundingBox()

        await t.tags.first().click({ position: { x: box.width - 1, y: box.height / 2 } })

        await expect(t.tags).toHaveCount(0)
        await expect(t.dropdown).toHaveCount(0)
    })
})

// each row: why the tag cannot be edited, the value of the field, and the settings
for (const [why, value, settings] of [
    ['with `editTags: false`', 'a,b', { editTags: false }],
    ['with `userInput: false`', 'a,b', { userInput: false }],
    ['that is read-only', '[{"value":"a","readonly":true},{"value":"b"}]', {}],
])
    test(`with \`a11y.focusableTags\`, Enter on a focused tag ${why} does not edit it`, async ({ mount, page }) => {
        const t = await mount('<input>', (el, [value, settings]) => {
            el.value = value
            return new Tagify(el, { a11y: { focusableTags: true }, ...settings })
        }, [value, settings])

        await t.tag('a').focus()
        await page.keyboard.press('Enter')

        expect(await t.events('edit:start')).toEqual([])
        await expect(t.tag('a')).toBeFocused()
    })

test('with `a11y.focusableTags` and `userInput: false` in select mode, Enter on the focused value opens the list and edits nothing', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { mode: 'select', userInput: false, whitelist: ['a', 'b'], a11y: { focusableTags: true } }))

    await t.tag('a').focus()
    await page.keyboard.press('Enter')

    await expect(t.suggestion('b')).toBeVisible()
    await expect(t.tag('a')).toBeFocused()
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
})

test('#1331 #1329 with `a11y.focusableTags`, Enter on a focused tag edits it', async ({ mount, page }) => {
    const t = await mount('<input value="a,b">', el => new Tagify(el, { a11y: { focusableTags: true } }))

    await t.run(tagify => { tagify.getTagElms()[0].focus() })
    await page.keyboard.press('Enter')

    await expect(t.tag('a')).toHaveClass(hasClass(sel.tagEditing))
    expect(await t.events('edit:start')).toHaveLength(1)
})

test('#1127 #291 a double-click on the empty input or on the padding of the field edits nothing and logs no error', async ({ mount, page }) => {
    const messages = []

    page.on('console', message => messages.push(message.text()))

    const t = await mount('<input value="a">')

    await t.input.dblclick()
    await t.scope.dblclick({ position: { x: 2, y: 2 } })

    await expect(editing(t)).toHaveCount(0)
    expect(await t.events('edit:start', 'dblclick')).toEqual([])
    expect(messages.filter(message => message.includes("doesn't exist"))).toEqual([])
})

test('removing a tag that makes a kept duplicate valid fires no "edit:…" event', async ({ mount }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { keepInvalidTags: true }))

    await t.run(tagify => { tagify.addTags('a') })
    await expect(t.invalidTags).toHaveCount(1)
    await t.forgetEvents()

    await t.tags.first().locator(sel.tagX).click()

    await t.expectTags('a')
    await expect(t.tags).toHaveCount(1)
    await expect(t.invalidTags).toHaveCount(0)
    expect((await t.events()).filter(event => event.type.startsWith('edit:'))).toEqual([])
})

test('"edit:keydown" fires for every key and "edit:input" for every typed character, with the index, the old and the new text', async ({ mount, page }) => {
    const t = await mount(FIELD, el => {
        const tagify = new Tagify(el)

        window.keys = []
        window.inputs = []
        tagify.on('edit:keydown', e => window.keys.push(e.detail.event.key))
        tagify.on('edit:input', e => window.inputs.push({ index: e.detail.index, value: e.detail.data.value, newValue: e.detail.data.newValue }))

        return tagify
    })

    await t.tag('b').dblclick()
    await page.keyboard.type('xy')
    await page.keyboard.press('ArrowLeft')

    await expect.poll(() => page.evaluate(() => window.keys)).toEqual(['x', 'y', 'ArrowLeft'])
    expect(await page.evaluate(() => window.inputs)).toEqual([
        { index: 1, value: 'b', newValue: 'bx' },
        { index: 1, value: 'b', newValue: 'bxy' },
    ])
})

test.describe('`enforceWhitelist`', () => {
    test('an edit into a value outside the whitelist marks the tag, fires "invalid" on Enter and stays in edit mode', async ({ mount, page }) => {
        const t = await mount(FIELD, el => new Tagify(el, { enforceWhitelist: true, whitelist: ['a', 'b', 'c'] }))

        await retype(t, 'b', 'zzz')

        await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagInvalid))

        await page.keyboard.press('Enter')

        expect(await t.events('invalid')).toEqual([expect.objectContaining({ data: expect.objectContaining({ value: 'zzz' }), message: 'not allowed' })])
        await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagEditing))
        expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['a', 'b'])
    })

    test('an edit into another value of the whitelist is saved', async ({ mount, page }) => {
        const t = await mount(FIELD, el => new Tagify(el, { enforceWhitelist: true, whitelist: ['a', 'b', 'c'], dropdown: { enabled: false } }))

        await retype(t, 'b', 'c')
        await page.keyboard.press('Enter')

        await t.expectTags('a', 'c')
        await expect(editing(t)).toHaveCount(0)
        expect(await t.events('invalid')).toEqual([])
    })
})

test.describe('`backspace: \'edit\'`', () => {
    test('Backspace in the empty input puts the last tag in edit mode', async ({ mount }) => {
        const t = await mount(FIELD, el => new Tagify(el, { backspace: 'edit' }))

        await t.input.click()
        await t.press('Backspace')

        await expect(t.tag('b')).toHaveClass(hasClass(sel.tagEditing))
        await expect(t.tag('b').locator(sel.tagText)).toBeFocused()
        await expect(t.tags).toHaveCount(2)
        expect(await t.events('edit:start')).toHaveLength(1)
        expect(await t.events('remove')).toEqual([])
    })

    test('the caret is at the end of the tag that Backspace put in edit mode', async ({ mount, page }) => {
        const t = await mount(FIELD, el => new Tagify(el, { backspace: 'edit' }))

        await t.input.click()
        await t.press('Backspace')
        await expect(editing(t)).toHaveCount(1)
        await page.keyboard.type('x')
        await page.keyboard.press('Enter')

        await t.expectTags('a', 'bx')
    })

    // each row: the mode, and whether the list is open
    for (const [mode, isOpen] of [['normal', true], ['normal', false], ['select', true]])
        test(`#1722 Backspace does not edit a read-only tag, in ${mode} mode with the list ${isOpen ? 'open' : 'closed'}`, async ({ mount, page }) => {
            const t = await mount(`<input value='[{"value":"a","readonly":true}]'>`, (el, [mode, isOpen]) =>
                new Tagify(el, { mode: mode == 'select' ? mode : null, backspace: 'edit', whitelist: ['a', 'b'], dropdown: { enabled: isOpen ? 0 : false } }), [mode, isOpen])

            await (mode == 'select' ? t.tag('a').locator(sel.tagText) : t.input).click()
            if (isOpen) await t.listReady()
            await page.keyboard.press('Backspace')

            await t.events() // settled: the edit starts from a timer
            await expect(editing(t)).toHaveCount(0)
            await page.keyboard.type('x')
            await expect(t.tag('a').locator(sel.tagText)).toHaveText('a')
            await expect(t.original).toHaveValue('[{"value":"a","readonly":true}]')
        })
})

test('setTagTextNode() shows the text literally and changes no data, and getTagTextNode() gives the text element', async ({ mount }) => {
    const t = await mount('<input value="a">')

    const isTextElement = await t.run(tagify => {
        const tagElm = tagify.getTagElms()[0]

        tagify.setTagTextNode(tagElm, '<b>x</b>')

        return tagify.getTagTextNode(tagElm) == tagElm.querySelector('.' + tagify.settings.classNames.tagText)
    })

    expect(isTextElement).toBe(true)
    await expect(t.tags.first().locator(sel.tagText)).toHaveText('<b>x</b>')
    await expect(t.tags.first().locator('b')).toHaveCount(0)
    expect(await t.settled(tagify => [tagify.value.map(tag => tag.value), tagify.DOM.originalInput.value])).toEqual([['a'], '[{"value":"a"}]'])
})

test("the browser's undo while editing restores the text and the validity of the tag", async ({ mount, page }) => {
    const t = await mount(FIELD)

    await retype(t, 'b', 'a')
    await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagInvalid))

    await page.keyboard.press('ControlOrMeta+z')

    await expect(t.tags.nth(1).locator(sel.tagText)).toHaveText('b')
    await expect(t.tags.nth(1)).not.toHaveClass(hasClass(sel.tagInvalid))
})

for (const { key, noRedoIn } of REDO)
    test(`the browser's redo with ${key} while editing brings back the new text and the invalidity of the tag`, async ({ mount, page, browserName }) => {
        test.skip(browserName == noRedoIn, `${key} redoes nothing in ${browserName}`)
        const t = await mount(FIELD)

        await retype(t, 'b', 'a')
        await page.keyboard.press(UNDO)
        await expect(t.tags.nth(1)).not.toHaveClass(hasClass(sel.tagInvalid))

        await page.keyboard.press(key)

        await expect(t.tags.nth(1).locator(sel.tagText)).toHaveText('a')
        await expect(t.tags.nth(1)).toHaveClass(hasClass(sel.tagInvalid))
        await expect(editing(t)).toHaveCount(1)
    })

test('a click in the input, during an edit that changed nothing, leaves the list open and usable', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { whitelist: ['b', 'c'], dropdown: { enabled: 0 } }))

    await t.tag('a').dblclick()
    await t.listReady()
    await t.input.click()

    await expect(t.input).toBeFocused()
    expect(await t.events('dropdown:hide')).toEqual([])
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(t.tags).toHaveCount(2)
})

// each row: where the user is when the list opens, and the tags after Enter on its first suggestion
for (const { where, texts } of [
    { where: 'in the input', texts: ['a!', 'b', 'kenny'] },
    { where: 'back in the tag', texts: ['kenny', 'b'] },
])
    test(`#1670 while a refused edit is open, a suggestion chosen ${where} goes there`, async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['kenny'], dropdown: { enabled: 1 }, validate: data => !/!|^k$/.test(data.value) }))

        await t.tag('a').dblclick()
        await page.keyboard.type('!')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)

        await t.input.focus()
        if (where == 'back in the tag') {
            await t.tag('a!').locator(sel.tagText).click()
            await page.keyboard.press('ControlOrMeta+a')
        }
        await page.keyboard.type('k')
        await t.listReady()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')

        await expect(t.tags).toHaveText(texts)
    })

test('#1675 with `a11y.focusableTags`, Enter on a tag whose refused edit is still open goes on with it, and Escape brings the old tag back', async ({ mount, page }) => {
    const t = await mount('<input value="a,b,cc">', el => new Tagify(el, { a11y: { focusableTags: true } }))

    await retype(t, 'cc', 'b')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
    await t.tags.nth(2).focus()
    await page.keyboard.press('Enter')
    await expect(t.tags.nth(2).locator(sel.tagText)).toBeFocused()
    expect(await t.settled(tagify => tagify.getTagTextNode(tagify.getTagElms()[2]).innerHTML)).toBe('b')
    await page.keyboard.press('Escape')

    await t.expectTags('a', 'b', 'cc')
    expect(await t.events('edit:start')).toHaveLength(1)
})

test('#1675 `replaceTag()` without data ends an edit and saves the typed text', async ({ mount, page }) => {
    const t = await mount(FIELD)

    await t.tag('a').dblclick()
    await page.keyboard.type('x')
    await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0]) })

    await t.expectTags('ax', 'b')
})

test('#1675 a saved tag with the class of an edited tag is loaded and saved', async ({ mount }) => {
    const t = await mount(`<textarea>[[{"value":"a","class":"${sel.tagEditing.slice(1)}"}]] w</textarea>`, el => new Tagify(el, { mode: 'mix' }))

    await t.run(tagify => { tagify.addTags('b') })

    await t.expectTags('a', 'b')
})

test('#1675 while the user goes on typing in a refused edit, `removeTags()` finds the tag by the value it has in `tagify.value`', async ({ mount, page }) => {
    const t = await mount('<input value="a,b">', el => new Tagify(el, { blacklist: ['ax', 'axy'] }))

    await t.tag('a').dblclick()
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
    await t.tag('ax').locator(sel.tagText).click()
    await page.keyboard.press('End')
    await page.keyboard.type('y')
    await t.run(tagify => { tagify.removeTags(tagify.value[0].value) })

    await t.expectTags('b')
})

// each row: the mode, the field, how a tag other than the edited one goes, and the field after that
for (const { mode, html, remove, field } of [
    { mode: 'normal mode', html: `<input value='[{"value":"1","name":"Ann"},{"value":"2","name":"Bob"}]'>`, remove: t => t.run(tagify => { tagify.removeTags(tagify.getTagElms()[1]) }), field: /^\[{"value":"1","name":"Ann"}\]$/ },
    { mode: 'mix mode', html: '<textarea>[[{"value":"1","name":"Ann"}]] w [[{"value":"2","name":"Bob"}]] z</textarea>', remove: t => t.run(tagify => { tagify.removeTags(tagify.getTagElms()[1]) }), field: /^.?\[\[{"value":"1","name":"Ann"}\]\] w  z\s*$/ },
    { mode: 'mix mode, by the browser', html: '<textarea>[[{"value":"1","name":"Ann"}]] w [[{"value":"2","name":"Bob"}]] z</textarea>', remove: async t => {
        await t.caret({ text: ' w' })
        await t.page.keyboard.press('Shift+End')
        await t.page.keyboard.press('Delete')
    }, field: /^.?\[\[{"value":"1","name":"Ann"}\]\] w\s*$/ },
])
    test(`#1675 text typed after a refusal is not saved while the edit is open, nor after Escape, in ${mode}`, async ({ mount, page }) => {
        const t = await mount(html, (el, mode) => new Tagify(el, { mode, tagTextProp: 'name', blacklist: ['Annz', 'Annzy', 'Annzyx'] }), mode.startsWith('mix') ? 'mix' : null)
        const saved = () => t.settled(tagify => tagify.value.map(tag => tag.name))

        await t.tag('Ann').dblclick()
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.tag('Annz').locator(sel.tagText).click()
        await page.keyboard.press('End')
        await page.keyboard.type('y')
        await expect(t.tag('Annzy')).toHaveCount(1)
        expect(await saved()).toEqual(['Ann', 'Bob'])

        await remove(t)
        await expect(t.original).toHaveValue(field)
        expect(await saved()).toEqual(['Ann'])

        await t.tag('Annzy').locator(sel.tagText).click()
        await page.keyboard.press('End')
        await page.keyboard.type('x')
        await page.keyboard.press('Escape')
        await expect(t.tags).toHaveText(['Ann'])
        expect(await saved()).toEqual(['Ann'])
        await expect(t.original).toHaveValue(field)
    })

// each row: the mode and where the caret is for Backspace, which edits the tag before it
for (const [mode, html, before] of [
    ['normal mode', '<input value="b,a">', t => t.input.focus()],
    ['mix mode', '<textarea>[[a]] w [[b]]</textarea>', t => t.caret({ after: 'a!' })],
])
    test(`#1670 with \`backspace: 'edit'\`, Backspace after a tag goes on with its refused edit, and Escape brings the old text back, in ${mode}`, async ({ mount, page }) => {
        const t = await mount(html, (el, mode) => new Tagify(el, { mode, backspace: 'edit', validate: data => data.value != 'a!' }), mode == 'mix mode' ? 'mix' : null)

        await t.tag('a').dblclick()
        await page.keyboard.type('!')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)

        await before(t)
        await page.keyboard.press('Backspace')
        await expect(t.tag('a!').locator(sel.tagText)).toBeFocused()
        await page.keyboard.press('Escape')

        await expect(t.tag('a')).toHaveCount(1)
        await expect(editing(t)).toHaveCount(0)
        await t.tag('a').dblclick()
        await expect(editing(t)).toHaveCount(1)
    })

test.describe('#1677 the end of an edit', () => {
    const FIELDS = { normal: 'a,b', mix: '[[a]] w [[b]] end', select: 'a' }
    const mountField = (mount, mode, settings = { a11y: { focusableTags: true } }) => mount(`<input value="${FIELDS[mode]}"><input id="next">`, (el, [mode, settings]) =>
        new Tagify(el, { mode: mode == 'normal' ? null : mode, ...settings }), [mode, settings])
    const nextField = t => t.page.locator('#next')

    // starts editing the tag `a` and types `text` after it. Not with Select All, which in mix mode selects the whole field
    const edit = async (t, text) => {
        await t.tag('a').locator(sel.tagText).dblclick()
        await t.page.keyboard.press('End')
        await t.page.keyboard.type(text)
        await expect(t.tag('a' + text)).toHaveCount(1)
    }

    // each row: the mode, `a11y.focusableTags`, what is typed in the tag `a`, and how the user goes to the next field
    for (const [mode, focusableTags, typed, how] of [
        ['normal', true, '', 'a click'],
        ['normal', true, 'z', 'a click'],
        ['mix', true, 'z', 'a click'],
        ['mix', false, 'z', 'a click'],
        ['select', true, '', 'a click'],
        ['select', true, 'z', 'Tab'],
    ])
        test(`leaves the focus in the next field, in ${mode} mode ${focusableTags ? 'with' : 'without'} \`a11y.focusableTags\` after ${how}, ${typed ? 'when the text changed' : 'when nothing changed'}`, async ({ mount, page }) => {
            const t = await mountField(mount, mode, { a11y: { focusableTags } })

            await edit(t, typed)
            how == 'Tab' ? await page.keyboard.press('Tab') : await nextField(t).click()
            await expect(editing(t)).toHaveCount(0)
            await page.keyboard.type('Q')

            await expect(nextField(t)).toBeFocused()
            await expect(nextField(t)).toHaveValue('Q')
            await expect(t.tags.first()).toHaveText('a' + typed)
        })

    // each row: the mode and `a11y.focusableTags`
    for (const [mode, focusableTags] of [['normal', true], ['mix', true], ['mix', false]])
        test(`leaves the caret where the user clicked in the input, in ${mode} mode ${focusableTags ? 'with' : 'without'} \`a11y.focusableTags\``, async ({ mount, page }) => {
            const t = await mountField(mount, mode, { a11y: { focusableTags } })

            await edit(t, 'z')
            // in mix mode the tags are in the input: a click at its right end is on no tag
            const { width, height } = await t.input.boundingBox()
            await t.input.click({ position: { x: width - 2, y: height / 2 } })
            await expect(editing(t)).toHaveCount(0)
            await page.keyboard.type('Q')

            await expect(t.input).toBeFocused()
            await expect(t.input).toHaveText(/Q$/)
            await expect(t.tags).toHaveText(['az', 'b'])
        })

    // each row: how the edit ends, the text of the tag that has the focus then, and the mode
    for (const [how, focused, end, mode = 'normal'] of [
        ['a click on another tag focuses that tag', 'b', t => t.tag('b').click()],
        ['Enter focuses the edited tag', 'az', t => t.page.keyboard.press('Enter')],
        ['a click on the edge of the edited tag focuses that tag', 'az', t => t.tag('az').click({ position: { x: 2, y: 2 } })],
        ['a right-click in the list, which closes, focuses the edited tag', 'az', t => t.suggestion('azure').click({ button: 'right' })],
        ['a click on the padding of the field focuses the edited tag in mix mode', 'az', t => t.scope.click({ position: { x: 5, y: 5 } }), 'mix'],
        ['a click on the padding of the field focuses the edited tag in select mode', 'az', t => t.scope.click({ position: { x: 5, y: 5 } }), 'select'],
    ])
        test(`with \`a11y.focusableTags\`, by ${how}`, async ({ mount }) => {
            const t = await mountField(mount, mode, { a11y: { focusableTags: true }, whitelist: ['azure'], dropdown: { enabled: how.includes('list') ? 1 : 9 } })

            await t.scope.evaluate(scope => { scope.style.padding = '30px' })
            await edit(t, 'z')
            await end(t)

            await expect(editing(t)).toHaveCount(0)
            await expect(t.tag(focused)).toBeFocused()
        })

    test('with `a11y.focusableTags`, by a click on the padding of the field focuses the input in normal mode', async ({ mount }) => {
        const t = await mountField(mount, 'normal')

        await t.scope.evaluate(scope => { scope.style.padding = '30px' })
        await edit(t, 'z')
        await t.scope.click({ position: { x: 5, y: 5 } })

        await expect(t.input).toBeFocused()
        await t.expectTags('az', 'b')
    })

    test('with `a11y.focusableTags` and `focusable: false`, by a click on the padding of the field focuses the edited tag', async ({ mount }) => {
        const t = await mountField(mount, 'normal', { a11y: { focusableTags: true }, focusable: false })

        await t.scope.evaluate(scope => { scope.style.padding = '30px' })
        await edit(t, 'z')
        await t.scope.click({ position: { x: 5, y: 5 } })

        await expect(t.tag('az')).toBeFocused()
        await t.expectTags('az', 'b')
    })

    test('with `a11y.focusableTags`, by a click on a refused duplicate that the edit makes valid focuses that tag', async ({ mount }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, { keepInvalidTags: true, a11y: { focusableTags: true } }))

        await expect(t.invalidTags).toHaveCount(1)
        await t.tags.first().locator(sel.tagText).dblclick()
        await t.page.keyboard.press('End')
        await t.page.keyboard.type('z')
        await t.tags.nth(1).click()

        await t.expectTags('az', 'a')
        await expect(t.tags.nth(1)).toBeFocused()
    })

    test('by a click on a field inside a refused duplicate that the edit makes valid does not let Delete remove that tag', async ({ mount }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, { keepInvalidTags: true }))

        await expect(t.invalidTags).toHaveCount(1)
        await t.tags.nth(1).evaluate(tag => tag.append(document.createElement('input')))
        await t.tags.first().locator(sel.tagText).dblclick()
        await t.page.keyboard.press('End')
        await t.page.keyboard.type('z')
        await t.tags.nth(1).locator('input').click()
        await t.expectTags('az', 'a')
        await t.page.keyboard.press('Delete')

        await t.expectTags('az', 'a')
    })

    test('with `a11y.focusableTags`, by a click on a refused duplicate that a listener replaces too focuses that tag', async ({ mount }) => {
        const t = await mount('<input value="a,a">', el => {
            const tagify = new Tagify(el, { keepInvalidTags: true, a11y: { focusableTags: true } })
            tagify.on('edit:updated', () => {
                const refusedTag = tagify.getTagElms()[1]
                tagify.replaceTag(refusedTag, { ...tagify.getSetTagData(refusedTag), note: 1 })
            })
            return tagify
        })

        await expect(t.invalidTags).toHaveCount(1)
        await t.tags.first().locator(sel.tagText).dblclick()
        await t.page.keyboard.press('End')
        await t.page.keyboard.type('z')
        await t.tags.nth(1).click()

        await t.expectTags('az', 'a')
        await expect(t.tags.nth(1)).toBeFocused()
    })

    test('with `a11y.focusableTags`, by a click on a refused duplicate that the edit makes valid leaves the focus in the field that a listener focused', async ({ mount }) => {
        const t = await mount('<input value="a,a"><input id="next">', el => {
            const tagify = new Tagify(el, { keepInvalidTags: true, a11y: { focusableTags: true } })
            tagify.on('edit:updated', () => document.querySelector('#next').focus())
            return tagify
        })

        await expect(t.invalidTags).toHaveCount(1)
        await t.tags.first().locator(sel.tagText).dblclick()
        await t.page.keyboard.press('End')
        await t.page.keyboard.type('z')
        await t.tags.nth(1).click()

        await t.expectTags('az', 'a')
        await expect(t.page.locator('#next')).toBeFocused()
    })

    // Chromium and WebKit select the whole field (#368). Each row: what the user did in the tag before
    for (const [after, act] of [
        ['', () => {}],
        [' after a right-click', async (t, tag) => { await tag.click({ button: 'right' }) }],
    ])
        test(`with \`a11y.focusableTags\`, by Select All in mix mode${after} does not let the next key remove another tag`, async ({ mount, page }) => {
            const t = await mountField(mount, 'mix')

            await edit(t, 'z')
            await act(t, t.tag('az').locator(sel.tagText))
            // longer than a press counts: the time a user needs for the next key
            await t.settled(() => {})
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press('Backspace')

            await expect(t.tag('az')).toHaveCount(0)
            expect(await t.settled(tagify => tagify.value.map(tag => tag.value))).toContain('b')
        })

    test('by a click on a button that adds a tag, in mix mode, adds it after the edited tag', async ({ mount, page }) => {
        const t = await mountField(mount, 'mix', {})

        await t.run(tagify => {
            const button = document.body.appendChild(document.createElement('button'))
            button.onclick = () => tagify.addMixTags([{ value: 'x' }])
        })
        await edit(t, 'z')
        await page.locator('button').click()

        await expect(t.tags).toHaveText(['az', 'x', 'b'])
    })

    test('by Enter, in mix mode, puts the caret after the edited tag', async ({ mount, page }) => {
        const t = await mountField(mount, 'mix', {})

        await edit(t, 'z')
        await page.keyboard.press('Enter')
        await expect(t.input).toBeFocused()
        await page.keyboard.type('Q')

        await expect(t.input).toHaveText(/azQ w/)
    })

    test('by a click on the × of another tag, in mix mode, lets the user type on in the field', async ({ mount, page }) => {
        const t = await mountField(mount, 'mix', {})

        await edit(t, 'z')
        await t.tag('b').locator(sel.tagX).click()
        await expect(t.tags).toHaveText(['az'])
        await page.keyboard.type('Q')

        await expect(t.input).toHaveText(/Q/)
    })

    // each row: what is typed in the tag
    for (const typed of ['', 'z'])
        test(`leaves the focus in the next field when the program put a <br> right before the tag, ${typed ? 'when the text changed' : 'when nothing changed'}`, async ({ mount, page }) => {
            const t = await mount('<input value="text [[a]] end"><input id="next">', el => new Tagify(el, { mode: 'mix' }))

            await t.run(tagify => { tagify.getTagElms()[0].before(document.createElement('br')) })
            await edit(t, typed)
            await nextField(t).click()
            await expect(editing(t)).toHaveCount(0)
            await page.keyboard.type('Q')

            await expect(nextField(t)).toHaveValue('Q')
        })

    test('leaves the focus in the next field when a listener of "edit:beforeUpdate" fills in the emptied tag', async ({ mount, page }) => {
        const t = await mountField(mount, 'normal')

        await t.run(tagify => { tagify.on('edit:beforeUpdate', e => { e.detail.data.value = 'c' }) })
        await edit(t, '')
        await page.keyboard.press('Backspace')
        await nextField(t).click()

        await t.expectTags('c', 'b')
        await expect(nextField(t)).toBeFocused()
    })
})

test.describe('#1771 the field of a tag that is itself a web component, clicked while the tag is edited', () => {
    // every tag is a web component, with a field that holds `12` in its shadow root. It keeps the text of the field in an attribute
    // of its own, `quantity`, and shows what that says. The tag of the text `link` is an <a>, that of `ano` has other classes and an <i> more
    const mountComponentTags = (mount, settings, value = 'a') => mount(`<textarea>${value}</textarea>`, (el, settings) => {
        customElements.get('qty-tag') || customElements.define('qty-tag', class extends HTMLElement {
            static observedAttributes = ['quantity']

            constructor(){
                super()
                this.attachShadow({ mode: 'open' }).innerHTML = '<slot></slot><input class="qty" value="12">'
                this.field = this.shadowRoot.querySelector('.qty')
                this.field.oninput = () => this.setAttribute('quantity', this.field.value)
            }

            attributeChangedCallback(name, before, quantity){
                if( this.field.value != quantity ) this.field.value = quantity
            }
        })

        return new Tagify(el, {
            whitelist: ['banana'],
            ...settings,
            hooks: { suggestionClick: () => new Promise((resolve, reject) => window.refuse = reject) },
            templates: {
                tag(data, { settings: { classNames, mode } }){
                    const name = data.value == 'link' ? 'a' : 'qty-tag'
                    return `<${name} class="${classNames.tag} loading ${data.value == 'ano' ? 'no' : 'yes'}" contenteditable="false" tabindex="-1" ${data.value == 'ano' ? '' : 'data-yes'} ${this.getAttributes(data)}><div style="padding: 0 20px"><span ${mode == 'select' ? 'contenteditable="true"' : ''} class="${classNames.tagText}">${data.value}</span></div>${data.value == 'ano' ? '<i>!</i>' : ''}</${name}>`
                },
            },
        })
    }, settings)

    const qty = t => t.tags.locator('.qty')

    // fills the field, and then starts an edit of the tag and types `typed` at the end of its text
    const fillAndEdit = async (t, typed) => {
        const text = t.tags.locator(sel.tagText)

        await qty(t).evaluate(field => {
            field.value = '777'
            field.dispatchEvent(new Event('input'))
        })
        await (await t.run(tagify => tagify.settings.mode) == 'select' ? text.click() : text.dblclick())
        await expect(editing(t)).toHaveCount(1)
        // a click on the text of a select-mode value does not put the caret at its end in every engine
        await text.evaluate(text => getSelection().collapse(text, text.childNodes.length))
        await t.page.keyboard.type(typed)
    }

    const MIX = 'hi [[{"value":"a"}]] yo',
          SELECT = { mode: 'select', dropdown: { enabled: false } }

    // each row: the settings, the original value, and what is typed in the tag
    for (const [what, settings, value, typed] of [
        ['a changed text', {}, 'a', 'x'],
        ['nothing changed', {}, 'a', ''],
        ['a changed text, in mix mode', { mode: 'mix' }, MIX, 'x'],
        ['a changed text, in select mode', SELECT, 'a', 'x'],
        ['nothing changed, in select mode', SELECT, 'a', ''],
    ])
        test(`keeps its text and gets the focus, with ${what}`, async ({ mount, page }) => {
            const t = await mountComponentTags(mount, settings, value)

            // twice: the tag is still the same element in the second edit
            for (const [more, content, text] of [['8', '7778', 'a' + typed], ['9', '7779', 'a' + typed + typed]]) {
                await fillAndEdit(t, typed)
                await qty(t).click()
                await expect(editing(t)).toHaveCount(0)
                await expect(qty(t)).toBeFocused()
                await page.keyboard.press('End')
                await page.keyboard.type(more)

                await expect(qty(t)).toHaveValue(content)
                await expect(t.tags.locator(sel.tagText)).toHaveText(text)
                expect(await t.settled(tagify => tagify.value.map(tag => tag.value))).toEqual([text])
            }
        })

    for (const typed of ['x', ''])
        test(`the tag keeps what the web component changed on it, with ${typed ? 'a changed text' : 'nothing changed'}`, async ({ mount }) => {
            const t = await mountComponentTags(mount)

            await t.tags.evaluate(tag => {
                tag.classList.replace('loading', 'ready')
                tag.setAttribute('role', 'group')
                tag.removeAttribute('tabindex')
                tag.insertAdjacentHTML('beforeend', '<small>kg</small>')
            })
            await fillAndEdit(t, typed)
            await qty(t).click()

            await t.expectTags('a' + typed)
            await expect(t.tags).toHaveClass(/ready/)
            await expect(t.tags).not.toHaveClass(/loading/)
            await expect(t.tags).toHaveAttribute('role', 'group')
            await expect(t.tags).not.toHaveAttribute('tabindex')
            await expect(t.tags.locator('small')).toHaveText('kg')
            await expect(t.tags).toHaveAttribute('title', 'a' + typed)
        })

    test('the tag gets what the template gives only for the new text, and keeps the class of the web component', async ({ mount }) => {
        const t = await mountComponentTags(mount)

        await t.tags.evaluate(tag => tag.classList.add('ready'))
        await fillAndEdit(t, 'no')
        await qty(t).click()

        await t.expectTags('ano')
        await expect(t.tags).toHaveClass(/ready/)
        await expect(t.tags).toHaveClass(hasClass('.no'))
        await expect(t.tags).not.toHaveClass(hasClass('.yes'))
        await expect(t.tags).not.toHaveAttribute('data-yes')
        await expect(t.tags.locator('i')).toHaveText('!')
        await expect(qty(t)).toHaveValue('777')
    })

    // each row: the mode, and its settings
    for (const [mode, settings] of [['normal', {}], ['select', SELECT]])
        test(`a × of the web component's own gets the first click, in ${mode} mode`, async ({ mount, page }) => {
            const t = await mountComponentTags(mount, settings)

            await t.tags.evaluate((tag, tagX) => {
                const button = tag.shadowRoot.appendChild(document.createElement('button'))

                window.clicks = 0
                button.className = tagX
                button.textContent = 'x'
                button.onclick = () => window.clicks++
            }, sel.tagX.slice(1))
            await fillAndEdit(t, 'x')
            await t.tags.locator(sel.tagX).click()

            expect(await page.evaluate(() => window.clicks)).toBe(1)
            await expect(qty(t)).toHaveValue('777')
        })

    test('a text element that the web component makes itself: an edit that changes nothing ends', async ({ mount }) => {
        const t = await mount('<input value="a">', el => {
            customElements.get('self-tag') || customElements.define('self-tag', class extends HTMLElement {
                connectedCallback(){
                    this.firstChild || (this.innerHTML = `<div><span class="tagify__tag-text">${this.title}</span></div><input class="qty">`)
                }
            })

            return new Tagify(el, { templates: {
                tag(data, { settings: { classNames } }){
                    return `<self-tag class="${classNames.tag}" contenteditable="false" ${this.getAttributes(data)}></self-tag>`
                },
            } })
        })

        await fillAndEdit(t, '')
        await qty(t).click()

        await expect(editing(t)).toHaveCount(0)
        await expect(qty(t)).toBeFocused()
        await expect(qty(t)).toHaveValue('777')
    })

    test('a new tag of `addEmptyTag()`, whose text element the web component makes only while there is no text, is saved', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            customElements.get('empty-tag') || customElements.define('empty-tag', class extends HTMLElement {
                connectedCallback(){
                    this.querySelector('.tagify__tag-text') || (this.firstElementChild.innerHTML = '<span class="tagify__tag-text"></span>')
                    this.querySelector('.qty') || this.insertAdjacentHTML('beforeend', '<input class="qty">')
                }
            })

            return new Tagify(el, { templates: {
                tag(data, { settings: { classNames } }){
                    return `<empty-tag class="${classNames.tag}" contenteditable="false"><div>${data.value ? `<span class="${classNames.tagText}">${data.value}</span>` : ''}</div></empty-tag>`
                },
            } })
        })

        await t.run(tagify => { tagify.addEmptyTag() })
        await expect(editing(t)).toHaveCount(1)
        await page.keyboard.type('new')
        await qty(t).click()

        await t.expectTags('new')
        await expect(editing(t)).toHaveCount(0)
    })

    // each row: the settings, the original value, and what makes the refused `b` allowed. Its component has the text of its field, a class and a `role` on its tag
    for (const [what, settings, value, allow] of [
        ['', {}, 'a,b', t => t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })],
        [', in mix mode', { mode: 'mix' }, 'hi [[{"value":"a"}]] and [[{"value":"b"}]] yo', t => t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })],
        [' by an edit of the other tag', {}, 'a,b', async t => { await t.tags.first().locator(sel.tagText).dblclick(); await t.page.keyboard.press('End'); await t.page.keyboard.type('c\n') }],
    ])
        test(`#1785 keeps its text, and the focus, when the refused tag becomes allowed${what}`, async ({ mount, page }) => {
            const t = await mountComponentTags(mount, { keepInvalidTags: true, editTags: { keepInvalid: false }, ...settings }, value)
            const refused = t.tags.last()

            await refused.locator(sel.tagText).dblclick()
            await page.keyboard.press('End')
            await page.keyboard.press('Backspace')
            await page.keyboard.type('a\n')
            await expect(refused).toHaveClass(/tagify--notAllowed/)
            await refused.evaluate(tag => {
                tag.classList.replace('loading', 'ready')
                tag.setAttribute('role', 'group')
            })
            await refused.locator('.qty').click()
            await page.keyboard.press('End')
            await page.keyboard.type('7')

            await allow(t)

            await expect(refused).not.toHaveClass(/tagify--notAllowed/)
            await expect(refused).not.toHaveClass(/loading/)
            await expect(refused).toHaveClass(/ready/)
            await expect(refused).toHaveAttribute('role', 'group')
            await expect(refused).toHaveAttribute('title', 'a')
            await expect(refused).not.toHaveAttribute('aria-invalid')
            await expect(refused.locator('.qty')).toHaveValue('127')
            if( !what.includes('edit') )
                await expect(refused.locator('.qty')).toBeFocused()
            expect((await t.settled(tagify => tagify.value.map(tag => tag.value))).at(-1)).toBe('a')
        })

    // each row: the `title` that the template prints on the tag, if any, and whether it prints the `class` of the data
    for (const [title, printsClass] of [['note', true], [null, true], [null, false]])
        test(`#1785 without a shadow root, a field that the web component adds to its tag stays when the refused tag becomes allowed, with ${title ? 'a' : 'no'} \`title\` and ${printsClass ? 'the' : 'no'} \`class\` in the template`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', (el, [title, printsClass]) => {
                customElements.get('light-tag') || customElements.define('light-tag', class extends HTMLElement {
                    connectedCallback(){
                        this.querySelector('.qty') || this.insertAdjacentHTML('beforeend', '<input class="qty">')
                    }
                })

                return new Tagify(el, { keepInvalidTags: true, templates: {
                    tag(data, { settings: { classNames } }){
                        return `<light-tag class="${classNames.tag} ${printsClass && data.class || ''}" contenteditable="false" ${title ? `title="${title}"` : ''}><div><span class="${classNames.tagText}">${data.value}</span></div></light-tag>`
                    },
                } })
            }, [title, printsClass])

            await t.run(tagify => { tagify.addTags(['a']) })
            // Escape, after the app set data during the edit, marks the refused tag also when the template prints no `class`
            await t.tags.last().locator(sel.tagText).dblclick()
            await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[1], { unit: 'kg' }) })
            await page.keyboard.press('Escape')
            await expect(t.tags.last()).toHaveClass(/tagify--notAllowed/)
            await qty(t).last().click()
            await page.keyboard.type('127')
            // Tagify writes the reason on the tag
            await t.run(tagify => {
                tagify.reCheckInvalidTags()
                tagify.removeTags(tagify.getTagElms()[0])
            })

            await t.expectTags('a')
            await expect(t.tags).not.toHaveClass(/tagify--notAllowed/)
            await expect(qty(t)).toHaveValue('127')
            expect(await t.tags.getAttribute('title')).toBe(title)
        })

    // each: the `title` that the template prints on the tag, if any
    for (const title of ['note', null])
        test(`without a shadow root, a field that the web component adds to its tag keeps its text and gets the focus, with ${title ? 'a' : 'no'} \`title\` in the template`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', (el, title) => {
                customElements.get('light-tag') || customElements.define('light-tag', class extends HTMLElement {
                    connectedCallback(){
                        this.querySelector('.qty') || this.insertAdjacentHTML('beforeend', '<input class="qty">')
                    }
                })

                return new Tagify(el, { templates: {
                    tag(data, { settings: { classNames } }){
                        return `<light-tag class="${classNames.tag}" contenteditable="false" ${title ? `title="${title}"` : ''}><div><span class="${classNames.tagText}">${data.value}</span></div></light-tag>`
                    },
                } })
            }, title)

            await fillAndEdit(t, 'x')
            await qty(t).click()
            await page.keyboard.press('End')
            await page.keyboard.type('8')

            await expect(qty(t)).toHaveValue('7778')
            await t.expectTags('ax')
            expect(await t.tags.getAttribute('title')).toBe(title)
        })

    // each row: how the refused text is corrected, and the text it leaves
    for (const [how, keys, text] of [['another text', ['Backspace', 'y'], 'ay'], ['the text from before', ['Backspace'], 'a']])
        test(`keeps what was typed in it while a refused edit was open, corrected to ${how}`, async ({ mount, page }) => {
            const t = await mountComponentTags(mount, { blacklist: ['ax'] })

            await fillAndEdit(t, 'x')
            await qty(t).click()
            await page.keyboard.press('End')
            await page.keyboard.type('8')
            await expect(editing(t)).toHaveCount(1)
            await t.tags.locator(sel.tagText).click()
            await page.keyboard.press('End')
            for (const key of keys) await page.keyboard.press(key)
            await qty(t).click()

            await t.expectTags(text)
            await expect(editing(t)).toHaveCount(0)
            await expect(qty(t)).toHaveValue('7778')
            await expect(t.tags).not.toHaveClass(hasClass(sel.tagInvalid))
            await expect(t.tags).toHaveAttribute('title', text)
        })

    test('keeps its text when a late `suggestionClick` hook refuses the suggestion chosen before', async ({ mount, page }) => {
        const t = await mountComponentTags(mount, { dropdown: { enabled: 1 } }, 'b')

        await fillAndEdit(t, 'an')
        await choose(t, 'banana', 'click')
        await qty(t).click()
        await page.evaluate(() => window.refuse())

        await t.expectTags('ban')
        await expect(qty(t)).toHaveValue('777')
        await expect(qty(t)).toBeFocused()
    })

    test('a refused tag, corrected and left for that field, is not taken away', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mountComponentTags(mount, { blacklist: ['b'] }, '')

        await t.pauseClock()
        await t.run(tagify => { tagify.addTags('b') })
        await fillAndEdit(t, 'x')
        await qty(t).click()
        await page.clock.runFor(1500)
        await t.resumeClock()

        await t.expectTags('bx')
    })

    test('gives the focus to the tag, with `a11y.focusableTags`, when the template gives the new text another kind of element', async ({ mount }) => {
        const t = await mountComponentTags(mount, { a11y: { focusableTags: true } }, 'lin')

        await fillAndEdit(t, 'k')
        await qty(t).click()

        await t.expectTags('link')
        await expect(t.tags).toBeFocused()
    })

    test('a click on the edge of the tag, in mix mode, still puts the caret after the tag', async ({ mount, page }) => {
        const t = await mountComponentTags(mount, { mode: 'mix' }, MIX)

        await fillAndEdit(t, 'x')
        await t.tags.click({ position: { x: 4, y: 8 } })
        await expect(t.input).toBeFocused()
        await page.keyboard.type('Q')

        await expect(t.original).toHaveValue(/"value":"ax"[^\]]*\]\]Q/)
    })
})

test.describe('#1786 data that the app sets on a tag while it is edited, with `getSetTagData()`,', () => {
    // each tag has a field of its own, whose number the app keeps in the tag's data. The class shows whether a tag was rendered again
    const mountQuantityTags = (mount, value, settings) => mount('<input>', (el, [value, settings]) => {
        el.value = value

        const tagify = new Tagify(el, { blacklist: ['ax'], ...settings, templates: {
            tag(data, { settings: { classNames } }){
                return `<tag class="${classNames.tag} ${data.class ?? ''}" contenteditable="false" ${this.getAttributes(data)}>
                    <div><span class="${classNames.tagText}">${data.name ?? data.value}</span></div><input class="qty" value="${data.quantity ?? ''}">
                </tag>`
            }
        } })

        tagify.DOM.scope.addEventListener('input', e => {
            if (e.target.className == 'qty') tagify.getSetTagData(e.target.closest('tag'), { quantity: e.target.value })
        })
        return tagify
    }, [value, settings])

    const qty = t => t.scope.locator('.qty').last()
    const text = t => t.tags.last().locator(sel.tagText)

    // the tags as the original field holds them, which are the same in `tagify.value`
    async function saved(t) {
        const [field, value] = await t.settled(tagify => [tagify.DOM.originalInput.value, tagify.getCleanValue()])
        const tags = [JSON.parse(field.match(/\[\[(.*)\]\]/)?.[1] ?? field)].flat()

        expect(value).toEqual(tags)
        return tags
    }

    // the user types an `x` in the text of the last tag, which is refused, and then a number in its field, which leaves the edit open
    async function refuseAndCount(t, page) {
        await text(t).dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('x')
        await qty(t).click()
        await page.keyboard.press('End')
        await page.keyboard.type('8')
        await expect(editing(t)).toHaveCount(1)
        await text(t).click()
        await page.keyboard.press('End')
    }

    const refuseAgain = async (t, page) => {
        await page.keyboard.press('Enter')
        await expect(text(t)).not.toBeFocused()
        await text(t).click()
        await page.keyboard.press('End')
    }

    // each row: how the refused edit ends, what the user does, and the text it leaves
    const ends = [
        ['is corrected', ['Backspace', 'y', 'Enter'], 'ay'],
        ['is refused again and then corrected', [refuseAgain, 'Backspace', 'y', 'Enter'], 'ay'],
        ['gets its old text back', ['Backspace', 'Enter'], 'a'],
        ['is dropped with Escape', ['Escape'], 'a'],
    ]

    for (const mode of [undefined, 'mix'])
        for (const [before, after] of mode ? [['3', '38']] : [['3', '38'], [undefined, '8']])
            for (const [how, actions, value] of ends)
                test(`is saved when a refused edit ${how}, in ${mode ?? 'normal'} mode, on a tag ${before ? 'with' : 'without'} such data before`, async ({ mount, page }) => {
                    const tag = JSON.stringify({ value: 'a', quantity: before })
                    const t = await mountQuantityTags(mount, mode ? `[[${tag}]]` : `[${tag}]`, { mode })

                    await refuseAndCount(t, page)
                    for (const action of actions) typeof action == 'string' ? await page.keyboard.press(action) : await action(t, page)

                    await expect(editing(t)).toHaveCount(0)
                    await expect(qty(t)).toHaveValue(after)
                    expect(await saved(t)).toEqual([{ value, quantity: after }])
                })

    // each row: how the refused text is corrected, and the text it leaves
    for (const [how, keys, value] of [['another text', ['Backspace', 'y'], 'ay'], ['the text from before', ['Backspace'], 'a']])
        test(`is saved, and its field keeps the focus, when a refused edit is corrected to ${how} and left for that field`, async ({ mount, page }) => {
            const t = await mountQuantityTags(mount, '[{"value":"a","quantity":"3"}]')

            await refuseAndCount(t, page)
            for (const key of keys) await page.keyboard.press(key)
            await qty(t).click()
            await expect(editing(t)).toHaveCount(0)
            await expect(qty(t)).toBeFocused()
            await page.keyboard.press('End')
            await page.keyboard.type('9')

            await expect(qty(t)).toHaveValue('389')
            expect((await t.run(tagify => tagify.getCleanValue([tagify.getSetTagData(tagify.getTagElms()[0])])))[0]).toEqual({ value, quantity: '389' })
            await expect(t.tags).not.toHaveClass(hasClass(sel.tagInvalid))
            await expect(t.tags).toHaveAttribute('title', value)
        })

    // each row: the mode, and the text that is typed after the `a` while the app sets the data. An `x` is refused
    for (const [mode, typed, value] of [[undefined, 'y', 'ay'], [undefined, 'x', 'a'], ['select', 'y', 'ay'], ['select', 'x', 'a']])
        test(`is saved with \`editTags: { keepInvalid: false }\` when the text is ${typed == 'x' ? 'refused' : 'allowed'}, in ${mode ?? 'normal'} mode`, async ({ mount, page }) => {
            const t = await mountQuantityTags(mount, '[{"value":"a","quantity":"3"}]', { mode, editTags: { keepInvalid: false } })

            await text(t).dblclick()
            await page.keyboard.press('End')
            await page.keyboard.type(typed)
            await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[0], { quantity: '38' }) })
            await page.keyboard.press('Enter')

            await expect(editing(t)).toHaveCount(0)
            await expect(qty(t)).toHaveValue('38')
            expect(await saved(t)).toEqual([{ value, quantity: '38' }])
        })

    test('is saved when a duplicate whose refused edit is open becomes allowed', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, 'a', { keepInvalidTags: true })

        await t.run(tagify => { tagify.addTags('a') })
        await refuseAndCount(t, page)
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await t.expectTags('a')
        expect(await saved(t)).toEqual([{ value: 'a', quantity: '8' }])
    })

    test('is given to `transformTag` when a suggestion is chosen', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            el.value = '[{"value":"a","quantity":"3"}]'
            return new Tagify(el, {
                whitelist: ['banana'],
                dropdown: { enabled: 1 },
                transformTag(data, before) { if (before) data.quantity = before.quantity },
            })
        })

        await text(t).dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('ban')
        await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[0], { quantity: '38' }) })
        await choose(t, 'banana', 'click')

        await t.expectTags('banana')
        expect(await saved(t)).toEqual([{ value: 'banana', quantity: '38' }])
    })

    test('leaves the `value` that the app set while the text was edited, with `tagTextProp`', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, '[{"value":"new","name":"a"}]', { tagTextProp: 'name' })

        await text(t).dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('y')
        await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[0], { value: 'id-7' }) })
        await page.keyboard.press('Enter')

        await expect(editing(t)).toHaveCount(0)
        expect(await saved(t)).toEqual([{ value: 'id-7', name: 'ay' }])
    })

    test('is saved when Escape drops the text of a tag without a `value`, in mix mode', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, '[[{"name":"a","quantity":"3"}]]', { mode: 'mix', tagTextProp: 'name' })

        await refuseAndCount(t, page)
        await page.keyboard.press('Escape')

        await expect(text(t)).toHaveText('a')
        expect(await saved(t)).toEqual([{ name: 'a', quantity: '38' }])
    })

    test('does not keep the edit of a kept duplicate open when its text is as before', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, '[{"value":"a"}]', { keepInvalidTags: true })

        await t.run(tagify => { tagify.addTags([{ value: 'a', quantity: '3' }]) })
        await refuseAndCount(t, page)
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Enter')

        await expect(editing(t)).toHaveCount(0)
        await expect(t.invalidTags.locator('.qty')).toHaveValue('38')
        await t.expectTags('a')
    })

    for (const hasClass of [true, false])
        test(`leaves a kept duplicate refused, with its reason, after Escape, when the template prints ${hasClass ? 'its' : 'no'} \`class\``, async ({ mount, page }) => {
            const t = await mount('<input value="a">', (el, hasClass) => new Tagify(el, { keepInvalidTags: true, templates: {
                tag(data, { settings: { classNames } }){
                    return `<tag class="${classNames.tag} ${hasClass && data.class || ''}" title="${data.title}" contenteditable="false">
                        <div><span class="${classNames.tagText}">${data.value}</span></div>
                    </tag>`
                }
            } }), hasClass)

            await t.run(tagify => {
                tagify.addTags('a')
                // Tagify marks the tag by its template only
                tagify.getTagElms()[1].classList.add(tagify.settings.classNames.tagNotAllowed)
            })
            const title = await t.tags.last().getAttribute('title')

            await text(t).dblclick()
            await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[1], { quantity: '38' }) })
            await page.keyboard.press('Escape')

            await expect(editing(t)).toHaveCount(0)
            await expect(t.invalidTags).toHaveCount(1)
            await expect(t.invalidTags).toHaveAttribute('title', title)
            await t.expectTags('a')
        })

    test('and set back after a refusal, is saved as it was when Escape ends the edit', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, '[{"value":"a","quantity":"3"}]')

        await refuseAndCount(t, page)
        await refuseAgain(t, page)
        expect(await saved(t)).toEqual([{ value: 'a', quantity: '38' }])
        await qty(t).click()
        await page.keyboard.press('End')
        await page.keyboard.press('Backspace')
        await text(t).click()
        await page.keyboard.press('Escape')

        await expect(qty(t)).toHaveValue('3')
        expect(await saved(t)).toEqual([{ value: 'a', quantity: '3' }])
    })

    for (const mode of [undefined, 'mix', 'select'])
        test(`#1793 leaves the focus in the field that is clicked at the end of the next edit, in ${mode ?? 'normal'} mode`, async ({ mount, page }) => {
            const tag = '{"value":"a","quantity":"3"}'
            const t = await mountQuantityTags(mount, mode == 'mix' ? `[[${tag}]]` : `[${tag}]`, { mode })

            await qty(t).click()
            await page.keyboard.press('End')
            await page.keyboard.type('8')

            for (const value of ['ay', 'ayz']) {
                await text(t).dblclick()
                await page.keyboard.press('End')
                await page.keyboard.type(value.at(-1))
                await qty(t).click()

                await expect(text(t)).toHaveText(value)
                await expect(qty(t)).toBeFocused()
                await page.keyboard.press('End')
                await page.keyboard.type('9')
                await page.keyboard.press('Backspace')
                await expect(qty(t)).toHaveValue('38')
                expect(await saved(t)).toEqual([{ value, quantity: '38' }])
            }
        })

    // each row: what else the template prints in the tag
    for (const [what, html] of [
        ['the text a second time', data => `<button aria-label="remove ${data.value}"></button>`],
        ['a badge for the new data', data => data.quantity ? '<div>many</div>' : ''],
    ])
        test(`leaves the text in the tag, and the focus in the clicked field, when the template prints ${what}`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', (el, html) => new Tagify(el, { templates: {
                tag(data, { settings: { classNames } }){
                    return `<tag class="${classNames.tag}" contenteditable="false">
                        ${new Function(`return (${html})`)()(data)}<div><input class="qty" value="${data.quantity ?? ''}"></div><div><span class="${classNames.tagText}">${data.value}</span></div>
                    </tag>`
                }
            } }), html.toString())

            await text(t).dblclick()
            await page.keyboard.press('End')
            await page.keyboard.type('y')
            await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[0], { quantity: '38' }) })
            await qty(t).click()

            await t.expectTags('ay')
            await expect(qty(t)).toBeFocused()
            expect(await saved(t)).toEqual([{ value: 'ay', quantity: '38' }])
        })

    for (const wasRefused of [false, true])
        test(`does not make Escape lose what the app wrote into \`tagify.value\` before the edit${wasRefused ? ', after an earlier edit that was refused' : ''}`, async ({ mount, page }) => {
            const t = await mountQuantityTags(mount, 'a')

            if (wasRefused) {
                await text(t).dblclick()
                await page.keyboard.press('End')
                await page.keyboard.type('x')
                await refuseAgain(t, page)
                await page.keyboard.press('Escape')
            }
            await t.run(tagify => { tagify.value[0].quantity = '5'; tagify.update() })
            await text(t).dblclick()
            await page.keyboard.press('Escape')

            await expect(editing(t)).toHaveCount(0)
            await t.expectTags('a')
            expect(await saved(t)).toEqual([{ value: 'a', quantity: '5' }])
        })

    for (const keepInvalid of [true, false])
        test(`is saved when a listener of "invalid" sets it at each refusal, with \`editTags: { keepInvalid: ${keepInvalid} }\``, async ({ mount, page }) => {
            const t = await mountQuantityTags(mount, 'a', { blacklist: ['ax', 'axx'], editTags: { keepInvalid } })

            await t.run(tagify => {
                tagify.on('invalid', ({ detail: { tag } }) => tagify.getSetTagData(tag, { refusals: (tagify.getSetTagData(tag).refusals || 0) + 1 }))
            })
            for (let i = 0; i < 2; i++) {
                await text(t).dblclick()
                await page.keyboard.press('End')
                await page.keyboard.type('x')
                await page.keyboard.press('Enter')
                await expect.poll(async () => (await t.events('invalid')).length).toBe(i + 1)
            }

            expect(await saved(t)).toEqual([{ value: 'a', refusals: 2 }])
        })

    test('gives the focus to the tag, with `a11y.focusableTags`, when the template then makes it another kind of element', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { a11y: { focusableTags: true }, templates: {
            tag(data, { settings: { classNames } }){
                const name = data.link ? 'a' : 'tag'
                return `<${name} class="${classNames.tag}" tabindex="-1" contenteditable="false"><div><span class="${classNames.tagText}">${data.value}</span></div><input class="qty"></${name}>`
            }
        } }))

        await text(t).dblclick()
        await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[0], { link: '/a' }) })
        await qty(t).click()

        await expect(t.tags).toBeFocused()
        expect(await t.tags.evaluate(tag => tag.nodeName)).toBe('A')
        expect(await saved(t)).toEqual([{ value: 'a', link: '/a' }])
    })

    // each row: what the template prints beside the text and the field, and its texts once the tag `a` is edited to `ay`, after the number
    // of the tag has changed from 1 to 38 without a new rendering
    for (const [what, html, texts] of [
        ['equal elements that change with the text', '<b>${data.value.length}</b><b>${data.value.length + 1}</b>', ['2', '3']],
        ['an element for the text with an equal one for the number', '<b>${data.quantity}</b><b>${data.value.length}</b>', ['1', '2']],
        ['an element for both the text and the number', '<b>${data.quantity} ${data.value}</b>', ['38 ay']],
        ['elements that the text puts in another order', '${data.value.length > 1 ? "<i></i><b>long</b>" : "<b>short</b><i></i>"}', ['long']],
    ])
        test(`does not mix up ${what}, when its field is clicked`, async ({ mount, page }) => {
            const t = await mount('<input>', (el, html) => {
                el.value = '[{"value":"a","quantity":"1"}]'
                return new Tagify(el, { templates: {
                    tag(data, { settings: { classNames } }){
                        return `<tag class="${classNames.tag}" contenteditable="false">
                            ${new Function('data', 'return `' + html + '`')(data)}<div><span class="${classNames.tagText}">${data.value}</span></div><input class="qty" value="${data.quantity}">
                        </tag>`
                    }
                } })
            }, html)

            // that order is for another path, on which a changed number counts as another field
            if (texts[0] != 'long') await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[0], { quantity: '38' }) })
            await text(t).dblclick()
            await page.keyboard.press('End')
            await page.keyboard.type('y')
            await qty(t).click()

            await t.expectTags('ay')
            await expect(qty(t)).toBeFocused()
            await expect(t.tags.locator('b')).toHaveText(texts)
        })

    test('before the edit is shown on the tag, when its field is clicked', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, '[{"value":"a","quantity":"3","class":"low"}]')

        await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[0], { quantity: '38', class: 'high' }) })
        await text(t).dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('y')
        await qty(t).click()

        await t.expectTags('ay')
        await expect(qty(t)).toBeFocused()
        await expect(t.tags).toHaveClass(/high/)
        await expect(t.tags).not.toHaveClass(/low|editable/)
        await expect(t.tags).toHaveAttribute('quantity', '38')
    })

    test('leaves an icon that the app added to the tag, when its field is clicked', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, 'a')

        await t.run(tagify => { tagify.getTagElms()[0].prepend(document.createElement('i')) })
        await qty(t).click()
        await page.keyboard.type('38')
        await text(t).dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('y')
        await qty(t).click()

        await t.expectTags('ay')
        await expect(qty(t)).toBeFocused()
        await expect(qty(t)).toHaveValue('38')
        await expect(t.tags.locator('i')).toHaveCount(1)
    })

    // each row: what the app did with the first child of the tag, whose text is that of the tag again
    for (const [what, change] of [
        ['took away a child and added another', tag => { tag.querySelector('b').remove(); tag.append(document.createElement('i')) }],
        ['moved a child behind the text', tag => { tag.querySelector('.text').after(tag.querySelector('b')) }],
    ])
        test(`leaves the text and the field in the tag, when the app ${what}`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', el => new Tagify(el, { templates: {
                tag(data, { settings: { classNames } }){
                    return `<tag class="${classNames.tag}" contenteditable="false">
                        <b class="length">${data.value.length}</b><b class="text"><span class="${classNames.tagText}">${data.value}</span></b><input class="qty">
                    </tag>`
                }
            } }))

            await t.run((tagify, change) => { new Function(`return (${change})`)()(tagify.getTagElms()[0]) }, change.toString())
            await text(t).dblclick()
            await page.keyboard.press('End')
            await page.keyboard.type('y')
            await qty(t).click()

            await t.expectTags('ay')
            await expect(qty(t)).toBeFocused()
        })

    for( const [what, getData] of [
        ['holds itself', year => { const parent = {}; parent.children = [{ parent }]; return { parent, year } }],
        ['is a date in a list', year => ({ year: [new Date(year, 5)] })],
    ])
        test(`is kept after Escape when it ${what}`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', el => new Tagify(el, { originalInputValueFormat: tags => tags.map(tag => tag.value).join() }))
            const setYear = year => t.run((tagify, [getData, year]) => {
                tagify.getSetTagData(tagify.getTagElms()[0], new Function(`return ${getData}`)()(year))
            }, [getData.toString(), year])

            await setYear(2001)
            await text(t).dblclick()
            await page.keyboard.type('x')
            await setYear(2026)
            await page.keyboard.press('Escape')

            await expect(editing(t)).toHaveCount(0)
            await expect(text(t)).toHaveText('a')
            expect(await t.run(tagify => JSON.stringify(tagify.value[0].year))).toContain('2026')
        })

    test('leaves the tag removable by its old element after Escape', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, 'a,b')

        await t.run(tagify => { window.oldTag = tagify.getTagElms()[1] })
        await text(t).dblclick()
        await t.run(tagify => { tagify.getSetTagData(window.oldTag, { quantity: '38' }) })
        await page.keyboard.press('Escape')
        await expect(qty(t)).toHaveValue('38')
        await t.run(tagify => { tagify.removeTags(window.oldTag) })

        await t.expectTags('a')
    })

    test('and a class that the app writes over that of the edit, do not let Escape save the typed text', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, 'a')

        await refuseAndCount(t, page)
        await t.run(tagify => { tagify.getTagElms()[0].className = tagify.settings.classNames.tag })
        await page.keyboard.press('Escape')

        await t.expectTags('a')
        expect(await saved(t)).toEqual([{ value: 'a', quantity: '8' }])
    })

    test('is needed to render the tag again on Escape: without it the tag comes back with what the app changed on its element', async ({ mount, page }) => {
        const t = await mountQuantityTags(mount, '[{"value":"a","meta":{"ids":[1,2]}}]')

        await t.run(tagify => { tagify.getTagElms()[0].dataset.mark = 'app' })
        await text(t).dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('x')
        await refuseAgain(t, page)
        await page.keyboard.press('Escape')

        await expect(editing(t)).toHaveCount(0)
        await t.expectTags('a')
        await expect(t.tags).toHaveAttribute('data-mark', 'app')
    })
})
