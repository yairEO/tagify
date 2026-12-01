import { test, expect, sel } from './support/fixtures'

// The code recipes of README.md, each run as the README (or the issue its FAQ links to) gives it. A title starts with
// "README:" or "FAQ:" and the heading the recipe is under

const active = new RegExp(sel.dropdownItemActive.slice(1))
const editing = new RegExp(sel.tagEditing.slice(1))
const loading = new RegExp(sel.tagLoading.slice(1))

test.describe('README: Basic Usage Examples', () => {
    const whitelist = ['foo', 'bar', 'and baz', 0, 1, 2]

    // each case: the `dropdown` settings, the text typed (none: the list opens on a click), the list then shown, the
    // suggestion clicked, and why adding it fails today (nothing when it works)
    const cases = [
        [{}, 'ba', ['bar', 'and baz'], 'and baz'],
        [{ enabled: 0 }, null, ['foo', 'bar', 'and baz', '0', '1', '2'], '1'],
        [{ enabled: 0 }, null, ['foo', 'bar', 'and baz', '0', '1', '2'], '0', 'the click on `0` adds no tag'],
    ]

    for (const [dropdown, typed, list, chosen, defect] of cases)
        test(`README: Basic Usage Examples, a whitelist of strings and numbers lists ${JSON.stringify(list)} and a click on "${chosen}" adds it`, async ({ mount }) => {
            test.fail(!!defect, defect)

            const t = await mount('<input>', (el, { whitelist, dropdown }) => new Tagify(el, { whitelist, dropdown }), { whitelist, dropdown })

            if (typed) await t.type(typed)
            else await t.input.click()

            await expect(t.suggestions).toHaveText(list)
            await t.listReady()
            await t.suggestion(chosen).click()

            await t.expectTags(chosen)
        })

    test('README: Basic Usage Examples, a whitelist object keeps its properties on the tag and in the value', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: [{ value: 'foo', id: '123', email: 'foo@whatever.com' }] }))

        await t.type('foo')
        await expect(t.suggestion('foo')).toHaveClass(active)
        await t.listReady()
        await t.press('Enter')

        await t.expectTags('foo')
        await expect(t.tag('foo')).toHaveAttribute('id', '123')
        await expect(t.tag('foo')).toHaveAttribute('email', 'foo@whatever.com')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'foo', id: '123', email: 'foo@whatever.com' }])
        await expect(t.original).toHaveValue('[{"value":"foo","id":"123","email":"foo@whatever.com"}]')
    })
})

test.describe('README: Debugging', () => {
    // creating Tagify a second time on the same field warns that it is already Tagified
    for (const [title, quiet, count] of [['`window.TAGIFY_DEBUG = false` silences the warnings of Tagify', true, 0], ['without `window.TAGIFY_DEBUG` Tagify warns', false, 1]])
        test(`README: Debugging, ${title}`, async ({ mount, page }) => {
            const warnings = []

            page.on('console', message => { if (message.type() == 'warning') warnings.push(message.text()) })

            const t = await mount('<input>', (el, quiet) => {
                if (quiet) window.TAGIFY_DEBUG = false

                const tagify = new Tagify(el)

                new Tagify(el)

                return tagify
            }, quiet)

            // console messages arrive in order: once this one is in, every earlier one is too
            await t.run(() => { console.warn('end of the test') })
            await expect.poll(() => warnings).toContain('end of the test')

            expect(warnings.filter(text => text.startsWith('[Tagify]:'))).toHaveLength(count)
        })
})

test.describe('README: Adding tags dynamically', () => {
    test('README: Adding tags dynamically, addTags() with strings adds a tag for each', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags(['banana', 'orange', 'apple']) })

        await t.expectTags('banana', 'orange', 'apple')
    })

    test('README: Adding tags dynamically, addTags() with objects keeps their properties', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags([{ value: 'banana', color: 'yellow' }, { value: 'apple', color: 'red' }, { value: 'watermelon', color: 'green' }]) })

        await t.expectTags('banana', 'apple', 'watermelon')
        await expect(t.tag('banana')).toHaveAttribute('color', 'yellow')
        await expect(t.tag('apple')).toHaveAttribute('color', 'red')
        await expect(t.tag('watermelon')).toHaveAttribute('color', 'green')
        await expect(t.original).toHaveValue('[{"value":"banana","color":"yellow"},{"value":"apple","color":"red"},{"value":"watermelon","color":"green"}]')
    })
})

test.describe('README: Output value', () => {
    test('README: Output value, a "change" listener on the original field gets the value as a string, once', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', inputElm => {
            const tagify = new Tagify(inputElm)

            window.outputs = []
            inputElm.addEventListener('change', onChange)

            function onChange(e) {
                window.outputs.push(e.target.value)
            }

            return tagify
        })

        await t.type('a')
        await t.press('Enter')
        await page.getByRole('button', { name: 'outside' }).click()
        await t.events()

        expect(await t.run(() => window.outputs)).toEqual(['[{"value":"a"}]'])
        expect(await t.run(tagify => Array.isArray(tagify.value))).toBe(true)
    })

    // each case: the field, and what is done in it
    const cases = [
        ['an initial value', '<input value="cat,dog">', async () => {}],
        ['typed tags', '<input>', async t => {
            await t.type('cat')
            await t.press('Enter')
            await t.expectTags('cat')
            await t.type('dog')
            await t.press('Enter')
        }],
    ]

    for (const [title, html, act] of cases)
        test(`README: Modify original input value format, ${title} is written to the field as "cat,dog"`, async ({ mount }) => {
            const t = await mount(html, inputElm => new Tagify(inputElm, {
                originalInputValueFormat: valuesArr => valuesArr.map(item => item.value).join(','),
            }))

            await act(t)

            await t.expectTags('cat', 'dog')
            await expect(t.original).toHaveValue('cat,dog')

            // typed one after the other, each tag may fire its own "change": the last one has the whole value
            if (html == '<input>') expect((await t.changes()).at(-1)).toBe('cat,dog')
        })
})

test('README: Ajax whitelist, with a `.catch` for the aborted requests, shows the loaded suggestions and a click adds one', async ({ mount }) => {
    const t = await mount('<input>', el => {
        // a stand-in for `fetch`: each request waits until the test answers it, and rejects as a real one does when aborted
        window.requests = []
        window.fetch = (url, { signal }) => new Promise((resolve, reject) => {
            const request = { url, resolve, aborted: false }

            window.requests.push(request)
            signal.addEventListener('abort', () => {
                request.aborted = true
                reject(new DOMException('The request was aborted', 'AbortError'))
            })
        })

        // the README's code, with the `.catch` it lacks: without it every aborted request is an uncaught error
        var input = el,
            tagify = new Tagify(input, { whitelist: [] }),
            controller

        tagify.on('input', onInput)

        function onInput(e) {
            var value = e.detail.value
            tagify.whitelist = null

            controller && controller.abort()
            controller = new AbortController()

            tagify.loading(true)

            fetch('http://get_suggestions.com?value=' + value, { signal: controller.signal })
                .then(RES => RES.json())
                .then(function (newWhitelist) {
                    tagify.whitelist = newWhitelist
                    tagify.loading(false).dropdown.show(value)
                })
                .catch(error => { if (error.name != 'AbortError') throw error })
        }

        return tagify
    })
    const requests = () => t.run(() => window.requests.map(({ url, aborted }) => ({ url, aborted })))

    await t.type('a')
    await expect.poll(requests).toEqual([{ url: 'http://get_suggestions.com?value=a', aborted: false }])
    await expect(t.scope).toHaveClass(new RegExp(sel.scopeLoading.slice(1)))
    await expect(t.dropdown).toHaveCount(0)

    await t.type('b')
    await expect.poll(requests).toEqual([
        { url: 'http://get_suggestions.com?value=a', aborted: true },
        { url: 'http://get_suggestions.com?value=ab', aborted: false },
    ])

    await t.run(() => { window.requests[1].resolve({ json: () => Promise.resolve(['abc', 'abd', 'xyz']) }) })

    await expect(t.suggestions).toHaveText(['abc', 'abd'])
    await expect(t.scope).not.toHaveClass(new RegExp(sel.scopeLoading.slice(1)))
    await t.listReady()
    await t.suggestion('abd').click()

    await t.expectTags('abd')
})

test('README: Persisted data, a field with the same `id` gets back the whitelist and the tags', async ({ mount }) => {
    test.fail(true, 'the whitelist is `[]` and there is no tag')

    const persisted = input => new Tagify(input, { id: 'test1', enforceWhitelist: true })
    const first = await mount('<input>', persisted)

    await first.run(tagify => { tagify.whitelist = ['a', 'b']; tagify.addTags(['a']) })
    await first.events()

    // the page is loaded again: localStorage stays
    const t = await mount('<input>', persisted)

    expect(await t.run(tagify => tagify.whitelist)).toEqual(['a', 'b'])
    await t.expectTags('a')
})

test('README: Edit tags, a tag with `editable: false` cannot be edited, another one can', async ({ mount }) => {
    const t = await mount(`<input value='[{"value":"foo", "editable":false}, {"value":"bar"}]'>`)

    await t.tag('foo').dblclick()
    await t.events()
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)

    await t.tag('bar').dblclick()
    await expect(t.tag('bar')).toHaveClass(editing)
    await expect(t.tag('foo')).not.toHaveClass(editing)
    await expect(t.original).toHaveValue('[{"value":"foo","editable":false},{"value":"bar"}]')
})

test.describe('README: Validations', () => {
    // the README describes this in prose and links to a jsbin; this is that code, with `check()` a promise the test settles
    for (const outcome of ['rejects', 'resolves'])
        test(`README: Validations, a tag shows the loading state while an async check runs, and the check ${outcome}`, async ({ mount }) => {
            const t = await mount('<input>', el => {
                const tagify = new Tagify(el)

                window.checks = []

                const check = () => new Promise((resolve, reject) => window.checks.push({ resolve, reject }))

                tagify.on('add', e => {
                    var tag = e.detail.tag

                    tagify.tagLoading(tag, true)
                    check()
                        .then(() => tagify.tagLoading(tag, false))
                        .catch(() => {
                            tagify.tagLoading(tag, false)
                            tagify.replaceTag(tag, { ...e.detail.data, __isValid: 'server says no' })
                        })
                })

                return tagify
            })

            await t.run(tagify => { tagify.addTags('abc') })

            await t.expectTags('abc')
            await expect(t.tag('abc')).toHaveClass(loading)
            await expect.poll(() => t.run(() => window.checks.length)).toBe(1)

            if (outcome == 'rejects') {
                await t.run(() => { window.checks[0].reject() })

                await expect(t.invalidTags).toHaveCount(1)
                await expect(t.tags).toHaveCount(1)
                await expect(t.invalidTags).not.toHaveClass(loading)
                await expect(t.invalidTags).toHaveAttribute('title', 'server says no')
                await t.expectTags()
                await expect(t.original).toHaveValue('')
            }
            else {
                await t.run(() => { window.checks[0].resolve() })

                await expect(t.tag('abc')).not.toHaveClass(loading)
                await t.expectTags('abc')
            }
        })

    test('README: Validations, the `texts` setting changes the reason given for a duplicate', async ({ mount }) => {
        const t = await mount('<input value="a">', inputElement => new Tagify(inputElement, {
            texts: {
                duplicate: 'Duplicates are not allowed',
            },
            keepInvalidTags: true,
            pattern: /^[a-z]+$/,
        }))

        await t.run(tagify => { tagify.addTags(['a', 'B1']) })

        expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([
            ['a', 'Duplicates are not allowed'],
            ['B1', 'pattern mismatch'],
        ])
        await expect(t.invalidTags).toHaveCount(2)
        expect(await t.invalidTags.evaluateAll(tags => tags.map(tag => [tag.textContent.trim(), tag.getAttribute('title')]))).toEqual([
            ['a', 'Duplicates are not allowed'],
            ['B1', 'pattern mismatch'],
        ])
        expect(await t.run(tagify => tagify.TEXTS)).toEqual({
            empty: 'empty',
            exceed: 'number of tags exceeded',
            pattern: 'pattern mismatch',
            duplicate: 'Duplicates are not allowed',
            notAllowed: 'not allowed',
        })
    })
})

test('README: Drag & Sort, updateValueByDOMTags() takes the order of the tag elements', async ({ mount }) => {
    const t = await mount('<input value="a,b,c">')

    // what the drag library does, then the README's `onDragEnd`
    await t.run(tagify => {
        const tags = tagify.getTagElms()

        tagify.DOM.scope.insertBefore(tags[2], tags[0])
        tagify.updateValueByDOMTags()
    })

    await t.expectTags('c', 'a', 'b')
    await expect(t.original).toHaveValue('[{"value":"c"},{"value":"a"},{"value":"b"}]')
    expect(await t.changes()).toEqual(['[{"value":"c"},{"value":"a"},{"value":"b"}]'])
})

test.describe('README: DOM Templates', () => {
    test('README: DOM Templates, `dropdownItemNoMatch` renders the item shown when nothing matches', async ({ mount }) => {
        const t = await mount('<input>', el => {
            // the template uses a variable `tagify`, as in the README
            var tagify = new Tagify(el, {
                whitelist: ['apple', 'banana'],
                templates: {
                    dropdownItemNoMatch: data =>
                        `<div class='${tagify.settings.classNames.dropdownItem}' value="noMatch" tabindex="0" role="option">
                            No suggestion found for: <strong>${data.value}</strong>
                        </div>`,
                },
            })

            return tagify
        })

        await t.type('zzz')

        await expect(t.suggestions).toHaveCount(1)
        await expect(t.suggestions).toHaveText('No suggestion found for: zzz')
        await expect(t.suggestions.locator('strong')).toHaveText('zzz')
        // it fires for every key that matches nothing: the last one is for the whole text
        expect((await t.events('dropdown:noMatch')).at(-1).value).toBe('zzz')
    })

    // the README's snippet, with the `}` that closes the method `tag` added (as written it is a syntax error)
    const overridden = inputElem => new Tagify(inputElem, {
        whitelist: ['a1', 'a2', 'a3', 'a4', 'a5'],
        dropdown: { enabled: 0, maxItems: 2 },
        templates: {
            tag(tagData, tagify) {
                return `<tag title="${(tagData.title || tagData.value)}"
              contenteditable='false'
              spellcheck='false'
              tabIndex="${this.settings.a11y.focusableTags ? 0 : -1}"
              class="${this.settings.classNames.tag} ${tagData.class ? tagData.class : ""}"
              ${this.getAttributes(tagData)}>
      <x title='' class="${this.settings.classNames.tagX}" role='button' aria-label='remove tag'></x>
      <div>
          <span class="${this.settings.classNames.tagText}">${tagData[this.settings.tagTextProp] || tagData.value}</span>
      </div>
    </tag>`
            },

            dropdownFooter(suggestions) {
                var hasMore = suggestions.length - this.settings.dropdown.maxItems

                return hasMore > 0
                    ? `<footer data-selector='tagify-suggestions-footer' class="${this.settings.classNames.dropdownFooter}">
            ${hasMore} more items. Refine your search.
          </footer>`
                    : ''
            },
        },
    })

    test('README: Example of overriding the `tag` template, the tags are built by it and can still be edited and removed', async ({ mount, page }) => {
        const t = await mount('<input>', overridden)

        await t.input.click()
        await t.listReady()
        await t.type('x')
        await expect(t.dropdown).toHaveCount(0)
        await t.settled(() => {})
        await t.press('Enter')
        await t.expectTags('x')
        await t.run(tagify => { tagify.addTags([{ value: 'y', class: 'mine', id: 7 }]) })

        await t.expectTags('x', 'y')
        // only the custom template puts `spellcheck` on the tag itself
        await expect(t.tag('x')).toHaveAttribute('spellcheck', 'false')
        await expect(t.tag('y')).toHaveAttribute('spellcheck', 'false')
        await expect(t.tag('y')).toHaveClass(/\bmine\b/)
        await expect(t.tag('y')).toHaveAttribute('id', '7')

        await t.tag('x').dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await t.expectTags('z', 'y')

        await t.tag('z').locator(sel.tagX).click()
        await t.expectTags('y')
    })

    test('README: Example of overriding the `tag` template, the `dropdownFooter` template tells how many more items there are', async ({ mount }) => {
        test.fail(true, 'there is no footer')

        const t = await mount('<input>', overridden)

        await t.input.click()

        await expect(t.suggestions).toHaveCount(2)
        // in Firefox, toHaveText() on a missing footer while the list is open crashes the page: count it first
        const footer = t.dropdown.locator(sel.dropdownFooter)

        await expect(footer).toHaveCount(1)
        await expect(footer).toHaveText('3 more items. Refine your search.')
    })
})

test.describe('README: Suggestions list', () => {
    test('README: Suggestions list, the settings of the example show five items on focus and keep the list open after a click', async ({ mount }) => {
        const t = await mount('<input>', input => new Tagify(input, {
            whitelist: ['aaa', 'aaab', 'aaabb', 'aaabc', 'aaabd', 'aaabe', 'aaac', 'aaacc'],
            dropdown: {
                classname: 'color-blue',
                enabled: 0,
                maxItems: 5,
                position: 'text',
                closeOnSelect: false,
                highlightFirst: true,
            },
        }))

        await t.input.click()

        await expect(t.suggestions).toHaveText(['aaa', 'aaab', 'aaabb', 'aaabc', 'aaabd'])
        await expect(t.suggestions.first()).toHaveClass(active)
        await expect(t.dropdown).toHaveClass(/\bcolor-blue\b/)

        await t.listReady()
        await t.suggestions.first().click()

        await t.expectTags('aaa')
        await expect(t.suggestions).toHaveText(['aaab', 'aaabb', 'aaabc', 'aaabd', 'aaabe'])
        await expect(t.dropdown).toBeVisible()
        await expect(t.input).toBeFocused()
    })

    test('README: Example for a suggestion item alias, `searchBy` finds an item by its alias', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: [{ value: 'Italy', code: 'IT' }, { value: 'Israel', code: 'IL', searchBy: 'holy land, desert, middle east' }, { value: 'Iceland', code: 'IS' }],
        }))

        await t.type('land midd')

        await expect(t.suggestions).toHaveText(['Israel'])
        await t.listReady()
        await t.press('Enter')

        await t.expectTags('Israel')
        await expect(t.original).toHaveValue('[{"value":"Israel","code":"IL","searchBy":"holy land, desert, middle east"}]')
    })

    // the README's whitelist, with its `dropdown.searchKeys`
    const people = el => new Tagify(el, {
        whitelist: [
            { value: 123456, nickname: 'foo', email: 'foo@mail.com' },
            { value: 987654, nickname: 'bar', email: 'bar@mail.com' },
        ],
        dropdown: { searchKeys: ['nickname', 'email'] },
    })

    test('README: Example whitelist, `searchKeys` finds an item by its nickname', async ({ mount }) => {
        const t = await mount('<input>', people)

        await t.type('foo')

        await expect(t.suggestions).toHaveText(['123456'])
        await t.listReady()
        await t.press('Enter')

        await t.expectTags('123456')
        await expect(t.original).toHaveValue('[{"value":"123456","nickname":"foo","email":"foo@mail.com"}]')
    })

    test('README: Example whitelist, `searchKeys` finds an item by its email', async ({ mount }) => {
        const t = await mount('<input>', people)

        await t.type('bar@')

        await expect(t.suggestions).toHaveText(['987654'])
    })
})

test.describe('README: Mixed-Content', () => {
    // each case: the interpolator setting (none: the default), and the characters around a tag in the field
    const cases = [
        [null, '[[', ']]'],
        [['{{', '}}'], '{{', '}}'],
    ]

    for (const [mixTagsInterpolator, before, after] of cases)
        test(`README: Mixed-Content, the prefixes "@" and "#" open the suggestions and the tags are written to the textarea between ${before} and ${after}`, async ({ mount, page }) => {
            const t = await mount('<textarea></textarea>', (el, mixTagsInterpolator) => new Tagify(el, {
                ...(mixTagsInterpolator && { mixTagsInterpolator }),
                mode: 'mix',
                pattern: /@|#/,
                whitelist: ['kenny', 'kyle', 'stan'],
            }), mixTagsInterpolator)

            await t.caret('end')
            await page.keyboard.type('hi @ke')
            await expect(t.suggestions).toHaveText(['ke', 'kenny'])
            await t.listReady()
            await t.suggestion('kenny').click()
            await t.expectTags('kenny')

            await t.settled(() => {})
            await t.forgetEvents()
            await page.keyboard.type('#st')
            await expect(t.suggestions).toHaveText(['st', 'stan'])
            await t.listReady()
            await t.suggestion('stan').click()

            await t.expectTags('kenny', 'stan')
            await expect.poll(() => t.original.evaluate(field => field.value.replace(/\s+/g, ' ').trim()))
                .toBe(`hi ${before}{"value":"kenny","prefix":"@"}${after} ${before}{"value":"stan","prefix":"#"}${after}`)
        })
})

test('README: HTML input & textarea attributes, the `pattern` attribute validates the typed tags', async ({ mount }) => {
    const t = await mount(`<input pattern='^[A-Za-z_✲ ]{1,15}$'>`)

    await t.type('abc1')
    await t.press('Enter')

    expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([['abc1', 'pattern mismatch']])
    await t.expectTags()

    await t.type('abc')
    await t.press('Enter')

    await t.expectTags('abc')
})

test.describe('README: Events', () => {
    test('README: Events, Example 1, listeners added with a chain of on() run, and off() removes one', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            var tagify = new Tagify(el)

            window.inputs = []
            window.editEvents = []

            function onInput(e) {
                window.inputs.push(e.detail.value)
            }

            tagify
                .on('input', onInput)
                .on('edit:input edit:updated edit:start edit:keydown', e => window.editEvents.push(e.type))

            // for "later in the code"
            window.unsubscribe = () => tagify.off('input', onInput) === tagify

            return tagify
        })

        await t.type('ab')
        await t.press('Enter')
        await t.expectTags('ab')

        await t.tag('ab').dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')
        await t.expectTags('abc')

        expect(await t.run(() => window.unsubscribe())).toBe(true)
        await t.type('z')
        // Tagify's own "input" event for "z" has come: the listener would have run by now
        await expect.poll(async () => (await t.events('input')).at(-1)?.value).toBe('z')

        expect(await t.run(() => window.inputs)).toEqual(['a', 'ab'])
        expect(new Set(await t.run(() => window.editEvents))).toEqual(new Set(['edit:input', 'edit:updated', 'edit:start', 'edit:keydown']))
    })

    test('README: Events, Example 2, the `callbacks` setting gets "dropdown:show" and "change" with their details', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', inputNode => {
            window.shows = []
            window.changes = []

            var tagify = new Tagify(inputNode, {
                whitelist: ['apple', 'banana'],
                dropdown: { enabled: 0 },
                callbacks: {
                    'change': e => window.changes.push(e.detail.value),
                    'dropdown:show': e => window.shows.push({ isObject: typeof e.detail == 'object', isTheInstance: e.detail.tagify === tagify }),
                },
            })

            return tagify
        })

        await t.input.click()
        await t.listReady()
        await t.suggestion('apple').click()
        await page.getByRole('button', { name: 'outside' }).click()
        await t.events()

        await t.expectTags('apple')
        expect(await t.run(() => window.shows)).toContainEqual({ isObject: true, isTheInstance: true })
        expect(await t.run(() => window.changes)).toEqual(['[{"value":"apple"}]'])
    })

    test('README: Events, "dropdown:noMatch" can set `suggestedListItems` to a default item', async ({ mount }) => {
        const t = await mount('<input>', el => {
            const tagify = new Tagify(el, { whitelist: ['apple', 'banana'] })

            tagify.on('dropdown:noMatch', () => tagify.suggestedListItems = [{ value: 'default' }])

            return tagify
        })

        await t.type('zzz')

        await expect(t.suggestions).toHaveText(['default'])
        await t.listReady()
        await t.suggestion('default').click()

        await t.expectTags('default')
    })
})

test('README: Hooks, `beforeRemoveTag` asks before a tag is removed', async ({ mount, page }) => {
    const questions = []

    // the first question is answered "Cancel", the next ones "OK"
    page.on('dialog', dialog => {
        questions.push(dialog.message())
        questions.length == 1 ? dialog.dismiss() : dialog.accept()
    })

    const t = await mount('<input value="a,b">', input => new Tagify(input, {
        hooks: {
            beforeRemoveTag: function (tags) {
                return new Promise((resolve, reject) => {
                    confirm('Remove ' + tags[0].data.value + '?')
                        ? resolve()
                        : reject()
                })
            },
        },
    }))

    await t.tag('b').locator(sel.tagX).click()
    await t.events()

    expect(questions).toEqual(['Remove b?'])
    await t.expectTags('a', 'b')
    expect(await t.events('remove')).toEqual([])

    await t.tag('b').locator(sel.tagX).click()

    await t.expectTags('a')
    expect(questions).toEqual(['Remove b?', 'Remove b?'])
    expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'b' } }])
    expect(await t.changes()).toEqual(['[{"value":"a"}]'])
})

test.describe('README: Settings', () => {
    // each case: which of the two forms of the README, and the text the suggestion then shows
    for (const [form, text] of [['function', 'To:foo@a.com'], ['string', 'foo@a.com']])
        test(`README: Settings, dropdown.mapValueTo as a ${form} sets the text of a suggestion, and the tag keeps its value`, async ({ mount }) => {
            const t = await mount('<input>', (el, form) => new Tagify(el, {
                whitelist: [{ value: 'foo', email: 'foo@a.com' }],
                dropdown: { enabled: 0, mapValueTo: form == 'function' ? data => 'To:' + data.email : 'email' },
            }), form)

            await t.input.click()

            await expect(t.suggestions).toHaveText([text])
            await t.listReady()
            await t.suggestions.first().click()

            await t.expectTags('foo')
            await expect(t.original).toHaveValue('[{"value":"foo","email":"foo@a.com"}]')
        })
})

test.describe('FAQ', () => {
    test('FAQ: Dynamic whitelist, a whitelist set on the instance is suggested', async ({ mount }) => {
        const t = await mount('<input>', tagNode => new Tagify(tagNode, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 } }))

        await t.run(tagify => { tagify.whitelist = ['foo', 'bar'] })
        await t.input.click()

        await expect(t.suggestions).toHaveText(['foo', 'bar'])
    })

    // each case: the data the FAQ shows, and the tags it gives (none for the form the FAQ calls incorrect)
    const structures = [
        [[{ id: 1, name: 'foo bar' }], []],
        [[{ id: 1, value: 1, name: 'foo bar' }], ['1']],
        [[{ value: 1, name: 'foo bar' }], ['1']],
        [[{ value: 'foo bar' }], ['foo bar']],
        [['foo bar'], ['foo bar']],
    ]

    for (const [data, tags] of structures)
        test(`FAQ: tags/whitelist data structure, addTags(${JSON.stringify(data)}) adds ${tags.length} tag`, async ({ mount }) => {
            const t = await mount('<input>')

            await t.run((tagify, data) => { tagify.addTags(data) }, data)

            await t.expectTags(...tags)
            if (!tags.length) expect(await t.events('add', 'invalid', 'change')).toEqual([])
        })

    test('FAQ: Save changes (Ex. to a server), a "change" listener on the original field saves its name and value', async ({ mount, page }) => {
        const t = await mount('<input name="tags"><button>outside</button>', el => {
            var tagify = new Tagify(el)

            // the "imaginary" function of the FAQ: it records what it would send
            window.saved = []

            async function saveToServer(name, value) {
                window.saved.push([name, value])
            }

            tagify.DOM.originalInput.addEventListener('change', onTagsChange)

            async function onTagsChange(e) {
                const { name, value } = e.target

                await saveToServer(name, value)
            }

            return tagify
        })

        await t.type('a')
        await t.press('Enter')
        await page.getByRole('button', { name: 'outside' }).click()
        await t.events()

        expect(await t.run(() => window.saved)).toEqual([['tags', '[{"value":"a"}]']])
    })

    test('FAQ: Submit on `Enter` key, Enter submits the form when no text is typed', async ({ mount }) => {
        const t = await mount('<form><input name="tags"></form>', el => {
            var tagify = new Tagify(el)
            var formElm = document.forms[0]

            // the form is not sent: its submit() counts instead
            window.submits = 0
            formElm.submit = () => window.submits++

            tagify.on('keydown', onTagifyKeyDown)

            function onTagifyKeyDown(e) {
                if (e.detail.event.key == 'Enter' &&
                    !tagify.state.inputText &&
                    !tagify.state.editing
                ) {
                    setTimeout(() => formElm.submit())
                }
            }

            return tagify
        })

        await t.type('a')
        await t.press('Enter')
        await t.events()

        await t.expectTags('a')
        expect(await t.run(() => window.submits)).toBe(0)

        await t.press('Enter')
        await t.events()

        expect(await t.run(() => window.submits)).toBe(1)
    })

    test('FAQ: Disable the automatic whitelist (suggestions) filtering, a `filterListItems` that returns the whitelist lists every item', async ({ mount }) => {
        const t = await mount('<input>', el => {
            const tagify = new Tagify(el, { whitelist: ['aaa', 'bbb', 'ccc'] })

            // the code of issue #1114, on the instance instead of a React ref
            tagify.dropdown.filterListItems = () => tagify.whitelist

            return tagify
        })

        await t.type('zz')

        await expect(t.suggestions).toHaveText(['aaa', 'bbb', 'ccc'])
        await t.listReady()
        await t.suggestion('bbb').click()

        await t.expectTags('bbb')
        expect(await t.run(tagify => tagify.whitelist)).toEqual(['aaa', 'bbb', 'ccc'])
    })
})
