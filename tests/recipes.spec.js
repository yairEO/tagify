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

    test('FAQ: Double-click tag fires both "edit" & "click" custom events, a click handler that waits 400 ms does its work after a single click and not after a double-click', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a,b">', el => {
            const tagify = new Tagify(el)
            let clickTimeout

            window.works = 0

            function work() {
                window.works++
            }

            // the working form of the issue's idea: the click waits, and the start of an edit cancels it
            tagify.on('click', () => { clearTimeout(clickTimeout); clickTimeout = setTimeout(work, 400) })
                .on('edit:start', () => clearTimeout(clickTimeout))

            return tagify
        })

        await t.tag('a').dblclick()
        await page.clock.runFor(1000)

        expect(await t.run(() => window.works)).toBe(0)
        // what the title of the FAQ says: a double-click fires both, the clicks first
        expect((await t.events('click', 'edit:start', 'dblclick')).map(event => event.type)).toEqual(['click', 'click', 'edit:start', 'dblclick'])

        await page.keyboard.press('Escape')
        await t.tag('b').click()
        await page.clock.runFor(1000)

        expect(await t.run(() => window.works)).toBe(1)
    })

    // each case: the argument given to show() (none: no argument), and the suggestions then shown
    const shown = [
        ['somevalue', ['somevalue 1', 'somevalue 2']],
        [null, ['somevalue 1', 'other', 'somevalue 2']],
    ]

    for (const [value, list] of shown)
        test(`FAQ: Manualy open the suggestions dropdown, dropdown.show.call(tagify${value ? ", '" + value + "'" : ''}) shows ${JSON.stringify(list)} without the focus, and a click adds one`, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, { whitelist: ['somevalue 1', 'other', 'somevalue 2'] }))

            await t.run((tagify, value) => { value ? tagify.dropdown.show.call(tagify, value) : tagify.dropdown.show.call(tagify) }, value)

            await expect(t.suggestions).toHaveText(list)
            await expect(t.dropdown).toBeVisible()
            await expect(t.input).not.toBeFocused()

            await t.listReady()
            await t.suggestion('somevalue 2').click()

            await t.expectTags('somevalue 2')
        })

    test('FAQ: Render your own suggestions dropdown, a list with the position "manual" moved into an element of the page filters and adds', async ({ mount, page }) => {
        const t = await mount('<input><div id="mine"></div>', el => {
            // from docs/examples/src/manual-suggestions: the issue gives no code
            var tagify = new Tagify(el, {
                whitelist: ['apple', 'banana', 'cherry'],
                dropdown: { position: 'manual', maxItems: Infinity, enabled: 0, classname: 'customSuggestionsList' },
                enforceWhitelist: true,
            })

            tagify.dropdown.show()
            document.querySelector('#mine').appendChild(tagify.DOM.dropdown)

            return tagify
        })
        // t.dropdown and t.suggestions look for the class this list does not have
        const list = page.locator('#mine .customSuggestionsList')
        const items = list.locator(sel.dropdownItem)

        await expect(items).toHaveText(['apple', 'banana', 'cherry'])
        await expect(list).not.toHaveClass(new RegExp(`\\b${sel.dropdown.slice(1)}\\b`))
        await expect(list).not.toHaveAttribute('style')

        await t.type('an')
        await expect(items).toHaveText(['banana'])
        await t.listReady()
        await items.filter({ hasText: 'banana' }).click()

        await t.expectTags('banana')
        await expect(page.locator('#mine .customSuggestionsList')).toHaveCount(1)
    })

    test.describe('FAQ: Always show dropdown', () => {
        // the reporter's settings: the maintainer gives no recipe
        const always = el => new Tagify(el, {
            dropdown: { enabled: 0 },
            enforceWhitelist: true,
            whitelist: ['A# .NET', 'A# (Axiom)', 'A-0 System', 'A+', 'A++', 'ABAP', 'ABC', 'ABC ALGOL', 'ABSET', 'ABSYS', 'ACC', 'Accent'],
        })

        test('FAQ: Always show dropdown, a click opens the list and typing filters it while the input keeps the focus', async ({ mount }) => {
            const t = await mount('<input>', always)

            await t.input.click()
            await expect(t.suggestions).toHaveCount(10)

            await t.type('ab')

            await expect(t.input).toBeFocused()
            await expect(t.input).toHaveText('ab')
            await expect(t.suggestions).toHaveText(['ABAP', 'ABC', 'ABC ALGOL', 'ABSET', 'ABSYS'])
        })

        test('FAQ: Always show dropdown, after Enter adds a suggestion ArrowDown opens the list again', async ({ mount }) => {
            const t = await mount('<input>', always)

            await t.input.click()
            await t.listReady()
            await t.press('ArrowDown')
            await t.press('Enter')

            await t.expectTags('A# (Axiom)')
            await expect(t.input).toBeFocused()

            await t.settled(() => {})
            // Tagify counts the list as open for a moment after it closed, and ArrowDown does not open it then
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
            await t.press('ArrowDown')

            await expect(t.suggestions).toHaveCount(10)
            await expect(t.suggestions.first()).toHaveText('A# .NET')
        })
    })

    test.describe('FAQ: Limit the length of a tag value (minimum & maximum)', () => {
        test('FAQ: Limit the length of a tag value (minimum & maximum), `pattern: /^.{0,20}$/` refuses a tag of 21 characters', async ({ mount }) => {
            const t = await mount('<input>', inputElm => new Tagify(inputElm, { pattern: /^.{0,20}$/ }))

            await t.run(tagify => { tagify.addTags(['a'.repeat(21), 'b'.repeat(20)]) })

            await t.expectTags('b'.repeat(20))
            expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([['a'.repeat(21), 'pattern mismatch']])
        })

        test('FAQ: Limit the length of a tag value (minimum & maximum), `pattern: /^.{3,20}$/` refuses a typed tag of 2 characters', async ({ mount }) => {
            const t = await mount('<input>', inputElm => new Tagify(inputElm, { pattern: /^.{3,20}$/ }))

            await t.type('ab')
            await expect(t.input).toHaveClass(new RegExp(sel.inputInvalid.slice(1)))
            await t.press('Enter')

            expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([['ab', 'pattern mismatch']])
            await t.expectTags()

            await t.type('abc')
            await t.press('Enter')

            await t.expectTags('abc')
        })
    })

    test('FAQ: *Mixed mode* initial value, the [[…]] of the textarea become tags', async ({ mount }) => {
        const t = await mount('<textarea>[[cartman]] and [[kyle]] do not know [[homer simpson]]</textarea>', el => new Tagify(el, {
            mode: 'mix',
            enforceWhitelist: true,
            whitelist: ['cartman', 'kyle', 'homer simpson'],
        }))

        await t.expectTags('cartman', 'kyle', 'homer simpson')
        expect(await t.input.evaluate(input => input.textContent.replace(/​/g, ''))).toBe('cartman and kyle do not know homer simpson')
        await expect(t.original).toHaveValue('[[{"value":"cartman"}]] and [[{"value":"kyle"}]] do not know [[{"value":"homer simpson"}]]')
    })

    test('FAQ: Random colors for each tag, `transformTag` gives every tag a color of its own as `--tag-bg`', async ({ mount }) => {
        const t = await mount('<input>', el => {
            // getRandomColor() of docs/examples/src/advance-options/advance-options.js
            function getRandomColor() {
                function rand(min, max) {
                    return min + Math.random() * (max - min)
                }

                var h = rand(1, 360) | 0,
                    s = rand(40, 70) | 0,
                    l = rand(65, 72) | 0

                return 'hsl(' + h + ',' + s + '%,' + l + '%)'
            }

            function transformTag(tagData) {
                tagData.color = getRandomColor()
                tagData.style = '--tag-bg:' + tagData.color
            }

            return new Tagify(el, { transformTag })
        })

        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')
        await t.run(tagify => { tagify.addTags(['b']) })

        await t.expectTags('a', 'b')

        const tags = await t.tags.evaluateAll(tags => tags.map(tag => ({
            color: tag.getAttribute('color'),
            style: tag.getAttribute('style'),
            variable: tag.style.getPropertyValue('--tag-bg'),
        })))
        const value = await t.run(tagify => tagify.value.map(({ value, color, style }) => ({ value, color, style })))
        const field = JSON.parse(await t.original.inputValue())

        for (const [index, tag] of tags.entries()) {
            expect(tag.color).toMatch(/^hsl\(\d+,\d+%,\d+%\)$/)
            expect(tag.style).toBe('--tag-bg:' + tag.color)
            expect(tag.variable).toBe(tag.color)
            expect(value[index]).toEqual({ value: ['a', 'b'][index], color: tag.color, style: tag.style })
            expect(field[index]).toEqual({ value: ['a', 'b'][index], color: tag.color, style: tag.style })
        }
    })

    test('FAQ: Format input value for server side, `originalInputValueFormat` writes the field as an array of the values', async ({ mount }) => {
        const t = await mount(`<input value='["a","b"]'>`, el => new Tagify(el, { originalInputValueFormat: v => JSON.stringify(v.map(i => i.value)) }))

        await t.expectTags('a', 'b')
        await expect(t.original).toHaveValue('["a","b"]')

        await t.type('c')
        await t.press('Enter')

        await t.expectTags('a', 'b', 'c')
        await expect(t.original).toHaveValue('["a","b","c"]')
        expect(await t.changes()).toEqual(['["a","b","c"]'])
    })

    // how many rows the tags make (the number of different tops), and the numbers of lines the texts of the tags take
    const layoutOfTags = t => t.tags.evaluateAll((tags, tagText) => ({
        rows: new Set(tags.map(tag => Math.round(tag.getBoundingClientRect().top))).size,
        linesOfText: [...new Set(tags.map(tag => {
            const range = document.createRange()

            range.selectNodeContents(tag.querySelector(tagText).firstChild)

            return range.getClientRects().length
        }))],
    }), sel.tagText)

    // each case: what the values are, how each starts (the number follows), and the defect of each of the two recipes, if
    // there is one
    const singleRow = [
        ['one word', 'tag', null, null],
        ['two words', 'two words ',
            'the tags are in one row, but the text of each tag wraps inside it (tags 63.6px high, the field 75.6px instead of 39.6px)',
            'the text of each tag wraps inside it (63.6px high)'],
    ]

    for (const [words, prefix, defect, defectOfOneLine] of singleRow) {
        test(`FAQ: Single-row tags with horizontal scrollbar, 30 tags of ${words} stay in one row, each one line high, and the field scrolls`, async ({ mount, page }) => {
            test.fail(!!defect, defect)

            const t = await mount('<input>')

            await page.addStyleTag({ content: '.tagify { flex-wrap: nowrap; overflow-x: auto; width: 100%; max-width: 500px; scrollbar-width: thin; }' })
            await t.run((tagify, prefix) => { tagify.addTags(Array.from({ length: 30 }, (_, index) => prefix + index)) }, prefix)

            await expect(t.tags).toHaveCount(30)
            expect((await t.scope.boundingBox()).width).toBe(500)
            expect(await t.scope.evaluate(scope => scope.scrollWidth > scope.clientWidth)).toBe(true)
            expect(await layoutOfTags(t)).toEqual({ rows: 1, linesOfText: [1] })
        })

        test(`FAQ: Render tags in one single line, 60 tags of ${words} stay in one row, each one line high`, async ({ mount, page }) => {
            test.fail(!!defectOfOneLine, defectOfOneLine)

            const t = await mount('<input>')

            await page.addStyleTag({ content: '.tagify { flex-wrap: nowrap; }' })
            await t.run((tagify, prefix) => { tagify.addTags(Array.from({ length: 60 }, (_, index) => prefix + index)) }, prefix)

            await expect(t.tags).toHaveCount(60)
            expect(await layoutOfTags(t)).toEqual({ rows: 1, linesOfText: [1] })
        })
    }

    test.describe('FAQ: Writing to tagify textarea', () => {
        const saved = 'hello [[{"value":"kenny"}]] and [[{"value":"stan","id":7}]] end'

        // each case: the textarea, and the defect, if there is one
        const textareas = [
            ['an empty textarea', '<textarea></textarea>', null],
            ['a textarea that already holds the saved text', `<textarea>${saved}</textarea>`, 'the input shows the raw text `hello [[{"value":"kenny"}]] and [[{"value":"stan","id":7}]] end` with no tag element, while `tagify.value` still lists both'],
        ]

        for (const [textarea, html, defect] of textareas)
            test(`FAQ: Writing to tagify textarea, parseMixTags() of a saved text on ${textarea} shows its text and its tags`, async ({ mount }) => {
                test.fail(!!defect, defect)

                const t = await mount(html, el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny', 'kyle', 'stan'] }))

                await t.run((tagify, saved) => { tagify.parseMixTags(saved) }, saved)

                await t.expectTags('kenny', 'stan')
                await expect(t.input).toHaveText('hello kenny and stan end')
                await expect(t.tag('stan')).toHaveAttribute('id', '7')
                await expect(t.original).toHaveValue(saved)
            })
    })

    test('FAQ: Scroll all tags within one line, instead of growing vertically, the tags stay in one row and the field scrolls', async ({ mount, page }) => {
        const t = await mount('<div style="width:400px"><input></div>')

        // the issue's CSS (no wrapping, `overflow: auto`) with the `max-width` it lacks: without it the field grows as
        // wide as its tags and nothing scrolls
        await page.addStyleTag({ content: '.tagify { overflow: auto; flex-wrap: nowrap; max-width: 100%; }' })
        await t.run(tagify => { tagify.addTags(Array.from({ length: 60 }, (_, index) => 'tag' + index)) })

        await expect(t.tags).toHaveCount(60)
        expect(new Set(await t.tags.evaluateAll(tags => tags.map(tag => tag.getBoundingClientRect().top))).size).toBe(1)
        expect((await t.scope.boundingBox()).width).toBe(400)
        expect(await t.scope.evaluate(scope => scope.scrollWidth > scope.clientWidth)).toBe(true)
    })

    test('FAQ: propagate `change` event, the "change" of the field reaches listeners on the field, its form and the document', async ({ mount, page }) => {
        const t = await mount('<form><input name="tags"></form><button>outside</button>', el => {
            const tagify = new Tagify(el)

            window.heard = []

            for (const [where, target] of [['field', el], ['form', el.form], ['document', document]])
                target.addEventListener('change', e => window.heard.push({ where, name: e.target.name, value: e.target.value, isTheField: e.target === el, bubbles: e.bubbles }))

            return tagify
        })

        await t.type('a')
        await t.press('Enter')
        await page.getByRole('button', { name: 'outside' }).click()
        await t.events()

        const heard = where => ({ where, name: 'tags', value: '[{"value":"a"}]', isTheField: true, bubbles: true })

        expect(await t.run(() => window.heard)).toEqual([heard('field'), heard('form'), heard('document')])
    })

    // each case: how the tag is added
    const additions = [
        ['typed', async t => { await t.type('test'); await t.press('Enter') }],
        ['added with addTags()', async t => { await t.run(tagify => { tagify.addTags(['test']) }) }],
    ]

    for (const [how, add] of additions)
        test(`FAQ: Manually update tag data after it was added, replaceTag() in the "add" listener gives a tag ${how} its new data`, async ({ mount }) => {
            const t = await mount('<input>', el => {
                const tagify = new Tagify(el)

                tagify.on('add', e => {
                    tagify.replaceTag(tagify.getTagElms()[e.detail.index], { id: '32', value: e.detail.data.value, __isValid: true })
                })

                return tagify
            })

            await add(t)

            await t.expectTags('test')
            await expect(t.tags).toHaveCount(1)
            await expect(t.invalidTags).toHaveCount(0)
            await expect(t.tag('test')).toHaveAttribute('id', '32')
            expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ id: '32', value: 'test' }])
            await expect(t.original).toHaveValue('[{"id":"32","value":"test"}]')
        })

    test('FAQ: Ajax Whitelist with "enforceWhitelist" setting enabled, the loaded whitelist plus the tags keeps the tags valid and a loaded suggestion can be added', async ({ mount }) => {
        const t = await mount('<input value="a1,b1">', inputElm => {
            // a stand-in for the request: it waits until the test answers it
            window.requests = []

            function getWhitelistFromServer() {
                return new Promise(resolve => window.requests.push(resolve))
            }

            var tagify = new Tagify(inputElm, {
                whitelist: ['a1', 'b1'],
                enforceWhitelist: true,
            })

            tagify.on('input', onTagifyInput)

            // the issue's code, with its first line corrected (it has `function async onTagifyInput(){`)
            async function onTagifyInput(e){
                // clear current whitelist
                tagify.settings.whitelist.length = 0; // reset current whitelist
                // show loader & hide suggestions dropdown (if opened)
                tagify.loading(true).dropdown.hide.call(tagify)

                var newWhitelist = await getWhitelistFromServer()

                // replace tagify "whitelist" array values with new values
                // and add back the ones already choses as Tags
                tagify.settings.whitelist.push(...newWhitelist, ...tagify.value)

                // render the suggestions dropdown
                tagify.loading(false).dropdown.show.call(tagify, e.detail.value);
            }

            return tagify
        })

        await t.type('c')

        await expect.poll(() => t.run(() => window.requests.length)).toBe(1)
        await expect(t.scope).toHaveClass(new RegExp(sel.scopeLoading.slice(1)))
        await expect(t.dropdown).toHaveCount(0)
        expect(await t.run(tagify => tagify.whitelist)).toEqual([])

        await t.run(() => { window.requests[0](['c1', 'c2', 'd1']) })

        await expect(t.suggestions).toHaveText(['c1', 'c2'])
        await expect(t.scope).not.toHaveClass(new RegExp(sel.scopeLoading.slice(1)))
        await t.expectTags('a1', 'b1')
        await expect(t.invalidTags).toHaveCount(0)

        await t.listReady()
        await t.suggestion('c2').click()

        await t.expectTags('a1', 'b1', 'c2')
        await expect(t.invalidTags).toHaveCount(0)
    })

    test('FAQ: Custom (multiple) tag validation & AJAX, the "add" events of a paste are collected into one batch after 200 ms', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => {
            const tagify = new Tagify(el)

            window.batches = []

            tagify.on('add', onAddTag)

            const waitForAllTags = ((allTags, timeout) => {
                const validate = () => {
                    // call ajax once and send "allTags": here it is recorded
                    window.batches.push(allTags.map(data => data.value))
                    // reset "allTags"
                    allTags.length = 0
                }

                return data => {
                    clearTimeout(timeout)
                    timeout = setTimeout(validate, 200)
                    allTags.push(data)
                }
            })([])

            function onAddTag(e) {
                waitForAllTags(e.detail.data)
            }

            return tagify
        })

        await t.paste('a,b,c')
        await t.expectTags('a', 'b', 'c')
        await page.clock.runFor(200)

        expect(await t.events('add')).toHaveLength(3)
        expect(await t.run(() => window.batches)).toEqual([['a', 'b', 'c']])
    })

    test('FAQ: Custom (multiple) tag validation & AJAX, removeAllTags() and addTags() of the transformed tags replace them with one "change"', async ({ mount }) => {
        const t = await mount('<input value="1,2,3">')

        await t.run(tagify => {
            const transformed = tagify.value.map(tag => ({ value: 'user ' + tag.value, uid: +tag.value }))

            tagify.removeAllTags()
            tagify.addTags(transformed)
        })

        await t.expectTags('user 1', 'user 2', 'user 3')
        for (const uid of ['1', '2', '3']) await expect(t.tag('user ' + uid)).toHaveAttribute('uid', uid)
        await expect(t.original).toHaveValue('[{"value":"user 1","uid":1},{"value":"user 2","uid":2},{"value":"user 3","uid":3}]')
        expect(await t.changes()).toEqual(['[{"value":"user 1","uid":1},{"value":"user 2","uid":2},{"value":"user 3","uid":3}]'])
    })

    test('FAQ: Custom (multiple) tag validation & AJAX, a `validate` setting that accepts only "whatever" refuses another value with its message', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { validate: tagData => tagData.value == 'whatever' || 'only whatever' }))

        await t.run(tagify => { tagify.addTags(['x', 'whatever']) })

        await t.expectTags('whatever')
        expect(await t.events('invalid')).toEqual([{ type: 'invalid', data: { value: 'x' }, message: 'only whatever' }])
        expect(await t.events('add')).toContainEqual({ type: 'add', data: { value: 'whatever' } })
    })

    test.describe('FAQ: Add a tag at *caret* position in *mixed mode*', () => {
        // the click listener of the issue, on the button of the page
        const withButton = el => {
            const tagify = new Tagify(el, { mode: 'mix' })

            document.querySelector('button').addEventListener('click', () => {
                const tagElm = tagify.createTagElem({ value: 'my tag' })

                tagify.injectAtCaret(tagElm)

                const elm = tagify.insertAfterTag(tagElm)

                tagify.placeCaretAfterNode(elm)
            })

            return tagify
        }

        // the nodes of the input: a text as itself, a tag as "tag: <its text>", another element as its name. The <br>
        // that ends the content in mix mode is not part of the text and is left out
        const nodes = t => t.run(tagify => {
            const list = [...tagify.DOM.input.childNodes]

            if (list.at(-1)?.nodeName == 'BR') list.pop()

            return list.map(node => node.nodeType == Node.TEXT_NODE ? node.data
                : node.matches('.' + tagify.settings.classNames.tag.split(' ')[0]) ? 'tag: ' + node.querySelector('.' + tagify.settings.classNames.tagText).textContent
                    : node.nodeName)
        })

        test('FAQ: Add a tag at *caret* position in *mixed mode*, the tag and a space go where the caret was, and the typing goes on after them', async ({ mount, page }) => {
            const t = await mount('<textarea>hello world</textarea><button>add</button>', withButton)

            await t.caret({ text: 'hello ' })
            await page.getByRole('button', { name: 'add' }).click()

            expect(await nodes(t)).toEqual(['hello ', 'tag: my tag', ' ', 'world'])
            expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'my tag' }])

            await page.keyboard.type('X')

            await expect(t.original).toHaveValue(/^hello \[\[\{"value":"my tag"\}\]\]\sXworld\s*$/)
        })

        test('FAQ: Add a tag at *caret* position in *mixed mode*, in a field never focused the tag and a space go right after the text', async ({ mount, page }) => {
            test.fail(true, 'the tag is appended after the trailing `<br>`, which turns into a line break: the textarea is `hello world\\n[[{"value":"my tag"}]]`')

            const t = await mount('<textarea>hello world</textarea><button>add</button>', withButton)

            await page.getByRole('button', { name: 'add' }).click()

            expect(await nodes(t)).toEqual(['hello world', 'tag: my tag', ' '])
            await expect(t.original).toHaveValue(/^hello world\[\[\{"value":"my tag"\}\]\]\s*$/)
        })
    })

    for (const text of ['a\nb\r\nc', 'a\nb\nc', 'a\r\nb\r\nc'])
        test(`FAQ: Make tags from pasted multi-line text, \`delimiters: ",|\\n|\\r"\` makes three tags of ${JSON.stringify(text)}`, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, { delimiters: ',|\n|\r' }))

            await t.paste(text)

            await t.expectTags('a', 'b', 'c')
            await expect(t.input).toHaveText('')
        })

    test('FAQ: Change automatic title tooltips for invalid tags, `TEXTS` set on the instance gives the reason and the title of a duplicate', async ({ mount }) => {
        const t = await mount('<input value="a">', el => {
            const myTagify = new Tagify(el, { keepInvalidTags: true })

            myTagify.TEXTS = { empty: 'E', exceed: 'X', pattern: 'P', duplicate: 'my duplicate text', notAllowed: 'N' }

            return myTagify
        })

        await t.run(tagify => { tagify.addTags(['a']) })

        expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([['a', 'my duplicate text']])
        await expect(t.invalidTags).toHaveCount(1)
        await expect(t.invalidTags).toHaveAttribute('title', 'my duplicate text')
    })

    test.describe('FAQ: Create a submenu for the suggestions dropdown', () => {
        // the issue gives no code: this is built from its advice, a `createListHTML` of one's own that groups the items
        const grouped = el => {
            const tagify = new Tagify(el, {
                whitelist: [{ value: 'apple', group: 'fruit' }, { value: 'banana', group: 'fruit' }, { value: 'carrot', group: 'vegetable' }],
                dropdown: { enabled: 0 },
            })

            tagify.dropdown.createListHTML = suggestions => {
                const groups = {}

                suggestions.forEach(item => (groups[item.group] ||= []).push(item))

                return Object.entries(groups).map(([name, items]) =>
                    '<div class="group"><h4>' + name + '</h4>' + items.map(item => tagify.settings.templates.dropdownItem.apply(tagify, [item, tagify])).join('') + '</div>'
                ).join('')
            }

            return tagify
        }

        test('FAQ: Create a submenu for the suggestions dropdown, the items are listed in their groups and a click adds one', async ({ mount }) => {
            const t = await mount('<input>', grouped)
            const groups = t.dropdown.locator('.group')

            await t.input.click()

            await expect(groups.locator('h4')).toHaveText(['fruit', 'vegetable'])
            await expect(groups.first().locator(sel.dropdownItem)).toHaveText(['apple', 'banana'])

            await t.listReady()
            await t.suggestion('carrot').click()

            await t.expectTags('carrot')
            await expect(t.original).toHaveValue('[{"value":"carrot","group":"vegetable"}]')
        })

        test('FAQ: Create a submenu for the suggestions dropdown, ArrowDown walks the items across the groups and Enter adds one', async ({ mount }) => {
            const t = await mount('<input>', grouped)

            await t.input.click()
            await expect(t.suggestion('apple')).toHaveClass(active)
            await t.listReady()

            await t.press('ArrowDown')
            await expect(t.suggestion('banana')).toHaveClass(active)
            await t.press('ArrowDown')
            await expect(t.suggestion('carrot')).toHaveClass(active)
            await t.press('Enter')

            await t.expectTags('carrot')
        })

        test('FAQ: Create a submenu for the suggestions dropdown, typing leaves the groups of the matching items', async ({ mount }) => {
            const t = await mount('<input>', grouped)
            const groups = t.dropdown.locator('.group')

            await t.type('an')

            await expect(groups.locator('h4')).toHaveText(['fruit'])
            await expect(groups.locator(sel.dropdownItem)).toHaveText(['banana'])
        })
    })

    // each case: whether the rule of the FAQ is added to the page
    for (const hidden of [true, false])
        test(`FAQ: Hide placeholder if tags exist, ${hidden ? 'with' : 'without'} the rule the placeholder of a field with a tag is ${hidden ? 'hidden' : 'shown'}`, async ({ mount, page }) => {
            const t = await mount('<input placeholder="type here" value="a">')

            if (hidden) await page.addStyleTag({ content: '.tagify__tag + .tagify__input::before{ display:none }' })

            await t.input.click()

            const before = property => t.input.evaluate((input, property) => getComputedStyle(input, '::before')[property], property)

            if (hidden) expect(await before('display')).toBe('none')
            else {
                expect(await before('content')).toBe('"type here"')
                expect(await before('display')).toBe('block')
                // it fades in
                await expect.poll(() => before('opacity')).toBe('1')
            }
        })
})
