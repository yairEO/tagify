import { test, expect } from './support/fixtures'

// unit tests of src/parts/helpers.js, run in the page: the expected values come from reading each function
test.skip(({ bundle }) => bundle == 'dist', 'unit tests of source modules')

// calls the helper `name` in the page once for the arguments of each case ([args, expected]), and gives the results
async function call(page, name, cases) {
    await expect(page.locator('tags')).toHaveCount(1)       // mount() is done

    return page.evaluate(([name, argsList]) =>
        import('/src/parts/helpers.js').then(helpers => argsList.map(args => helpers[name](...args))), [name, cases.map(([args]) => args)])
}

const expected = cases => cases.map(([, result]) => result)

test.beforeEach(async ({ mount }) => {
    await mount('<input>')
})

test('sameStr() compares two values as strings, ignoring case unless asked, and trimming when asked', async ({ page }) => {
    // [s1, s2, caseSensitive, trim]
    const cases = [
        [['a', 'a'], true],
        [['a', 'A'], true],
        [['a', 'A', true], false],
        [['a', 'a', true], true],
        [[' a', 'a'], false],
        [[' a ', 'A', false, true], true],
        [[' a ', 'A', true, true], false],
        [[1, '1'], true],
        [[null, 'null'], true],
        [[undefined, 'undefined', true], true],
        [['a', 'b'], false],
    ]

    expect(await call(page, 'sameStr', cases)).toEqual(expected(cases))
})

test('removeCollectionProp() removes the given properties from every object of an array', async ({ page }) => {
    // anything but an array gives back itself when it is falsy, and `false` otherwise
    const cases = [
        [[[{ a: 1, b: 2, c: 3 }, { a: 4, d: 5 }], ['a', 'c']], [{ b: 2 }, { d: 5 }]],
        [[[{ a: 1 }], []], [{ a: 1 }]],
        [[[], ['a']], []],
        [[null, ['a']], null],
        [[undefined, ['a']], undefined],
        [[{ a: 1 }, ['a']], false],
        [['ab', ['a']], false],
    ]

    expect(await call(page, 'removeCollectionProp', cases)).toEqual(expected(cases))
})

test('omit() gives a copy of an object without the given properties', async ({ page }) => {
    const cases = [
        [[{ a: 1, b: 2, c: 3 }, ['b']], { a: 1, c: 3 }],
        [[{ a: 1, b: 2 }, ['a', 'b']], {}],
        [[{ a: 1 }, []], { a: 1 }],
        [[{ a: 1 }, ['x']], { a: 1 }],
        [[{}, ['a']], {}],
    ]

    expect(await call(page, 'omit', cases)).toEqual(expected(cases))

    // a copy, not the same object
    expect(await page.evaluate(() => import('/src/parts/helpers.js').then(({ omit }) => {
        const object = { a: 1 }

        return omit(object, []) === object
    }))).toBe(false)
})

test('decode() turns the HTML entities of a string into their characters', async ({ page }) => {
    const cases = [
        [['a &amp; b'], 'a & b'],
        [['&lt;b&gt;x&lt;/b&gt;'], '<b>x</b>'],
        [['&quot;q&quot;'], '"q"'],
        [['it&#039;s'], "it's"],
        [['&#65;&#x42;'], 'AB'],
        [['&nbsp;'], ' '],
        // a name that is no entity is left as it is
        [['&zzz;'], '&zzz;'],
        [['no entities'], 'no entities'],
        [[''], ''],
    ]

    expect(await call(page, 'decode', cases)).toEqual(expected(cases))
})

test('minify() removes the white space between tags and around the markup', async ({ page }) => {
    const cases = [
        [['<a>\n    <b> x </b>\n</a>'], '<a><b> x </b></a>'],
        [['  <a>  </a>  '], '<a></a>'],
        [['<a>\r\n<b></b></a>'], '<a><b></b></a>'],
        [['<a>\t<b></b></a>'], '<a><b></b></a>'],
        [['<a>text with  spaces</a>'], '<a>text with  spaces</a>'],
        [['plain '], 'plain'],
        [[''], ''],
        [[null], ''],
        [[undefined], ''],
    ]

    expect(await call(page, 'minify', cases)).toEqual(expected(cases))
})

test('removeTextChildNodes() removes every text node that is only white space, at any depth', async ({ page }) => {
    // each row: the markup inside the element, and its markup after the call
    const cases = [
        ['<span> </span>\n<b>x</b> ', '<span></span><b>x</b>'],
        ['<i>\n  <u>\t</u>  y </i>', '<i><u></u>  y </i>'],
        ['  ', ''],
        ['text', 'text'],
        ['', ''],
    ]

    expect(await page.evaluate(cases => import('/src/parts/helpers.js').then(({ removeTextChildNodes }) => cases.map(([html]) => {
        const element = document.createElement('div')

        element.innerHTML = html
        removeTextChildNodes(element)

        return element.innerHTML
    })), cases)).toEqual(expected(cases))
})

test('getfirstTextNode() gives the nearest text node among the previous siblings, or the next ones when asked', async ({ page }) => {
    // the element <b> is the starting point; each row: its parent's markup, the direction, and the text found (null: none)
    const cases = [
        [['one<i></i><b></b><i></i>two', undefined], 'one'],
        [['one<i></i><b></b><i></i>two', 'previous'], 'one'],
        [['one<i></i><b></b><i></i>two', 'next'], 'two'],
        [['one<i></i>three<b></b>', 'previous'], 'three'],
        [['<i></i><b></b>two', 'previous'], null],
        [['one<b></b>', 'next'], null],
    ]

    expect(await page.evaluate(cases => import('/src/parts/helpers.js').then(({ getfirstTextNode }) => cases.map(([[html, action]]) => {
        const parent = document.createElement('div')

        parent.innerHTML = html

        const found = getfirstTextNode(parent.querySelector('b'), action)

        return found === undefined ? null : found.data
    })), cases)).toEqual(expected(cases))
})

test('escapeHTML() escapes the characters that have a meaning in markup, and leaves anything but a string as it is', async ({ page }) => {
    const cases = [
        [['a & b'], 'a &amp; b'],
        [['<b>x</b>'], '&lt;b&gt;x&lt;/b&gt;'],
        [['"q"'], '&quot;q&quot;'],
        [["it's"], 'it&#039;s'],
        // a backtick becomes the entity of an apostrophe
        [['`code`'], '&#039;code&#039;'],
        [['&amp;'], '&amp;amp;'],
        [['plain'], 'plain'],
        [[''], ''],
        [[5], 5],
        [[null], null],
        [[undefined], undefined],
        [[{ value: '<b>' }], { value: '<b>' }],
    ]

    expect(await call(page, 'escapeHTML', cases)).toEqual(expected(cases))
})

test('isObject() is true for objects other than arrays, functions, regular expressions and elements', async ({ page }) => {
    const cases = [
        ['{}', true],
        ['{ value: 1 }', true],
        ['Object.create(null)', true],
        ['new Date()', true],
        ['new Map()', true],
        ['new String("a")', true],
        ['document.createElement("div")', false],
        ['document.createElement("my-tag")', false],
        ['document.createElementNS("http://www.w3.org/2000/svg", "svg")', false],
        ['document.createElement("tags")', false],
        ['[]', false],
        ['() => {}', false],
        ['async () => {}', false],
        ['function*(){}', false],
        ['/a/', false],
        ['null', false],
        ['undefined', false],
        ['"a"', false],
        ['1', false],
        ['true', false],
    ]

    expect(await page.evaluate(cases => import('/src/parts/helpers.js').then(({ isObject }) =>
        cases.map(([source]) => isObject(new Function(`return (${source})`)()))), cases)).toEqual(expected(cases))
})

test('extend() merges objects deeply into the first one, and copies arrays instead of merging them', async ({ page }) => {
    // each row: the source of the arguments, and the result
    const cases = [
        ['[{}, { a: { foo: 1 }, b: [] }, { a: { bar: 2 }, b: [1] }]', { a: { foo: 1, bar: 2 }, b: [1] }],
        ['[{ a: 1, b: { c: 1, d: 1 } }, { b: { d: 2 } }]', { a: 1, b: { c: 1, d: 2 } }],
        ['[{ a: [1, 2, 3] }, { a: [4] }]', { a: [4] }],
        ['[{ a: { b: 1 } }, { a: 2 }]', { a: 2 }],
        ['[{ a: 1 }, { a: { b: 1 } }]', { a: { b: 1 } }],
        ['[{ a: 1 }, { a: undefined }]', { a: undefined }],
        ['[{ a: 1 }, null, { b: 2 }]', { a: 1, b: 2 }],
        ['[{ a: 1 }, { b: 2 }, null]', { a: 1, b: 2 }],
        // a first argument that is not an object is replaced by a new one
        ['[null, { a: 1 }]', { a: 1 }],
        ['["x", { a: 1 }]', { a: 1 }],
    ]

    expect(await page.evaluate(cases => import('/src/parts/helpers.js').then(({ extend }) =>
        cases.map(([source]) => extend(...new Function(`return (${source})`)()))), cases)).toEqual(expected(cases))

    // the first object is changed and returned; objects and arrays of the others are copied, functions are not
    expect(await page.evaluate(() => import('/src/parts/helpers.js').then(({ extend }) => {
        const fn = () => {}
        const target = { a: 1 }
        const source = { nested: { x: 1 }, list: [1], fn }
        const result = extend(target, source)

        return {
            returnsTheFirst: result === target,
            nestedIsCopied: result.nested !== source.nested,
            listIsCopied: result.list !== source.list,
            functionIsKept: result.fn === fn,
        }
    }))).toEqual({ returnsTheFirst: true, nestedIsCopied: true, listIsCopied: true, functionIsKept: true })
})

test('concatWithoutDups() joins arrays and drops repeated items: objects by their `value`, other items by identity', async ({ page }) => {
    const cases = [
        [[['a', 'b'], ['b', 'c']], ['a', 'b', 'c']],
        [[['a', 'a'], []], ['a']],
        [[[1, '1'], [1]], [1, '1']],
        [[['a'], ['b'], ['a', 'd']], ['a', 'b', 'd']],
        [[[{ value: 'a', x: 1 }], [{ value: 'a', x: 2 }, { value: 'b' }]], [{ value: 'a', x: 1 }, { value: 'b' }]],
        // an object and a string with the same value are not repeats of each other
        [[['a'], [{ value: 'a' }]], ['a', { value: 'a' }]],
        // objects without `value` all count as the same: only the first is kept
        [[[{ x: 1 }], [{ x: 2 }]], [{ x: 1 }]],
        // Object.prototype names are values too; the first object keeps its extra data
        ...['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__'].map(value =>
            [[[{ value, first: true }], [{ value, first: false }]], [{ value, first: true }]]),
        [[[], []], []],
    ]

    expect(await call(page, 'concatWithoutDups', cases)).toEqual(expected(cases))
})

test('unaccent() removes the diacritics of a string, and gives undefined for anything else', async ({ page }) => {
    const cases = [
        [['Café'], 'Cafe'],
        [['naïve résumé'], 'naive resume'],
        [['Ñandú'], 'Nandu'],
        [['Ångström'], 'Angstrom'],
        [['plain'], 'plain'],
        [[''], ''],
        [[5], undefined],
        [[null], undefined],
    ]

    expect(await call(page, 'unaccent', cases)).toEqual(expected(cases))
})

test('getUID() gives a new version 4 UUID each time', async ({ page }) => {
    const uids = await call(page, 'getUID', Array.from({ length: 50 }, () => [[]]))

    for (const uid of uids)
        expect(uid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(new Set(uids).size).toBe(uids.length)
})

test.describe('with the instance as `this`', () => {
    // a second instance, so that its nodes can be told apart from those of the first
    test.beforeEach(async ({ page }) => {
        await page.evaluate(() => {
            const field = document.createElement('input')

            field.value = 'other'
            document.body.append(field)
            window.otherTagify = new Tagify(field)
            window.tagify.addTags('a')
        })
        await expect(page.locator('tags tag')).toHaveCount(2)
    })

    // each row: a node, as code run in the page, and what isNodeTag() and isWithinNodeTag() give for it
    // (isWithinNodeTag() gives the tag element itself, written here as 'the tag')
    const nodes = [
        ['tagify.getTagElms()[0]', true, 'the tag'],
        ['tagify.getTagElms()[0].querySelector(".tagify__tag-text")', false, 'the tag'],
        ['tagify.getTagElms()[0].querySelector(".tagify__tag__removeBtn")', false, 'the tag'],
        // a text node has no closest(), so it never counts as a node of the instance
        ['tagify.getTagElms()[0].querySelector(".tagify__tag-text").firstChild', false, false],
        ['tagify.DOM.input', false, null],
        ['tagify.DOM.scope', false, null],
        ['otherTagify.getTagElms()[0]', false, false],
        ['otherTagify.getTagElms()[0].querySelector(".tagify__tag-text")', false, false],
        ['document.body', false, false],
        ['null', false, false],
        ['undefined', false, false],
    ]

    test('isNodeTag() is true only for a tag element of the instance', async ({ page }) => {
        expect(await page.evaluate(nodes => import('/src/parts/helpers.js').then(({ isNodeTag }) =>
            nodes.map(([source]) => isNodeTag.call(window.tagify, new Function('tagify', 'otherTagify', `return (${source})`)(window.tagify, window.otherTagify)))), nodes))
            .toEqual(nodes.map(([, isTag]) => isTag))
    })

    test('isWithinNodeTag() gives the tag element that holds a node of the instance', async ({ page }) => {
        expect(await page.evaluate(nodes => import('/src/parts/helpers.js').then(({ isWithinNodeTag }) =>
            nodes.map(([source]) => {
                const tagify = window.tagify
                const result = isWithinNodeTag.call(tagify, new Function('tagify', 'otherTagify', `return (${source})`)(tagify, window.otherTagify))

                return result === tagify.getTagElms()[0] ? 'the tag' : result
            })), nodes))
            .toEqual(nodes.map(([, , within]) => within))
    })
})

test('parseHTML() gives the first element of the markup, outside the document', async ({ page }) => {
    // each row: the markup, and the first element as tag name and outer markup (null: none)
    const cases = [
        ['<b>1</b>', ['B', '<b>1</b>']],
        ['  <b>1</b>  ', ['B', '<b>1</b>']],
        ['<b>1</b><i>2</i>', ['B', '<b>1</b>']],
        ['text <i>2</i>', ['I', '<i>2</i>']],
        ['<tag value="x"><span>x</span></tag>', ['TAG', '<tag value="x"><span>x</span></tag>']],
        ['<img src=x onerror="window.__xss=1">', ['IMG', '<img src="x" onerror="window.__xss=1">']],
        ['only text', null],
        ['', null],
    ]

    expect(await page.evaluate(cases => import('/src/parts/helpers.js').then(({ parseHTML }) => cases.map(([html]) => {
        const element = parseHTML(html)

        return element && [element.tagName, element.outerHTML]
    })), cases)).toEqual(expected(cases))

    expect(await page.evaluate(() => import('/src/parts/helpers.js').then(({ parseHTML }) => {
        const element = parseHTML('<b>1</b>')

        return { inDocument: document.contains(element), ownDocument: element.ownerDocument !== document }
    }))).toEqual({ inDocument: false, ownDocument: true })
    // markup that is parsed but never put in the document runs no handler
    await expect.poll(() => page.evaluate(() => window.__xss)).toBeUndefined()
})

// without its limit this takes minutes: every broken tag is read to the end of the text
test('#1646 splitMixText() does not freeze the page on a long text of broken tags', async ({ page }) => {
    const parts = await page.evaluate(() => import('/src/parts/helpers.js').then(({ splitMixText }) =>
        splitMixText('[[{"'.repeat(250000), ['[[', ']]']).length))

    expect(parts).toBe(250001)
})

test('logger.log() and logger.warn() print with the prefix "[Tagify]:", and print nothing when `window.TAGIFY_DEBUG` is false', async ({ page }) => {
    // each row: the value of window.TAGIFY_DEBUG ('unset': not set at all), and whether the logger prints
    const cases = [
        ['unset', true],
        [true, true],
        [false, false],
    ]

    for (const [debug, prints] of cases) {
        const printed = await page.evaluate(debug => import('/src/parts/helpers.js').then(({ logger }) => {
            const printed = []
            const original = { log: console.log, warn: console.warn }

            console.log = (...args) => printed.push(['log', ...args])
            console.warn = (...args) => printed.push(['warn', ...args])

            if (debug == 'unset') delete window.TAGIFY_DEBUG
            else window.TAGIFY_DEBUG = debug

            try {
                logger.log('a', 1)
                logger.warn('b', { c: 2 })
            }
            finally {
                Object.assign(console, original)
                delete window.TAGIFY_DEBUG
            }

            return printed
        }), debug)

        expect(printed, `TAGIFY_DEBUG ${debug}`).toEqual(prints ? [['log', '[Tagify]:', 'a', 1], ['warn', '[Tagify]:', 'b', { c: 2 }]] : [])
    }
})

// each row: the name of a field, which `form[name]` gives in place of what the browser defines there
for (const name of ['host', 'parentNode'])
    test(`isAround() gives false in a removed form that has a field named "${name}"`, async ({ page }) => {
        expect(await page.evaluate(name => import('/src/parts/helpers.js').then(({ isAround }) => {
            const form = document.createElement('form')

            form.innerHTML = `<input name="${name}"><p></p>`
            return isAround(document.createElement('x-next'), form.lastChild)
        }), name)).toBe(false)
    })
