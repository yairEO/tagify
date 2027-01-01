import {ZERO_WIDTH_CHAR} from './constants'

export const logger = {
    isEnabled() { return window.TAGIFY_DEBUG ?? true},
    log(...args){ this.isEnabled() && console.log('[Tagify]:', ...args) },
    warn(...args) { this.isEnabled() && console.warn('[Tagify]:', ...args) }
}

// a `beforeRemoveTag` hook that rejects keeps the tag. An error may also be a bug in the hook, so it is not hidden (#1563)
export const warnOfHookError = reason => {
    if( reason instanceof Error ) logger.warn('The "beforeRemoveTag" hook failed, so no tag is removed:', reason)
}

// console.json = console.json || function(argument){
//     for(var arg=0; arg < arguments.length; ++arg)
//         console.log(  JSON.stringify(arguments[arg], null, 4)  )
// }

// const isEdge = /Edge/.test(navigator.userAgent)
export const sameStr = (s1, s2, caseSensitive, trim) => {
    // cast to String
    s1 = ""+s1;
    s2 = ""+s2;

    if( trim ){
        s1 = s1.trim()
        s2 = s2.trim()
    }

    return caseSensitive
        ? s1 == s2
        : s1.toLowerCase() == s2.toLowerCase()
}


// const getUID = () => (new Date().getTime() + Math.floor((Math.random()*10000)+1)).toString(16)
export const removeCollectionProp = (collection, unwantedProps) => collection && Array.isArray(collection) && collection.map(v => omit(v, unwantedProps))

export function omit(obj, props){
    var newObj = {}, p;
    for( p in obj )
        if( props.indexOf(p) < 0 )
            newObj[p] = obj[p]
    return newObj
}

/**
 * utility method
 * https://stackoverflow.com/a/35385518/104380
 * @param  {String} s [HTML string]
 * @return {Object}   [DOM node]
 */
export function parseHTML( s ){
    var parser = new DOMParser(),
        node   = parser.parseFromString(s.trim(), "text/html");

    return node.body.firstElementChild;
}

/**
 * Removed new lines and irrelevant spaces which might affect layout, and are better gone
 * @param {string} s [HTML string]
 */
export function minify( s ){
    return s ? s
        .replace(/\>[\r\n ]+\</g, "><")
        .split(/>\s+</).join('><').trim()
        : ""
}

export function removeTextChildNodes( elm ){
    var iter = document.createNodeIterator(elm, NodeFilter.SHOW_TEXT, null, false),
        textnode;

    // print all text nodes
    while (textnode = iter.nextNode()){
        if( !textnode.textContent.trim() )
            textnode.parentNode.removeChild(textnode)
    }
}

export function getfirstTextNode( elm, action ){
    action = action || 'previous';
    while ( elm = elm[action + 'Sibling'] )
        if( elm.nodeType == 3 )
            return elm
}

/**
 * utility method
 * https://stackoverflow.com/a/6234804/104380
 */
export function escapeHTML( s ){
    return typeof s == 'string' ? s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/`|'/g, "&#039;")
        : s;
}

/**
 * Checks if an argument is a javascript Object. No function is one, `async` and generator functions included.
 * No element is one either: `extend` would copy it into a plain object, which cannot be put in the page (#1640)
 */
export function isObject(obj) {
    var type = Object.prototype.toString.call(obj).split(' ')[1].slice(0, -1);
    return obj === Object(obj) && typeof obj != 'function' && type != 'Array' && type != 'RegExp' && !type.endsWith('Element');
}

/**
 * merge objects into a single new one
 * TEST: extend({}, {a:{foo:1}, b:[]}, {a:{bar:2}, b:[1], c:()=>{}})
 */
export function extend( o, o1, o2) {
    if( !(o instanceof Object) ) o = {};

    copy(o, o1);
    if( o2 )
        copy(o, o2)

    function copy(a,b){
        // copy o2 to o
        for( var key in b )
            // an own "__proto__" key (JSON.parse makes one) would change the prototype of every object
            if( key != '__proto__' && Object.hasOwn(b, key) ){
                if( isObject(b[key]) ){
                    if( !isObject(a[key]) )
                        a[key] = Object.assign({}, b[key])
                    else
                        copy(a[key], b[key])

                    continue;
                }

                if( Array.isArray(b[key]) ){
                    a[key] = Object.assign([], b[key])
                    continue
                }

                a[key] = b[key]
            }
    }

    return o
}

/** Whether two tags' data hold the same. "extend" copies the objects and arrays in them, so these are compared by what they hold.
 * What is deeper, and a date, is the same object in both, or counts as changed: it may hold itself */
export function isSameData(a, b, depth = 3){
    const [kind, otherKind] = [a, b].map(item => Object.prototype.toString.call(item))

    return Object.is(a, b) || (depth > 0 && kind == otherKind && ['[object Object]', '[object Array]'].includes(kind) && Object.keys({...a, ...b}).every(key => isSameData(a[key], b[key], depth - 1)))
}

/**
 * concatenates N arrays without dups.
 * If an array's item is an Object, compare by `value`
 */
export function concatWithoutDups(){
    const newArr = [],
        existingObj = Object.create(null);

    for( let arr of arguments ) {
        for( let item of arr ) {
            // if current item is an object which has yet to be added to the new array
            if( isObject(item) ){
                if( !existingObj[item.value] ){
                    newArr.push(item)
                    existingObj[item.value] = 1
                }
            }

            // if current item is not an object and is not in the new array
            else if( !newArr.includes(item) )
                newArr.push(item)
        }
    }

    return newArr
}

/**
 *  Extracted from: https://stackoverflow.com/a/37511463/104380
 * @param {String} s
 */
export function unaccent( s ){
    // if not supported, do not continue.
    // developers should use a polyfill:
    // https://github.com/walling/unorm
    if( !String.prototype.normalize )
        return s

    if (typeof(s) === 'string')
        return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

/**
 * Meassures an element's height, which might yet have been added DOM
 * https://stackoverflow.com/q/5944038/104380
 * @param {DOM} node
 */
export function getNodeHeight( node ){
    var height, clone = node.cloneNode(true)
    clone.style.cssText = "position:fixed; top:-9999px; opacity:0"
    clone.removeAttribute('popover') // a closed popover is not displayed, so it has no height
    document.body.appendChild(clone)
    height = clone.clientHeight
    clone.parentNode.removeChild(clone)
    return height
}

export var isChromeAndroidBrowser = () => /(?=.*chrome)(?=.*android)/i.test(navigator.userAgent)

export function getUID() {
    return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    )
}

export function isNodeTag(node){
    const belongs = isNodeBelongsToThisTagifyInstance.call(this, node);
    return belongs && hasClasses(node, this.settings.classNames.tag)
}

export function isWithinNodeTag(node){
    return isNodeBelongsToThisTagifyInstance.call(this, node) && node?.closest(this.settings.classNames.tagSelector)
}

// is the element inside a tag, as a field of a custom template or the × is? Not the text of the tag being edited, nor that of a
// select-mode value, which stands for the input. A refused edit stays open while the focus is elsewhere.
// When the tag itself is a web component, "node" is the tag also for a field in its shadow root, and only "inner", the element
// inside it that has the focus, tells the two apart (#1758)
export function isFieldInTag(node, inner = getFocusedInside(node)){
    const {mode, classNames} = this.settings,
          isTypedText = () => node.matches(classNames.tagTextSelector) && (mode == 'select' || this.state.editing.scope?.contains(node))

    return this.getTagElms().some(tag => tag != inner && tag.contains(node)) && !isTypedText()
}

// for a focused web component, the element inside it that has the focus (#1686). Any other element is returned as it is.
// shortcut: so is a component with a closed shadow root, which can't be looked into
export function getFocusedInside(elm){
    while( elm?.shadowRoot?.activeElement )
        elm = elm.shadowRoot.activeElement

    return elm
}

// as `elm.contains(node)`, but as the page shows it: also when "node" is in a shadow root of "elm" or inside it, or in a <slot> there
export function isAround(elm, node){
    while( node && node != elm )
        // a <form> with a field named "parentNode" or "host" gives that field for `form.parentNode` or `form.host`, and the loop would
        // never end: so the parent is read past the form's fields, and `host` only of a shadow root (type 11)
        node = node.assignedSlot || Reflect.get(Node.prototype, 'parentNode', node) || (node.nodeType == 11 && node.host)

    return !!node
}

/**
 * the form field, <iframe> (some editors are one) or `contenteditable` that has the focus and can be seen (#1763). Another Tagify counts
 * too: its tags and their × are in a `contenteditable="false"`, and its input has `data-can-editable`, also with `userInput: false`.
 * This Tagify's own original field, which a click on its <label> focuses, does not count.
 * shortcut: nor does a button or a link: it can't be told from the button of a dialog that answers a hook
 * @this {Tagify}
 * @returns {HTMLElement|undefined}
 */
export function getFocusedField(){
    const focusedElm = getFocusedInside(this.DOM.scope.getRootNode().activeElement || document.activeElement),
        field = focusedElm?.closest('input:not([type=button], [type=submit]), textarea, select, iframe, [contenteditable], [data-can-editable]')

    // `undefined` in a browser without `checkVisibility()`. `checkVisibilityCSS` is the older name of `visibilityProperty`, which
    // Chrome before 121 and Firefox before 122 don't know
    if( field && field != this.DOM.originalInput && field.checkVisibility?.({ checkVisibilityCSS: true }) )
        return field
}

// whether the user went on to a field outside Tagify, which keeps the focus and the caret (#1784). An editor around Tagify is none
export function isInFieldElsewhere(){
    const field = getFocusedField.call(this)
    return !!field && !isAround(this.DOM.scope, field) && !isAround(field, this.DOM.scope) && !isAround(this.DOM.dropdown, field)
}

// a number field changes its number with the arrow keys, a text moves its caret. A button has no use for them
export function usesArrowKeys(elm){
    return elm.matches('input, textarea, select') || elm.isContentEditable
}

function isNodeBelongsToThisTagifyInstance(node) {
    let closestTagifyNode = node?.closest?.(this.settings.classNames.namespaceSelector)
    return closestTagifyNode === this.DOM.scope
}

/**
* Get the caret position relative to the viewport
* https://stackoverflow.com/q/58985076/104380
*
* @param {HTMLElement} scope [the <tags> element]
* @returns {object} left, top, bottom distance in pixels, or undefined when the caret is not inside "scope"
*/
export function getCaretGlobalPosition( scope ){
   const r = getCaretRange(scope)

   if( r ){
       const node = r.startContainer
       const offset = r.startOffset
       let rect,  r2;

       if( !scope.contains(node) ) return

       // before a <br>: what is before the caret may be a text of several lines. A <br> that the CSS hides has no place
       const br = node.childNodes[offset]
       if( br?.nodeName == 'BR' && br.getClientRects().length )
           return br.getBoundingClientRect()

       // the character before the caret or, at the start of a text, the one after it
       if( offset > 0 || node.length ){
           const start = Math.max(offset - 1, 0)
           r2 = document.createRange()
           r2.setStart(node, start)
           r2.setEnd(node, start + 1)
           rect = r2.getBoundingClientRect()
           return {left:offset > 0 ? rect.right : rect.left, top:rect.top, bottom:rect.bottom}
       }

       if( node.getBoundingClientRect )
           return node.getBoundingClientRect()
   }
}

/**
 * in mix-mode, splits a text at its tags. The data of a tag may hold the interpolators itself, as nested arrays do ("[[")
 * @param {String} s - ex. 'a [[{"value":"b"}]] c'
 * @param {Array} interpolators - the setting "mixTagsInterpolator"
 * @returns {Array} the text before the first tag, then for each tag its content and the text after it: [['a '], ['{"value":"b"}', ' c']]
 */
export function splitMixText( s, [start, end] ){
    var parts = [],
        textStart = 0,
        brokenTags = 0,
        i = 0,
        addText = text => text.split(start).forEach((part, n) => {
            if( n || !parts.length )
                parts.push(part.split(end))
            else
                parts.at(-1).push(part)
        })

    // shortcut: after 100 broken tags the rest is split as before, since reading each to the end of the text froze the page. Read all in one pass if real texts hold more
    while( brokenTags < 100 && (i = s.indexOf(start + '{', i)) > -1 ){
        const json = getTagJSON(s.slice(i + start.length), end)

        if( json ){
            addText(s.slice(textStart, i))
            parts.push([json])
            i = textStart = i + start.length + json.length + end.length
        }
        else {
            i++
            brokenTags++
        }
    }

    addText(s.slice(textStart))

    return parts
}

// the JSON object at the start of a text, if "end" follows it. Not a regular expression, which overflows the stack on a very long string
function getTagJSON( s, end ){
    for( let i = 0, depth = 0, inString; i < s.length; i++ ){
        if( s[i] == '\\' ) i++
        else if( s[i] == '"' ) inString = !inString
        else if( inString ) continue
        else if( s[i] == '{' ) depth++
        else if( s[i] == '}' && !--depth ){
            if( !s.startsWith(end, i + 1) ) return

            try{
                JSON.parse(s = s.slice(0, i + 1)) // broken data may reach over the tags after it
                return s
            } catch(err){ return }
        }
    }
}

/**
 * Injects content (either string or node) at the current the current (or specificed) caret position
 * @param {content} string/node
 * @param {range} Object (optional, a range other than the current window selection)
 */
export function injectAtCaret(content, range){
    var selection = window.getSelection();
    range = range || (selection.rangeCount ? selection.getRangeAt(0) : null)

    if( typeof content == 'string' )
        content = document.createTextNode(content)

    if( range ) {
        // the selected readonly tags stay, after the content: the same elements, with their data (#1797)
        const removed = range.extractContents(),
              readonlyTags = [...removed.querySelectorAll('*')].filter(elm => getSetTagData(elm)?.readonly && isAllowed(getSetTagData(elm)))

        range.insertNode(content)

        if( readonlyTags.length ){
            range.collapse()
            // after a line break the caret needs a text before the tag, or what is typed next lands on the line before (#1805)
            removed.replaceChildren(getCharBefore(range.endContainer, range.endOffset) == '\n' ? ZERO_WIDTH_CHAR : '', ...readonlyTags)
            range.insertNode(removed)
        }
    }

    return content
}

/**
 * Joins a text node that was just injected to the text around it, because "input.normalize" reads each text node as a line
 * of its own, and puts the caret after the injected text
 * @param {Text} textNode
 * @param {HTMLElement} parent [the element whose text nodes are joined]
 */
export function mergeTextNode( textNode, parent ){
    var textBefore = textNode.previousSibling?.length ? textNode.previousSibling : null, // keeps the merged text
        caretOffset = (textBefore?.length || 0) + textNode.length

    parent.normalize()
    window.getSelection().collapse(textBefore || textNode, caretOffset)
}

/** Whether a tag is allowed. One that `replaceTag()` made has no `__isValid`, and is */
export const isAllowed = tagData => (tagData.__isValid ?? true) === true

// a setting in `classNames` may hold several classes, such as 'border-red-500 text-red-700', which `classList` takes only one by one
export const splitClasses = classes => `${classes}`.trim().split(/\s+/)

/** Whether an element has all these classes: a tag that is allowed may have some of those of a refused one */
export const hasClasses = (elm, classes) => splitClasses(classes).every(name => elm.classList.contains(name))

/** Sets or removes all classes of a setting. A class stays when another setting that marks the element has it too: with
 * 'ring-2 ring-blue' for an edited tag and 'ring-2 ring-red' for a refused text, `ring-2` stays when the text is corrected */
export function toggleClasses(elm, classes, force = !hasClasses(elm, classes)){
    // nothing to change. An allowed tag also keeps a class of its own that a refused one has too
    if( hasClasses(elm, classes) == !!force ) return

    const names = splitClasses(classes)

    if( force ) return elm.classList.add(...names)

    const settings = Object.values(this.settings.classNames),
          // not for a class that the app itself takes away with "toggleClass"
          kept = settings.includes(classes) ? settings.filter(other => hasClasses(elm, other)).map(splitClasses)
              .filter(other => other.some(name => !names.includes(name))).flat() : [] // a setting with no class besides these cannot be told apart

    elm.classList.remove(...names.filter(name => !kept.includes(name)))
}

/** In select mode the text of such a value cannot be typed in: `editable: false` (#1711), `readonly: true` as in the other modes (#1722),
 * or any value with `enforceWhitelist`, which is chosen from the list (#1724) */
export const isTextLocked = (tagData, settings) => settings.enforceWhitelist || tagData?.editable === false || !!tagData?.readonly

/** Setter/Getter
 * Each tag DOM node contains a custom property called "__tagifyTagData" which hosts its data
 * @param {Node}   tagElm
 * @param {Object} data
 */
export function getSetTagData(tagElm, data, override){
    if( !tagElm ){
        logger.warn("tag element doesn't exist",{tagElm, data})
        return data
    }

    if( data )
        tagElm.__tagifyTagData = override
            ? data
            : extend({}, tagElm.__tagifyTagData || {}, data)

    return tagElm.__tagifyTagData
}

/**
 * Makes an element look like another one, without replacing it: only the attributes and the children that differ are changed
 * @param {Element} elm
 * @param {Element} source [its children may be moved into "elm"]
 */
export function updateElement(elm, source){
    updateAttributes(elm, source)
    updateChildren(elm, source)
}

export function updateAttributes(elm, source){
    for( const {name} of [...elm.attributes] )
        source.hasAttribute(name) || elm.removeAttribute(name)

    // cloned, because `setAttribute` throws on a name such as "@click", which a template may have
    for( const attribute of source.attributes )
        elm.getAttribute(attribute.name) == attribute.value || elm.setAttributeNode(attribute.cloneNode())
}

function updateChildren(elm, source){
    // an equal child stays where it is: taken out, even for a moment, it would lose the focus, or a click that has just begun
    let rest = [...elm.childNodes] // the old children that have no place yet

    for( const child of [...source.childNodes] ){
        const index = rest.findIndex(node => node.isEqualNode(child))

        if( index < 0 )
            elm.insertBefore(child, rest[0] || null)
        else {
            rest.slice(0, index).forEach(node => node.remove())
            rest = rest.slice(index + 1)
        }
    }

    rest.forEach(node => node.remove())
}

export const isWebComponent = elm => !!elm.shadowRoot || elm.nodeName.includes('-')

/**
 * Changes in an element only what differs between two others, so that what it changed on itself stays
 * @param {HTMLElement} elm
 * @param {HTMLElement} before
 * @param {HTMLElement} after
 */
export function applyDifference(elm, before, after){
    for( const {name} of before.attributes )
        after.hasAttribute(name) || elm.removeAttribute(name)

    // cloned, see "updateAttributes"
    for( const attribute of after.attributes )
        attribute.name == 'class' || before.getAttribute(attribute.name) == attribute.value || elm.setAttributeNode(attribute.cloneNode())

    before.classList.forEach(name => after.classList.contains(name) || elm.classList.remove(name))
    after.classList.forEach(name => before.classList.contains(name) || elm.classList.add(name))

    if( before.innerHTML == after.innerHTML ) return

    const [children, oldChildren, newChildren] = [elm, before, after].map(node => [...node.childNodes]),
        getKinds = nodes => nodes.map(node => node.nodeName + node.className).join()

    // By their place, and not by what they hold: a number in a field was typed after the field was rendered (#1793).
    // Not when the app added, moved or took away a child, or the new text gives other ones
    if( getKinds(children) == getKinds(oldChildren) && getKinds(oldChildren) == getKinds(newChildren) )
        newChildren.forEach((child, i) => child.isEqualNode(oldChildren[i]) || children[i].replaceWith(child))
    else
        updateChildren(elm, after)
}

/**
 * How long a CSS transition lasts inside an element, in milliseconds. The browser itself parses the value, so every valid
 * one works, and one that is not valid gives 0
 * @param {HTMLElement} parent
 * @param {String} transition [value of the CSS "transition" property, which may use the CSS variables of "parent"]
 */
export function getTransitionDuration( parent, transition ){
    const probe = document.createElement('span')

    probe.style.transition = transition
    parent.append(probe)

    const duration = parseFloat(getComputedStyle(probe).transitionDuration) * 1000

    probe.remove()
    return duration || 0
}

export function placeCaretAfterNode( node ){
    if( !node || !node.parentNode ) return

    var sel = window.getSelection()
    if( !sel ) return

    var range = document.createRange()
    range.setStartAfter(node)
    // not "addRange", which puts no caret inside a shadow root in WebKit (#1591)
    sel.collapse(range.startContainer, range.startOffset)
}

/**
 * a copy of the selected range, which stays in its place when the selection changes. Also inside a shadow root, where Chromium
 * and WebKit let the window's selection end at the host (#1591)
 * @param {HTMLElement} scope [the <tags> element]
 * @returns {Range|undefined} undefined when nothing is selected
 */
export function getCaretRange( scope ){
    const selection = window.getSelection(),
        root = scope.getRootNode(),
        // only Chromium has "getSelection" on a shadow root
        source = root.getSelection ? root.getSelection() : selection,
        range = source.rangeCount ? source.getRangeAt(0).cloneRange() : undefined

    if( scope.contains(range?.startContainer) ) return range

    // WebKit. Safari 17 takes only the root itself, not the later "{ shadowRoots }"
    const composed = root instanceof ShadowRoot && selection.getComposedRanges?.(root)[0]

    if( composed && range ){
        // the text may be shorter by now: these places do not move with the DOM, and one past the end of a node throws (#1780)
        const within = (node, offset) => Math.min(offset, (node.data ?? node.childNodes).length)

        range.setStart(composed.startContainer, within(composed.startContainer, composed.startOffset))
        range.setEnd(composed.endContainer, within(composed.endContainer, composed.endOffset))
    }

    return range
}

/** do two ranges, either of which may be missing, start and end at the same places */
export const isSameRange = (a, b) => ['startContainer', 'startOffset', 'endContainer', 'endOffset'].every(key => a?.[key] == b?.[key])

/**
 * the node right before the caret. A caret in or after the last <br>, which mix mode keeps there, counts as before it
 * @returns {Node|null|undefined} none when text is selected, or when the caret is after the first character of a text
 */
export function getNodeBeforeCaret( scope ){
    const { collapsed, startContainer, startOffset } = getCaretRange(scope) || {}

    if( !collapsed ) return

    if( startContainer.nodeType != 1 || startContainer.nodeName == 'BR' )
        return startOffset ? null : startContainer.previousSibling

    const node = startContainer.childNodes[startOffset - 1]

    return node?.nodeName == 'BR' && !node.nextSibling ? node.previousSibling : node
}

/**
 * the node right after a place in the DOM, past empty texts
 * @param {String} ignore [a text of nothing but this character counts as empty too]
 * @returns {Node|null|undefined} the given text node itself when text follows in it
 */
export function getNodeAfter( node, offset, ignore = '' ){
    if( node?.nodeType == 1 )
        node = node.childNodes[offset], offset = 0

    while( node?.nodeType == 3 && !node.data.slice(offset).replaceAll(ignore, '') )
        node = node.nextSibling, offset = 0

    return node
}

/** the node right after the caret, past the zero-width spaces that mix mode puts between tags */
export function getNodeAfterCaret( scope ){
    const { startContainer, startOffset } = getCaretRange(scope) || {}

    return getNodeAfter(startContainer, startOffset, ZERO_WIDTH_CHAR)
}

/**
 * the character before a place in the DOM, also when it is in an earlier text node: the text nodes of mix mode are not joined
 * @returns {String} empty after anything but text (a tag, a line break) and at the start
 */
export function getCharBefore(node, offset) {
    if( node.nodeType == 1 )
        node = node.childNodes[offset - 1], offset = undefined

    for( ; node?.nodeType == 3; node = node.previousSibling, offset = undefined ) {
        const text = node.data.slice(0, offset)
        if( text ) return text.slice(-1)
    }

    return ''
}

// when nothing is left before a tag, at the start of a line or after another tag, the browser puts a <br> there, which
// would be saved as a line break. With a zero-width space before the tag it does not (#1751)
// @param {Boolean} startsLine [a line break will replace the range, so the tag is going to be at the start of a line]
export function keepPlaceBeforeTag(range, startsLine){
    const nextNode = getNodeAfter(range.endContainer, range.endOffset)

    if( isNodeTag.call(this, nextNode) && (startsLine || ['', '\n'].includes(getCharBefore(range.startContainer, range.startOffset))) )
        nextNode.before(ZERO_WIDTH_CHAR)
}

// the range without the tags that it starts or ends in, as a mouse selection does: such a tag stays whole, and new content goes beside it.
// A new range, because in Firefox a copy of the selection still deletes the text in the tag after its end was moved
export function getRangeBetweenTags(range){
    const [startTag, endTag] = [range.startContainer, range.endContainer].map(node => this.getTagElms().find(tagElm => tagElm.contains(node))),
          newRange = document.createRange()

    startTag ? newRange.setStartAfter(startTag) : newRange.setStart(range.startContainer, range.startOffset)
    endTag ? newRange.setEndBefore(endTag) : newRange.setEnd(range.endContainer, range.endOffset)
    return newRange
}

// deletes the text and the line breaks of a range of the mix-mode input, also inside a <b> or a <div>, and leaves its tags
export function deleteTextInRange(range){
    const { startContainer, startOffset, endContainer, endOffset } = range,
          notInTag = node => isNodeTag.call(this, node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
          walker = document.createTreeWalker(this.DOM.input, NodeFilter.SHOW_ALL, notInTag),
          nodes = []

    while( walker.nextNode() )
        range.intersectsNode(walker.currentNode) && nodes.push(walker.currentNode)

    nodes.forEach(node => {
        if( node.nodeName == 'BR' )
            node.remove()

        else if( node.nodeType == 3 ){
            const start = node == startContainer ? startOffset : 0
            node.deleteData(start, (node == endContainer ? endOffset : node.length) - start)
        }
    })
}

/**
 * iterate all tags, checking if multiple ones are close-siblings and if so, add a zero-space width character between them,
 * which forces the caret to be rendered when the selection is between tags.
 * Also do that if the tag is the first node, or the first of a line, where typed text would go to the line before (#1809).
 * @param {Array} tags
 */
export function fixCaretBetweenTags(tags) {
    tags.forEach(tag => {
        if( !tag.previousSibling || getSetTagData(tag.previousSibling) || getCharBefore(tag.previousSibling) == '\n' )
            tag.before(ZERO_WIDTH_CHAR)
    })
}

