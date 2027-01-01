import { sameStr, removeCollectionProp, omit, isObject, parseHTML, removeTextChildNodes, escapeHTML, extend, concatWithoutDups, getUID, isNodeTag, injectAtCaret, placeCaretAfterNode, getSetTagData, updateElement, updateAttributes, applyDifference, isWebComponent, isAllowed, isAround, isInFieldElsewhere, getCaretRange, fixCaretBetweenTags, getTransitionDuration, isTextLocked, splitClasses, hasClasses, toggleClasses, splitMixText, logger, warnOfHookError, isSameData } from './parts/helpers'
import DEFAULTS from './parts/defaults'
import _dropdown, { initDropdown } from './parts/dropdown'
import { getPersistedData, setPersistedData, clearPersistedData } from './parts/persist'
import TEXTS from './parts/texts'
import templates from './parts/templates'
import EventDispatcher from './parts/EventDispatcher'
import events, { triggerChangeEvent, noteContent } from './parts/events'
import { UPDATE_DELAY, ZERO_WIDTH_CHAR } from './parts/constants'

// the key of the template data that holds what is already escaped. A symbol, so that no tag data from JSON can have it
const ESCAPED = Symbol()

/**
 * @constructor
 * @param {Object} input    DOM element
 * @param {Object} settings settings object
 */
function Tagify( input, settings ){
    if( !input ){
        logger.warn('input element not found', input)
        // return an empty mock of all methods, so the code using tagify will not break
        // because it might be calling methods even though the input element does not exist
        const mockInstance = new Proxy(this, { get(){ return () => mockInstance } })
        return mockInstance
    }

    if( input.__tagify ){
        logger.warn('input element is already Tagified - Same instance is returned.', input)
        return input.__tagify
    }

    extend(this, EventDispatcher(this))
    this.isFirefox = (/firefox|fxios/i).test(navigator.userAgent) && !(/seamonkey/i).test(navigator.userAgent)
    this.isIE = window.document.documentMode; // https://developer.mozilla.org/en-US/docs/Web/API/Document/compatMode#Browser_compatibility

    settings = settings || {};
    this.getPersistedData = getPersistedData(settings.id)
    this.setPersistedData = setPersistedData(settings.id)
    this.clearPersistedData = clearPersistedData(settings.id)
    this.applySettings(input, settings)

    this.state = {
        inputText: '',
        editing : false,
        composing: false,
        actions : {},   // UI actions for state-locking
        mixMode : {},
        dropdown: {},
        history : {redos: 0}, // what onBeforeInput knows of the browser's undo history of the input
        ownReasons: new Set(), // the reasons for which Tagify's own checks refused a tag
        flaggedTags: {} // in mix-mode, when a string is detetced as potential tag, and the user has chocen to close the suggestions dropdown, keep the record of the tasg here
    }

    this.value = [] // tags' data

    // events' callbacks references will be stores here, so events could be unbinded
    this.listeners = {}

    this.DOM = {} // Store all relevant DOM elements in an Object

    this.build(input)
    initDropdown.call(this)

    this.getCSSVars()
    this.loadOriginalValues()

    this.events.customBinding.call(this)
    this.events.binding.call(this)
    input.autofocus && this.DOM.input.focus()
    input.__tagify = this
}

Tagify.prototype = {
    _dropdown,
    placeCaretAfterNode,
    getSetTagData,
    helpers: {sameStr, removeCollectionProp, omit, isObject, parseHTML, escapeHTML, extend, concatWithoutDups, getUID, isNodeTag},

    customEventsList : ['change', 'add', 'remove', 'invalid', 'input', 'paste', 'click', 'dblclick', 'keydown', 'focus', 'blur', 'edit:input', 'edit:beforeUpdate', 'edit:updated', 'edit:start', 'edit:keydown', 'dropdown:show', 'dropdown:hide', 'dropdown:select', 'dropdown:updated', 'dropdown:noMatch', 'dropdown:scroll'],
    dataProps: ['__isValid', '__removed', '__originalData', '__originalHTML', '__originalText', '__preInvalidData', '__textValue', '__tagId'], // internal-uasge props

    trim(text){
        return this.settings.trim && text && typeof text == "string" ? text.trim() : text
    },

    // expose this handy utility function
    parseHTML,

    templates,

    parseTemplate(template, data){
        template = this.settings.templates[template] || template;
        return parseHTML( template.apply(this, data) )
    },

    set whitelist( arr ){
        const isArray = arr && Array.isArray(arr)
        this.settings.whitelist = isArray ? arr : []
        this.setPersistedData(isArray ? arr : [], 'whitelist')
    },

    get whitelist(){
        return this.settings.whitelist
    },

    set userInput( state ){
        // a locked field stays locked, and gets the value once it is unlocked (setReadonly)
        if( (this.settings.readonly || this.settings.disabled) && this.unlockedSettings ){
            this.unlockedSettings.userInput = !!state
            return
        }

        this.settings.userInput = !!state
        this.setContentEditable(!!state)
    },

    get userInput(){
        return this.settings.userInput
    },

    generateClassSelectors(classNames){
        for( let name in classNames ) {
            let currentName = name;
            Object.defineProperty(classNames, currentName + "Selector" , {
                // all classes of a tag: its text may have the first one too, such as "flex". For the others a template may use only the first
                // `[class~="px-2.5"]`, since `.px-2.5` is not a valid selector, and jsdom has no `CSS.escape()`. `stringify` escapes a `\`
                get(){ return splitClasses(this[currentName]).slice(0, currentName == 'tag' ? undefined : 1).map(name => `[class~=${JSON.stringify(name)}]`).join('') }
            })
        }
    },

    applySettings( input, settings ){
        DEFAULTS.templates = this.templates

        var mixModeDefaults = {
            pasteAsTags: false,
            dropdown: {
                position: "text"
            }
        }

        var mergedDefaults = extend({}, DEFAULTS, (settings.mode == 'mix' ? mixModeDefaults : {}));
        this.origSettings = extend({}, settings);
        var _s = this.settings = extend({}, mergedDefaults, settings)

        _s.disabled = input.hasAttribute('disabled')
        _s.readonly = _s.readonly || input.hasAttribute('readonly')
        _s.placeholder = escapeHTML(input.getAttribute('placeholder') || _s.placeholder || "")
        _s.required = _s.required || input.hasAttribute('required')

        this.generateClassSelectors(_s.classNames)

        if( this.isIE )
            _s.autoComplete = false; // IE goes crazy if this isn't false

        // backward-compatibility for old version of "autoComplete" setting:
        if( "autoComplete" in settings && !isObject(settings.autoComplete) ){
            _s.autoComplete = {...DEFAULTS.autoComplete, enabled: settings.autoComplete}
        }

        if( _s.mode == 'mix' ){
            _s.pattern = _s.pattern || /@/;
            _s.autoComplete.rightKey = true
            _s.delimiters = settings.delimiters || null // default dlimiters in mix-mode must be NULL

            // needed for "filterListItems". This assumes the user might have forgotten to manually
            // define the same term in "dropdown.searchKeys" as defined in "tagTextProp" setting, so
            // by automatically adding it, tagify is "helping" out, guessing the intesntions of the developer.
            if( _s.tagTextProp && !_s.dropdown.searchKeys.includes(_s.tagTextProp) )
                _s.dropdown.searchKeys = [..._s.dropdown.searchKeys, _s.tagTextProp] // a new array: this one may be that of DEFAULTS
        }

        // a "pattern" given as a string validates like the "pattern" attribute (mix mode reads it as the prefix of a tag)
        if( typeof _s.pattern == 'string' && _s.mode != 'mix' )
            try { _s.pattern = new RegExp(_s.pattern) }
            catch(e){}

        if( input.pattern )
            try { _s.pattern = new RegExp(input.pattern)  }
            catch(e){}

        // Convert the "delimiters" setting into a REGEX object
        if( _s.delimiters ){
            _s._delimiters = _s.delimiters;
            try { _s.delimiters = new RegExp(this.settings.delimiters, "g") }
            catch(e){}
        }

        ["whitelist", "blacklist"].forEach(name => {
            const attrVal = input.getAttribute('data-' + name)

            // a comma splits when the setting is not given, also in mix mode. `undefined` (the setting is off) does not split
            if( attrVal )
                _s[name] = attrVal.split(_s.delimiters || ('delimiters' in settings ? undefined : ','))
                    .map(item => this.trim(item))
                    .filter(item => item)
        })

        this.TEXTS = {...TEXTS, ...(_s.texts || {})}

        // it makes sense to enable "includeSelectedTags" in "select-mode"
        if( _s.mode == 'select' ){
            _s.dropdown.includeSelectedTags = true
        }

        // make sure the dropdown will be shown on "focus" and not only after typing something (in "select" mode)
        if( (_s.mode == 'select' && !settings.dropdown?.enabled) || !_s.userInput ){
            _s.dropdown.enabled = 0
        }

        // a field created read-only or disabled is locked; unlocking gives back what the lock takes (setReadonly)
        if( _s.disabled || _s.readonly ){
            this.unlockedSettings = { userInput: _s.userInput, dropdownEnabled: _s.dropdown.enabled }
            _s.userInput = false
            _s.dropdown.enabled = _s.disabled ? false : 0
        }

        // the merge of the settings copies objects, and a DOM node that is not an element (a shadow root, a text node) does not survive the copy
        _s.dropdown.appendTarget = settings.dropdown?.appendTarget;

        if( settings.mixMode?.insertAfterTag instanceof Node )
            _s.mixMode.insertAfterTag = settings.mixMode.insertAfterTag;

        if ( _s.dropdown.includeSelectedTags === undefined )
            _s.dropdown.includeSelectedTags = _s.duplicates;

        // get & merge persisted data with current data
        let persistedWhitelist = this.getPersistedData('whitelist');

        if( Array.isArray(persistedWhitelist))
            this.whitelist = Array.isArray(_s.whitelist)
                ? concatWithoutDups(_s.whitelist, persistedWhitelist)
                : persistedWhitelist;
    },

    /**
     * Returns a string of HTML element attributes
     * @param {Object} data [Tag data]
     */
    getAttributes( data ){
        var attrs = this.getCustomAttributes(data), s = '', k;

        for( k in attrs )
            s += " " + k + (data[k] !== undefined ? `="${attrs[k]}"` : "");

        return s;
    },

    /**
     * Returns an object of attributes to be used for the templates
     */
    getCustomAttributes( data ){
        // only items which are objects have properties which can be used as attributes
        if( !isObject(data) )
            return '';

        var output = {}, propName;

        for( propName in data ){
            // the data may come from a user: a name must not end the attribute it is written as, nor be an event handler
            if( /^$|[\s"'<>\/=]|^on/i.test(propName) )
                continue

            if( propName.slice(0,2) != '__' && propName != 'class' && Object.hasOwn(data, propName) && data[propName] !== undefined )
                output[propName] = data[ESCAPED]?.[propName] === data[propName] ? data[propName] : escapeHTML(data[propName] + "")
        }
        return output
    },

    setStateSelection(){
        const { anchorNode, anchorOffset, direction } = window.getSelection(),
            range = getCaretRange(this.DOM.scope),
            // where the selection began: at its end, when text was selected backwards. In a shadow root "anchorNode" is the host, in
            // Chromium and WebKit, and only "direction" tells it (#1780). Not every browser has that
            anchor = direction == 'backward' || anchorNode == range?.endContainer && anchorOffset == range?.endOffset ? 'end' : 'start'

        // save last selection place to be able to inject anything from outside to that specific place
        var sel = {
            anchorOffset: range?.[anchor + 'Offset'],
            anchorNode  : range?.[anchor + 'Container'],
            range
        }

        this.state.selection = sel
        return sel
    },

    /**
     * in mix mode, where a node added without a range goes: the caret of the moment, or else the caret saved last,
     * each only when it is in the input and not in the text of a tag being edited
     * @returns {Range|null} [null: at the end of the text]
     */
    getMixInsertRange(){
        const isInInput = range => !!range && this.DOM.input.contains(range.startContainer)
                && !(range.startContainer.nodeType == 1 ? range.startContainer : range.startContainer.parentElement).closest(this.settings.classNames.tagSelector);

        // a saved Range stays where it was when the caret moves
        if( isInInput(getCaretRange(this.DOM.scope)) )
            this.setStateSelection()

        return isInInput(this.state.selection?.range) ? this.state.selection.range : null
    },

    /**
     * Get specific CSS variables which are relevant to this script.
     * The result is saved on the instance in "this.CSSVars"
     */
    getCSSVars(){
        this.CSSVars = {
            tagHideTransition: getTransitionDuration(this.DOM.scope, 'var(--tag-hide-transition)')
        }
    },

    /**
     * builds the HTML of this component
     * @param  {Object} input [DOM element which would be "transformed" into "Tags"]
     */
    build( input ){
        var DOM  = this.DOM,
            labelWrapper = input.closest('label');

        if( this.settings.mixMode.integrated ){
            DOM.originalInput = null;
            DOM.scope = input;
            DOM.input = input;
        }

        else {
            DOM.originalInput = input
            DOM.originalInput_tabIndex = input.tabIndex
            DOM.scope = this.parseTemplate('wrapper', [input, this.settings])
            DOM.input = DOM.scope.querySelector(this.settings.classNames.inputSelector)
            input.parentNode.insertBefore(DOM.scope, input)
            input.tabIndex = -1; // do not allow focus or typing directly, once tagified
        }

        // fixes tagify nested inside a <label> tag from getting focus when clicked on
        if( labelWrapper )
            labelWrapper.setAttribute('for', '')
    },

    /**
     * revert any changes made by this component
     */
    destroy(){
        // first, so that nothing that throws below can leave the interval running
        clearInterval(this.listeners?.originalInputValueObserverInterval)
        this.events.unbindGlobal.call(this)
        this.DOM.scope.parentNode?.removeChild(this.DOM.scope)
        this.DOM.originalInput.tabIndex = this.DOM.originalInput_tabIndex
        delete this.DOM.originalInput.__tagify
        this.dropdown.hide(true)
        this.removeAllCustomListeners()
        clearTimeout(this.dropdownHide__bindEventsTimeout)
    },

    /**
     * if the original input has any values, add them as tags
     */
    loadOriginalValues( value ){
        var lastChild,
            _s = this.settings

        // temporarily block firing the "change" event on the original input until
        // this method finish removing current value and adding a new one
        this.state.blockChangeEvent = true

        if( value === undefined ){
            const fieldValue = _s.mixMode.integrated ? this.DOM.input.textContent : this.DOM.originalInput.value,
                  isFirstLoad = this.state.lastOriginalValueReported === undefined

            // the saved value is only for the first load: later, an empty field was emptied by the page,
            // for example by a form reset (#1819)
            value = fieldValue || (isFirstLoad && this.getPersistedData('value'))
        }

        this.removeAllTags({ withoutChangeEvent:true })

        // mix mode loads text: ['a'] becomes '[[{"value":"a"}]]'. Not before the old tags are gone: while a tag is
        // in the field, "normalizeTags" does not find its whitelist item
        if( _s.mode == 'mix' && Array.isArray(value) )
            value = value.flatMap(tag => isObject(tag) ? tag : this.normalizeTags([tag], null)).map(tag => _s.mixTagsInterpolator.join(JSON.stringify(tag))).join('')

        if( value ){
            if( _s.mode == 'mix' ){
                this.parseMixTags(value)

                lastChild = this.DOM.input.lastChild

                // fixes a Chrome bug, when the last node in `mix-mode` is a tag, the caret appears at the far-top-top, outside the field
                if( !lastChild || lastChild.tagName != 'BR' )
                    this.DOM.input.insertAdjacentHTML('beforeend', '<br>')

                noteContent.call(this)
            }

            else{
                try{
                    if( JSON.parse(value) instanceof Array )
                        value = JSON.parse(value)
                }
                catch(err){}
                this.addTags(value, true).forEach(tag => tag && toggleClasses.call(this, tag, _s.classNames.tagNoAnimation, true))
            }
        }

        else
            this.postUpdate()

        this.state.lastOriginalValueReported = _s.mixMode.integrated ? '' : this.DOM.originalInput.value

        // the load itself stays silent, because its value was just reported; a change that follows it at once is not
        this.state.blockChangeEvent = false
    },

    cloneEvent(e){
        var clonedEvent = {}
        for( var v in e )
            if( v != 'path' )
                clonedEvent[v] = e[v]
        return clonedEvent
    },

    /**
     * Toogle global loading state on/off
     * Useful when fetching async whitelist while user is typing
     * @param {Boolean} isLoading
     */
    loading( isLoading ){
        this.state.isLoading = isLoading
        toggleClasses.call(this, this.DOM.scope, this.settings.classNames.scopeLoading, !!isLoading)
        return this
    },

    /**
     * Toogle a tag loading state on/off
     * @param {Boolean} isLoading
     */
    tagLoading( tagElm, isLoading ){
        if( tagElm )
            toggleClasses.call(this, tagElm, this.settings.classNames.tagLoading, !!isLoading)
        return this
    },

    /**
     * Toggles class on the main tagify container ("scope")
     * @param {String} className
     * @param {Boolean} force
     */
    toggleClass( className, force ){
        if( typeof className == 'string' )
            toggleClasses.call(this, this.DOM.scope, className, force)
    },

    toggleScopeValidation( validation ){
        var isValid = validation === true || validation === undefined; // initially it is undefined

        if( !this.settings.required && validation && validation === this.TEXTS.empty)
            isValid = true

        this.toggleClass(this.settings.classNames.tagInvalid, !isValid)
        this.DOM.scope.title = isValid ? '' : validation || '' // "validate" may give no reason
    },

    toggleFocusClass( force ){
        this.toggleClass(this.settings.classNames.focus, !!force)
    },

    /**
     * Sets the templates placeholder after initialization
     * @param {String} str
     */
    setPlaceholder(str) {
        ['data', 'aria'].forEach(p => this.DOM.input.setAttribute(`${p}-placeholder`, str))
    },

    triggerChangeEvent,

    events,

    fixFirefoxLastTagNoCaret(){
        return // seems to be fixed in newer version of FF, so retiring below code (for now)
        // var inputElm = this.DOM.input

        // if( this.isFirefox && inputElm.childNodes.length && inputElm.lastChild.nodeType == 1 ){
        //     inputElm.appendChild(document.createTextNode("\u200b"))
        //     this.setRangeAtStartEnd(true, inputElm)
        //     return true
        // }
    },

    /** https://stackoverflow.com/a/59156872/104380
     * @param {Boolean} start indicating where to place it (start or end of the node)
     * @param {Object}  node  DOM node to place the caret at
     */
    setRangeAtStartEnd( start, node ){
        if( !node ) return;

        start = typeof start == 'number' ? start : !!start
        node = node.lastChild || node;
        var sel = document.getSelection()

        // do not take the caret, nor the focus, from an element outside this tagify instance
        if( !this.DOM.scope.contains(this.DOM.scope.getRootNode().activeElement) ) {
            return true
        }

        try{
            if( sel.rangeCount >= 1 ){
                ['Start', 'End'].forEach(pos =>
                    sel.getRangeAt(0)["set" + pos](node, start === true ? 0 : start ? start : node.length) // `true` is the start, not the offset 1
                )
            }
        } catch(err){
            console.warn(err)
        }
    },

    insertAfterTag( tagElm, newNode ){
        const fromSettings = !newNode

        newNode = newNode || this.settings.mixMode.insertAfterTag;

        if( !tagElm || !tagElm.parentNode || !newNode ) return

        newNode = typeof newNode == 'string'
            ? document.createTextNode(newNode)
            // a Node is in one place only: each tag gets its own copy of the setting's
            : fromSettings ? newNode.cloneNode(true) : newNode

        tagElm.parentNode.insertBefore(newNode, tagElm.nextSibling)
        return newNode
    },

    // compares all "__originalData" property values with the current "tagData" properties
    // and returns "true" if something changed.
    editTagChangeDetected(tagData) {
        var originalData = tagData.__originalData,
            { tagTextProp } = this.settings;

        // a tag without the `tagTextProp` property shows another text, such as its `value`: the typed text is compared with that (#1700)
        if( originalData && !(tagTextProp in originalData) && tagData[tagTextProp] != tagData.__originalText )
            return true

        for( var prop in originalData )
            if( !this.dataProps.includes(prop) && tagData[prop] != originalData[prop] )
                return true

        return false; // not changed
    },

    // returns the node which has the actual tag's content
    getTagTextNode(tagElm){
        return tagElm.querySelector(this.settings.classNames.tagTextSelector)
    },

    // sets the text of a tag
    setTagTextNode(tagElm, HTML){
        this.getTagTextNode(tagElm).innerHTML = escapeHTML(HTML)
    },

    /**
     * Enters a tag into "edit" mode
     * @param {Node} tagElm the tag element to edit. if nothing specified, use last last
     */
    editTag( tagElm, opts ){
        tagElm = tagElm || this.getLastTag()
        opts = opts || {}

        var _s = this.settings,
            editableElm = this.getTagTextNode(tagElm),
            tagIdx = this.getNodeIndex(tagElm),
            tagData = getSetTagData(tagElm),
            _CB = this.events.callbacks,
            isValid = true,
            isSelectMode = _s.mode == 'select'

        // a refused edit is still open: go on with it. Started again, Escape would bring back the refused text (#1670)
        if( hasClasses(tagElm, _s.classNames.tagEditing) ){
            editableElm.focus()
            this.setRangeAtStartEnd(false, editableElm)
            return this
        }

        // select mode is a bit different as clicking the tagify's content once will get into edit-mode if a value
        // is already selected, and there cannot be a dropdown already open at this point.
        !isSelectMode && this.dropdown.hide()

        if( !editableElm ){
            logger.warn('Cannot find element in Tag template: .', _s.classNames.tagTextSelector);
            return;
        }

        if( tagData instanceof Object && "editable" in tagData && !tagData.editable )
            return

        // What the tag shows for its data. In select mode it is rendered again, since the user may have typed in the text already:
        // Tab puts the caret there without starting an edit, and a click then starts it
        const originalHTML = tagElm.cloneNode(true),
            originalTextElm = isSelectMode ? this.getTagTextNode(this.createTagElem({...tagData})) : editableElm,
            getText = elm => this.input.normalize.call(this, elm, { trim: true }), // as the end of the edit reads it, without an app's icon
            originalText = getText(originalTextElm)

        // The tag to go back to must not hold that typed text: when the user types `Annx` over `Ann`, clicks it and deletes the `x`,
        // `Annx` would come back (#1707)
        if( getText(editableElm) != originalText )
            this.getTagTextNode(originalHTML).innerHTML = originalTextElm.innerHTML

        // cache the original data, on the DOM node, before any modification ocurs, for possible revert
        tagData = getSetTagData(tagElm, {
            __originalData: extend({}, tagData),
            __originalHTML: originalHTML,
            // the tag of `addEmptyTag()` counts as empty: a text its template shows is still to be saved
            __originalText: tagData.value === '' ? '' : originalText
        })
        // re-set the tagify custom-prop on the clones element (because cloning removed it)
        getSetTagData(tagData.__originalHTML, tagData.__originalData)

        editableElm.setAttribute('contenteditable', 'plaintext-only') // bold text would not be saved (#1717)
        toggleClasses.call(this, tagElm, _s.classNames.tagEditing, true)

        // because "editTag" method can be called manually, make sure that "state.editing" is set correctly
        this.events.callbacks.onEditTagFocus.call(this, tagElm)

        editableElm.addEventListener('click'            , _CB.onEditTagClick.bind(this, tagElm))
        editableElm.addEventListener('focus'            , _CB.onEditTagFocus.bind(this, tagElm)) // back in an edit that a refusal left open
        editableElm.addEventListener('blur'             , _CB.onEditTagBlur.bind(this, this.getTagTextNode(tagElm)))
        editableElm.addEventListener('input'            , _CB.onEditTagInput.bind(this, editableElm))
        editableElm.addEventListener('paste'            , _CB.onEditTagPaste.bind(this, editableElm))
        editableElm.addEventListener('keydown'          , e => _CB.onEditTagkeydown.call(this, e, tagElm))
        editableElm.addEventListener('compositionstart' , _CB.onCompositionStart.bind(this))
        editableElm.addEventListener('compositionend'   , _CB.onCompositionEnd.bind(this))
        // the tag may stay for many edits: the same function is never added twice
        tagElm.shadowRoot?.addEventListener('blur'      , _CB.onShadowRootBlur, true)

        if( !opts.skipValidation )
            isValid = this.editTagToggleValidity(tagElm)

        editableElm.originalIsValid = isValid
        // for `maxTags`: false for a refused tag and for that of `addEmptyTag()`
        editableElm.wasCounted = this.value.some(({__tagId}) => __tagId == tagData.__tagId)

        // in select mode a click on the value opens the list: that is not an edit (decision 18)
        !isSelectMode && this.trigger("edit:start", { tag:tagElm, index:tagIdx, data:tagData, isValid })

        editableElm.focus()
        !isSelectMode && this.setRangeAtStartEnd(false, editableElm) // place the caret at the END of the editable tag text

        _s.dropdown.enabled === 0 && !isSelectMode && this.dropdown.show()
        this.state.hasFocus = true

        return this
    },

    /**
     * If a tag is invalid, for any reason, set its class to "not allowed" (see defaults file)
     * @param {Node} tagElm required
     * @param {Object} tagData optional
     * @returns true if valid, a string (reason) if not
     */
    editTagToggleValidity( tagElm, tagData ){
        var tagData = tagData || getSetTagData(tagElm),
            isValid;

        if( !tagData ){
            logger.warn("tag has no data: ", tagElm, tagData)
            return;
        }

        isValid = !("__isValid" in tagData) || tagData.__isValid === true

        if( !isValid ){
            this.removeTagsFromValue(tagElm)
        }

        //this.validateTag(tagData);

        toggleClasses.call(this, tagElm, this.settings.classNames.tagNotAllowed, !isValid)
        this.update() // after the class, by which mix mode saves the tag (see "getMixedTagsAsString")
        tagData.__isValid = isValid;

        return tagData.__isValid
    },

    /**
     * Ends the edit of a tag and saves it
     * @param {Node} tagElm
     * @param {Object} tagData the data to save
     * @param {Element|false} focusMovedOn the other element the user went on to, which keeps the focus. It may be a field inside this tag
     */
    onEditTagDone(tagElm, tagData, focusMovedOn){
        tagElm = tagElm || this.state.editing.scope
        tagData = tagData || {}

        var _s = this.settings,
            currentData = getSetTagData(tagElm),
            eventData = {
                tag         : tagElm,
                index       : this.getNodeIndex(tagElm),
                previousData: currentData?.__originalData || currentData, // typing already wrote the new text into the tag's own data
                data        : tagData
            }

        this.trigger("edit:beforeUpdate", eventData, {cloneData:false})

        this.state.editing = false;

        delete tagData.__originalData
        delete tagData.__originalHTML
        delete tagData.__originalText

        // a refused tag that the hook kept was left out of the field of mix mode: a valid edit brings it in
        if( tagData.__isValid === true )
            delete tagData.__removed

        // some scenarrios like in the one in the demos page with textarea that has 2 whitelists, one of the whitelist might be
        // an array of objects with a property defined the same as the `tagTextProp` setting (if used) but another whitelist
        // might be simpler - just an array of primitives.
        function veryfyTagTextProp() {
            var tagTextProp = tagData[_s.tagTextProp];

            // 'tagTextProp' might also be the number 0 so checking for `undefined` here:
            if( tagTextProp !== undefined ) {
                tagTextProp += ''; // cast possible number into a string
                return !!tagTextProp.trim?.()
            }

            if( !(_s.tagTextProp in tagData) )
                return !!tagData.value || tagData.value === 0
        }

        if( tagElm && tagElm.parentNode ){
            if( veryfyTagTextProp() ){
                const isFocusInTag = focusMovedOn && isAround(tagElm, focusMovedOn)

                tagElm = this.replaceTag(tagElm, tagData, focusMovedOn)
                this.editTagToggleValidity(tagElm, tagData)

                // the template made another field for the new text, so the focus is gone
                if( isFocusInTag && !focusMovedOn.isConnected )
                    focusMovedOn = false

                if( !focusMovedOn ){
                    if( _s.a11y.focusableTags )
                        tagElm.focus()
                    else if( _s.mode != 'select' )
                        // place caret after edited tag. In mix mode this gives the focus to the input
                        placeCaretAfterNode(tagElm)
                }
            }

            // the user deleted the whole text. The old one comes back before the "beforeRemoveTag" hook is asked, so that the hook can ask
            // "Remove Ann?", and a tag that it keeps is not blank (#1628). The tag of "addEmptyTag" has no old text
            else
                this.removeTags(tagElm.isNewTag ? tagElm : this.revertEditedTag(tagElm, focusMovedOn))
        }

        this.trigger("edit:updated", eventData)
        _s.dropdown.closeOnSelect && this.dropdown.hide()

        // check if any of the current tags which might have been marked as "duplicate" should be now un-marked
        if( this.settings.keepInvalidTags )
            this.reCheckInvalidTags()

        // the user clicked another tag, and since then it was replaced, for example by a listener: focus the new one. Not when a listener has
        // focused another field, nor after a click on a field inside the tag: the next Backspace would remove the whole tag
        if( focusMovedOn?.__tagifyReplacedBy && document.activeElement == document.body ){
            while( focusMovedOn.__tagifyReplacedBy )
                focusMovedOn = focusMovedOn.__tagifyReplacedBy

            focusMovedOn.focus()
        }
    },

    /**
     * Replaces an exisitng tag with a new one. Used for updating a tag's data
     * @param {Object} tagElm  [DOM node to replace]
     * @param {Object} tagData [data to create new tag from]
     * @param {Element|false} focusMovedOn [internal, see "onEditTagDone"]
     * @returns {Object} the new tag, or the same one when "focusMovedOn" is inside it
     */
    replaceTag(tagElm, tagData, focusMovedOn){
        if( !tagData || tagData.value === '' || tagData.value === undefined )
            tagData = tagElm.__tagifyTagData

        const { __originalData: beforeEdit } = tagData

        // the edit of a refused tag is open, and "editTagToggleValidity" wrote `false` over the reason
        if( tagData.__isValid === false && beforeEdit && !isAllowed(beforeEdit) )
            tagData.__isValid = beforeEdit.__isValid

        // see "onEditTagBlur". The tag is allowed: a `value` that is not its text, such as that of a whitelist item, now stays
        if( isAllowed(tagData) )
            delete tagData.__textValue

        var newTagElm = this.renderTag(tagData)

        // The tag is being edited: leave edit mode before it is swapped. Removing the focused element makes Chromium fire
        // "blur" inside `replaceChild`; the blur handler would then finish the edit by replacing the tag itself, and
        // `replaceChild` would fail because its node is gone. With no edit in progress that handler does nothing
        if( this.state.editing && this.state.editing.scope == tagElm )
            this.state.editing = false

        // In mix mode, undo must not go further back than an edit that ends here. The tags are inside the field, so `edited` (the field
        // after the last key) already has the text typed in this one, and does not show that Tagify replaces it (see "onBeforeInput"):
        // Ctrl+Z took away text from before the tag, and redo brought back the "@k" that the tag was made from (#1764)
        if( this.settings.mode == 'mix' && hasClasses(tagElm, this.settings.classNames.tagEditing) )
            this.state.history.edited = null

        // update DOM
        newTagElm = this.swapTagElm(tagElm, newTagElm, focusMovedOn)

        this.updateValueByDOMTags()
        return newTagElm
    },

    /**
     * Puts a new element in the place of a tag, once its edit is over
     * @param {Node} tagElm
     * @param {Node} newTagElm
     * @param {Element|false} focusMovedOn [see "onEditTagDone"]
     * @returns {Node} the element that is now in the field
     */
    swapTagElm(tagElm, newTagElm, focusMovedOn){
        const newTextElm = this.getTagTextNode(newTagElm)

        // the user went on to a field or a button inside this tag: replaced with its tag, it would lose the focus, or the click that
        // has just begun (#1697). So the tag stays, and gets a new text, without the listeners of the edit.
        // Not when the template gives the new text another kind of element, or none for the text
        if( focusMovedOn && isAround(tagElm, focusMovedOn) && newTagElm.nodeName == tagElm.nodeName && newTextElm ){
            const {__originalHTML} = getSetTagData(tagElm)

            this.getTagTextNode(tagElm).replaceWith(newTextElm.cloneNode(true))

            // A web component may change its own tag: write `role` to it, or a `quantity` that it shows in its field. It would not do that
            // again, so only what the edit itself changed is taken back here (#1771)
            if( isWebComponent(tagElm) ){
                const {tagEditing, tagInvalid} = this.settings.classNames,
                      title = __originalHTML.getAttribute('title')

                toggleClasses.call(this, tagElm, tagEditing, false)
                toggleClasses.call(this, tagElm, tagInvalid, false)
                title == null ? tagElm.removeAttribute('title') : tagElm.setAttribute('title', title)
            }
            else
                updateAttributes(tagElm, newTagElm)

            // In the tag, only what the template gives differently for the new text is changed, else nothing was typed. The rest may differ from
            // what the template gives: the number in a field was typed after the field was rendered (#1793)
            if( newTagElm != __originalHTML ){
                const before = this.createTagElem(this.getDataWithoutEdit(tagElm))

                // none for a new, empty tag, if a web component makes it then
                this.getTagTextNode(before)?.replaceWith(newTextElm.cloneNode(true))
                applyDifference(tagElm, before, newTagElm)
            }

            getSetTagData(tagElm, getSetTagData(newTagElm), true)
            tagElm.isNewTag = false // the tag of "addEmptyTag" has its value now
            // the browser's undo steps belong to the old text. For a replaced tag "onInputDOMChange" does this
            if( this.settings.mode == 'mix' )
                this.state.history.redos = this.state.history.typed = 0
            return tagElm
        }

        tagElm.__tagifyReplacedBy = newTagElm // see "removeTags" and "onFocusBlur"
        // Removing the old tag moves a caret inside it to the place of that tag. In mix mode the new tag is inserted first, so that
        // this place is after it: a button of the page that ended the edit may insert something there.
        // Not after Enter: the caret would already be where "onEditTagDone" places it, and Chromium then gives the input no focus
        if( focusMovedOn && this.settings.mode == 'mix' ){
            tagElm.before(newTagElm)
            tagElm.remove()
        }
        else
            tagElm.parentNode.replaceChild(newTagElm, tagElm)

        return newTagElm
    },

    /**
     * The data of a tag for `tagify.value` and the original field.
     * While a tag is edited, `getSetTagData()` already holds the text typed so far, which may be refused or dropped with Escape.
     * This gives the same data with the text from before the edit (#1675)
     * @param {Node} tagElm
     * @returns {Object}
     */
    getSavedTagData(tagElm){
        const {classNames, tagTextProp} = this.settings,
            tagData = getSetTagData(tagElm),
            originalData = tagData?.__originalData

        // being edited? Both checks are needed: `replaceTag()` may leave `__originalData` on a tag whose edit is over,
        // and a saved tag may have the class in its own `class` property
        if( !originalData || !hasClasses(tagElm, classNames.tagEditing) )
            return tagData

        // a tag that lacked the property stays without it: with an empty one, `addTags(tagify.value)` would skip the tag
        return tagTextProp in originalData ? {...tagData, [tagTextProp]: originalData[tagTextProp]} : omit(tagData, [tagTextProp])
    },

    /**
     * The data that a tag being edited goes back to: that of before the edit, with what the app has set on the tag since, such as a
     * `quantity` from a field of its own in the tag (#1786). `getSavedTagData()` differs: it keeps what typing says of the validity
     * @param {Node} tagElm
     * @returns {Object}
     */
    getDataWithoutEdit(tagElm){
        const {__originalData, ...tagData} = getSetTagData(tagElm)
        return {...__originalData, ...omit(tagData, [...this.dataProps, this.settings.tagTextProp])}
    },

    /**
     * Ends the edit of a tag without saving its text
     * @param {Node} tagElm
     * @param {Element|false} focusMovedOn [see "onEditTagDone"]
     * @returns {Node} the element that is now in the field
     */
    revertEditedTag(tagElm, focusMovedOn){
        const {__originalHTML, __originalData} = getSetTagData(tagElm),
            tagData = this.getDataWithoutEdit(tagElm),
            isValueStale = this.value.some(data => data.__tagId == tagData.__tagId && data.__originalData)

        this.state.editing = false

        if( isSameData(tagData, __originalData) ){
            tagElm = this.swapTagElm(tagElm, __originalHTML, focusMovedOn)
            // saved during the edit, after a refusal, with data that the app has set back since
            isValueStale && this.updateValueByDOMTags()
            return tagElm
        }

        // the app set data on the tag meanwhile, which the copy from before the edit does not show (#1786).
        // Not with "replaceTag": the tag keeps its `__tagId`, and one without a `value` would get the typed text
        const newTagElm = this.renderTag({...tagData})

        getSetTagData(newTagElm, tagData, true)
        toggleClasses.call(this, newTagElm, this.settings.classNames.tagNotAllowed, !isAllowed(tagData)) // the template may leave out `class`
        tagElm = this.swapTagElm(tagElm, newTagElm, focusMovedOn)
        this.updateValueByDOMTags()
        return tagElm
    },

    /**
     * update "value" (Array of Objects) by traversing all valid tags
     */
    updateValueByDOMTags(){
        this.value.length = 0;

        const { tagNotAllowed, tagHide } = this.settings.classNames

        this.getTagElms().forEach(node => {
            if( hasClasses(node, tagNotAllowed) || hasClasses(node, tagHide) ) return

            const tagData = this.getSavedTagData(node)
            node.isNewTag || tagData.value === '' || this.value.push(tagData) // `isNewTag`: see `addEmptyTag()`
        })

        this.update()

        // the open list of a tag that is typed stays as it is, see "removeTags"
        if( !this.state.tag || this.state.dropdown.query == null )
            this.dropdown.refilter()
    },

    /**
     * injects nodes/text at caret position, which is saved on the "state" when "blur" event gets triggered
     * @param {Node} injectedNode [the node to inject at the caret position]
     * @param {Object} selection [optional range Object. must have "anchorNode" & "anchorOffset"]
     */
    injectAtCaret( injectedNode, range ){
        range = range || this.getMixInsertRange()

        if( typeof injectedNode === 'string' )
            injectedNode = document.createTextNode(injectedNode)

        if( !injectedNode )
            return this

        const DOCUMENT_FRAGMENT_NODE = 11
        const insertedNodes = injectedNode.nodeType === DOCUMENT_FRAGMENT_NODE
            ? Array.prototype.slice.call(injectedNode.childNodes)
            : [injectedNode]

        if( !insertedNodes.length )
            return this

        if( !range ){
            this.appendMixTags(injectedNode)
            return this
        }

        const isValidInjectionPoint = this.DOM.scope.contains(range?.startContainer)

        if( !isValidInjectionPoint )
            return this

        injectAtCaret(injectedNode, range)

        this.updateValueByDOMTags() // updates internal "this.value"
        // it may have replaced a selected tag, and a duplicate of that one is allowed now (#1842)
        this.settings.keepInvalidTags && this.reCheckInvalidTags()
        this.update() // updates original input/textarea
        this.placeCaretAfterInsert(insertedNodes)

        return this
    },

    // runs `onInputDOMChange()` now on what changed in the input. The observer would do it only after the running script
    handleInputChanges(){
        let changes

        // a field created readonly or disabled has no observer. Outside mix mode it reports nothing, and no <br> belongs there.
        // A loop, because what is unwrapped from a <div> is reported as new changes
        while( (changes = this.listeners.inputMutationObserver?.takeRecords())?.length )
            this.events.callbacks.onInputDOMChange.call(this, changes)
    },

    /**
     * puts the caret after nodes that were just inserted in the mix-mode input, and saves it. First it lets `onInputDOMChange()`
     * add what belongs around a tag (a zero-width space, the last <br>), which the observer would do only after this call: then
     * the text typed next would land before the tag, or on a new line (#1723).
     * Call it after `update()`, which would save the last <br> as a line break
     * @param {Array} nodes
     */
    placeCaretAfterInsert( nodes ){
        const inserted = nodes.flatMap(node => [...node.childNodes, node]) // `onInputDOMChange()` unwraps a <div> around a tag

        this.handleInputChanges()

        // the <div> was saved as a line break, which went with it
        if( nodes.some(node => node.nodeType == 1 && !this.DOM.input.contains(node)) )
            this.update()

        this.settings.mode == 'mix' && fixCaretBetweenTags(this.getTagElms()) // before a tag that now starts a line (#1809)
        placeCaretAfterNode(inserted.findLast(node => this.DOM.input.contains(node) && node.nodeValue !== '')) // `onInputDOMChange()` removes an empty text at the end
        this.setStateSelection()
    },

    /**
     * input bridge for accessing & setting
     * @type {Object}
     */
    input : {
        set( value = '', updateDOM = true ){
            var _s = this.settings

            this.state.inputText = ""+value

            if( updateDOM ) {
                // Undo stops here (see "onBeforeInput"), also when the text stays the same, as when a refused "abc" is put back (#1792).
                // When the input is empty already, text that the user has undone can still be redone
                if( this.input.raw.call(this) )
                    this.state.history.edited = null

                this.DOM.input.innerHTML = escapeHTML(""+value);
                noteContent.call(this)
                value && this.toggleClass(_s.classNames.empty, !this.DOM.input.innerHTML) // remove the "empty" (is exists) class only if a value was added
            }

            this.input.autocomplete.suggest.call(this);
            this.input.validate.call(this);

        },

        raw(){
            return this.DOM.input.textContent
        },

        /**
         * Runs a key's action on the input's text from when it was pressed, then puts back what the user typed since, while a late
         * "beforeKeyDown" hook was waited for (#1854). Nothing is done when that text is gone: added meanwhile, or changed by the user
         * @param {String} text [the input's text when the key was pressed]
         */
        asOnKey( text, act ){
            const now = this.input.raw.call(this)

            if( this.input.autocomplete.completed.call(this, now) )
                text = now // an earlier Tab has completed it

            if( !now.startsWith(text) ) return

            const typedSince = now.slice(text.length)

            typedSince && this.input.set.call(this, text)
            act()

            // it takes the place of a refused text, which is selected (#1843). In select mode the selected value hides the input
            if( typedSince && !(this.settings.mode == 'select' && this.value.length) ){
                this.input.set.call(this, (window.getSelection().isCollapsed ? this.input.raw.call(this) : '') + typedSince)
                !this.state.editing && this.setRangeAtStartEnd(false, this.DOM.input)
            }
        },

        /**
         * Marks the tagify's input as "invalid" if the value did not pass "validateTag()"
         */
        validate(){
            var isValid = !this.state.inputText || this.validateTag({value:this.state.inputText}) === true;

            toggleClasses.call(this, this.DOM.input, this.settings.classNames.inputInvalid, !isValid)

            return isValid
        },

        // remove any child DOM elements that aren't of type TEXT (like <br>)
        normalize( node, options ){
            var clone = node || this.DOM.input, //.cloneNode(true),
                v = [];

            // when a text was pasted in FF, the "this.DOM.input" element will have <br> but no newline symbols (\n), and this will
            // result in tags not being properly created if one wishes to create a separate tag per newline.
            clone.childNodes.forEach(n => n.nodeType==3 && v.push(n.nodeValue))
            v = v.join("\n")

            try{
                // "delimiters" might be of a non-regex value, where this will fail ("Tags With Properties" example in demo page):
                v = v.replace(/(?:\r\n|\r|\n)/g, this.settings.delimiters.source.charAt(0))
            }
            catch(err){}

            v = v.replace(/\s/g, ' ')  // replace NBSPs with spaces characters

            return options?.trim ? this.trim(v) : v
        },

        /**
         * suggest the rest of the input's value (via CSS "::after" using "content:attr(...)")
         * @param  {String} s [description]
         */
        autocomplete : {
            suggest( data ){
                if( !this.settings.autoComplete.enabled ) return;

                data = data || {value:''}
                if (typeof data !== 'object') data = { value: data };

                var suggestedText = this.dropdown.getMappedValue(data) || '';

                if( typeof suggestedText != 'string' ) return

                var inputText = this.state.inputText.toLowerCase(),
                    suggestionStart = suggestedText.substr(0, this.state.inputText.length).toLowerCase(),
                    suggestionTrimmed = suggestedText.substring(this.state.inputText.length);

                if( !suggestedText || !this.state.inputText || suggestionStart != inputText ){
                    this.DOM.input.removeAttribute("data-suggest");
                    delete this.state.inputSuggestion
                }
                else{
                    this.DOM.input.setAttribute("data-suggest", suggestionTrimmed);
                    this.state.inputSuggestion = data
                }
            },

            /**
             * sets the suggested text as the input's value & cleanup the suggestion autocomplete.
             * @param {String} s [text]
             */
            set( s ){
                var dataSuggest = this.DOM.input.getAttribute('data-suggest'),
                    suggestion = s || (dataSuggest ? this.state.inputText + dataSuggest : null);

                if( suggestion ){
                    if( this.settings.mode == 'mix' ){
                        this.replaceTextWithNode( document.createTextNode(this.state.tag.prefix + suggestion) )
                    }
                    else{
                        this.input.set.call(this, suggestion);
                        this.setRangeAtStartEnd(false, this.DOM.input)
                    }

                    this.input.autocomplete.suggest.call(this);
                    this.dropdown.hide();

                    return true;
                }

                return false;
            },

            /**
             * the suggestion Tab completed, only while the input still holds its text (#1512, #1579)
             * @param {String} text [the trimmed text of the input]
             */
            completed( text ){
                var data = this.state.autoCompleteData

                return text && data && this.trim(this.dropdown.getMappedValue(data) + '') == text ? data : undefined
            }
        }
    },

    /**
     * returns the index of the the tagData within the "this.value" array collection.
     * since values should be unique, it is suffice to only search by "value" property
     * @param {Object} tagData
     */
    getTagIdx( tagData ){
        return this.value.findIndex(item => item.__tagId == (tagData||{}).__tagId )
    },

    getNodeIndex( node ){
        var index = 0;

        if( node )
            while( (node = node.previousElementSibling) )
                index++;

        return index;
    },

    getTagElms( ...classess ){
        var classname = [this.settings.classNames.tagSelector, ...classess].join('.')
        return [].slice.call(this.DOM.scope.querySelectorAll(classname)) // convert nodeList to Array - https://stackoverflow.com/a/3199627/104380
    },

    /**
     * gets the last non-readonly, not-in-the-proccess-of-removal tag
     */
    getLastTag(){
        return this.getTagElms().filter(tagElm => !hasClasses(tagElm, this.settings.classNames.tagHide) && !tagElm.hasAttribute('readonly')).pop()
    },

    /**
     * Tag element immediately before {@link Tagify#DOM.input} in the scope (sibling order).
     * Used for Backspace and for ArrowLeft in {@link Tagify#repositionScopeInput} when the input may sit between tags.
     * @returns {HTMLElement|undefined}
     */
    getTagElmBeforeInput(){
        var prev = this.DOM.input && this.DOM.input.previousElementSibling;
        return isNodeTag.call(this, prev) ? prev : undefined;
    },

    /**
     * Searches if any tag with a certain value already exis
     * @param  {String/Object} value [text value / tag data object]
     * @param  {Boolean} caseSensitive
     * @return {Number}
     */
    isTagDuplicate( value, caseSensitive, tagId ){
        var dupsCount = 0;

        for( let item of this.value ) {
            let isSameStr = sameStr( this.trim(""+value), item.value, caseSensitive );
            if( isSameStr && tagId != item.__tagId )
                dupsCount++;
        }

        return dupsCount
    },

    getTagIndexByValue( value ){
        var indices = [],
            isCaseSensitive = this.settings.dropdown.caseSensitive;

        this.getTagElms().forEach((tagElm, i) => {
            if(  tagElm.__tagifyTagData && sameStr( this.trim(this.getSavedTagData(tagElm).value), value, isCaseSensitive )  )
                indices.push(i)
        })

        return indices;
    },

    getTagElmByValue( value ){
        var tagIdx = this.getTagIndexByValue(value)[0]
        return this.getTagElms()[tagIdx]
    },

    /**
     * Temporarily marks a tag element (by value or Node argument)
     * @param  {Object} tagElm [a specific "tag" element to compare to the other tag elements siblings]
     */
    flashTag( tagElm ){
        if( tagElm ){
            toggleClasses.call(this, tagElm, this.settings.classNames.tagFlash, true)
            setTimeout(() => { toggleClasses.call(this, tagElm, this.settings.classNames.tagFlash, false) }, 100)
        }
    },

    /**
     * checks if text is in the blacklist
     */
    isTagBlacklisted( v ){
        v = this.trim(v.toLowerCase());
        return this.settings.blacklist.filter(x => (""+x).toLowerCase() == v).length;
    },

    /**
     * checks if text is in the whitelist
     */
    isTagWhitelisted( v ){
        return !!this.getWhitelistItem(v)
        /*
        return this.settings.whitelist.some(item =>
            typeof v == 'string'
                ? sameStr(this.trim(v), (item.value || item))
                : sameStr(JSON.stringify(item), JSON.stringify(v))
        )
        */
    },

    /**
     * Returns the first whitelist item matched, by value (if match found)
     * @param {String} value [text to match by]
     */
    getWhitelistItem( value, prop, whitelist ){
        var result,
            prop = prop || 'value',
            _s = this.settings,
            whitelist = whitelist || _s.whitelist;

        whitelist.some(_wi => {
            // whitelist item value. Can be either a String, Number or an Object (with a `value` property)
            var _wiv = typeof _wi == 'object' ? (_wi[prop] || _wi.value) : _wi,
                isSameStr = sameStr(_wiv, value, _s.dropdown.caseSensitive, _s.trim)

            if( isSameStr ){
                result = typeof _wi == 'object' ? _wi : {value:_wi}
                return true
            }
        })

        // first iterate the whitelist, try find matches by "value" and if that fails
        // and a "tagTextProp" is set to be other than "value", try that also
        if( !result && prop == 'value' && _s.tagTextProp != 'value' ){
            // if found, adds the first which matches
            result = this.getWhitelistItem(value, _s.tagTextProp, whitelist)
        }

        return result
    },

    /**
     * validate a tag object BEFORE the actual tag will be created & appeneded
     * @param  {String} s
     * @param  {String} uid      [unique ID, to not inclue own tag when cheking for duplicates]
     * @param  {String} prop     [the property to check. "value" when there is one, else the text of the tag]
     * @return {Boolean/String}  ["true" if validation has passed, String for a fail]
     */
    validateTag( tagData, prop = "value" in tagData ? "value" : this.settings.tagTextProp ){
        var _s = this.settings,
            v = this.trim(tagData[prop] + "");

        // check for definitive empty value
        if( !(tagData[prop]+"").trim() )
            return this.ownReason(this.TEXTS.empty)

        // check if pattern should be used and if so, use it to test the value
        if( _s.mode != 'mix' && _s.pattern && _s.pattern instanceof RegExp && !(_s.pattern.test(v)) )
            return this.ownReason(this.TEXTS.pattern)

        // check for duplicates
        if( !_s.duplicates && this.isTagDuplicate(v, _s.dropdown.caseSensitive, tagData.__tagId) )
            return this.ownReason(this.TEXTS.duplicate)

        if( this.isTagBlacklisted(v) || (_s.enforceWhitelist && !this.isTagWhitelisted(v)) )
            return this.ownReason(this.TEXTS.notAllowed)

        if( _s.validate )
            return this.ownReason(_s.validate(tagData))

        return true
    },

    /**
     * notes a reason that Tagify's own checks gave: any other one is the app's (see "reCheckInvalidTags")
     */
    ownReason( reason ){
        this.state.ownReasons.add(reason)
        return reason
    },

    /**
     * validate a tag whose text was edited: with `tagTextProp` the text is not the `value`, and both are checked (#1624)
     */
    validateEditedTag( tagData ){
        var isValid = this.validateTag(tagData),
            { tagTextProp } = this.settings

        return isValid === true && tagTextProp != 'value' ? this.validateTag(tagData, tagTextProp) : isValid
    },

    getInvalidTagAttrs(tagData, validation){
        return {
            "aria-invalid" : true,
            "class": `${tagData.class || ''} ${this.settings.classNames.tagNotAllowed}`.trim(),
            "title": validation
        }
    },

    hasMaxTags(){
        return this.value.length >= this.settings.maxTags
            ? this.ownReason(this.TEXTS.exceed)
            : false
    },

    setReadonly( toggle, attrribute ){
        var _s = this.settings,
            wasLocked = _s.readonly || _s.disabled,
            focusedElm = this.DOM.scope.getRootNode().activeElement, // inside a shadow root, "document.activeElement" is its host
            isLocked;

        // exit possible edit-mode. Not when unlocking a field that is not locked: the user may be typing in it
        this.DOM.scope.contains(focusedElm) && (toggle || wasLocked) && focusedElm.blur()
        // read again: a listener of the "blur" event may have locked the field (#1661)
        wasLocked = _s.readonly || _s.disabled
        _s[attrribute || 'readonly'] = toggle
        this.DOM.scope[(toggle ? 'set' : 'remove') + 'Attribute'](attrribute || 'readonly', true)
        isLocked = _s.readonly || _s.disabled

        // the first lock keeps the settings it takes away, and lifting the last lock gives them back
        if( isLocked && !wasLocked ){
            this.unlockedSettings = { userInput: _s.userInput, dropdownEnabled: _s.dropdown.enabled }
            _s.userInput = false
            // the blur above does neither when a × had the focus (#1645)
            this.toggleFocusClass(this.state.hasFocus = false)
            this.dropdown.hide()
        }
        // nothing is kept when the app set `settings.readonly` or `settings.disabled` itself
        else if( !isLocked && wasLocked && this.unlockedSettings ){
            _s.userInput = this.unlockedSettings.userInput
            _s.dropdown.enabled = this.unlockedSettings.dropdownEnabled
            this.unlockedSettings = null
        }

        // a call that neither adds the first lock nor lifts the last one changes nothing
        if( isLocked != wasLocked )
            this.setContentEditable(!!_s.userInput, !isLocked)

        // when readonly is toggled to false, re-bind all events
        if( !toggle ) {
            // first unbind all events
            this.events.binding.call(this, true)
            // re-bind all events
            this.events.binding.call(this)
        }
    },

    setContentEditable(state, focusable = state){
        this.DOM.scope.querySelectorAll("[data-can-editable]").forEach(elm => {
            elm.contentEditable = state
            elm.tabIndex = focusable ? 0 : -1;
        })

        // the text of a select-mode value is editable as the input is, unless it is locked (templates.tag)
        if( this.settings.mode == 'select' )
            this.getTagElms().forEach(tagElm => {
                var textElm = this.getTagTextNode(tagElm),
                    isLockedValue = isTextLocked(getSetTagData(tagElm), this.settings)

                if( !textElm ) return

                textElm.setAttribute('contenteditable', state && !isLockedValue ? 'plaintext-only' : false)
                if( isLockedValue ) textElm.tabIndex = state ? 0 : -1
            })
    },

    setDisabled( isDisabled ){
        this.setReadonly(isDisabled, 'disabled')
    },

    /**
     * pre-proccess the tagsItems, which can be a complex tagsItems like an Array of Objects or a string comprised of multiple words
     * so each item should be iterated on and a tag created for.
     * @return {Array} [Array of Objects]
     */
    normalizeTags( tagsItems, delimiters = this.settings.delimiters ){
        // one tag given as an Object, not in an Array
        if( isObject(tagsItems) )
            tagsItems = [tagsItems]

        var {whitelist, mode, tagTextProp} = this.settings,
            whitelistMatches = [],
            whitelistWithProps = whitelist ? whitelist[0] instanceof Object : false,
            // checks if this is a "collection", meanning an Array of Objects
            isArray = Array.isArray(tagsItems),
            isCollection = isArray && tagsItems[0]?.value,
            mapStringToCollection = s => (s+"").split(delimiters || undefined).reduce((acc, v) => {
                const trimmed = this.trim(v)
                trimmed && acc.push({ [tagTextProp]:trimmed, value:trimmed })
                return acc
            }, [])

        if( typeof tagsItems == 'number' )
            tagsItems = tagsItems.toString()

        // if the argument is a "simple" String, ex: "aaa, bbb, ccc"
        if( typeof tagsItems == 'string' ){
            if( !tagsItems.trim() ) return [];

            // go over each tag and add it (if there were multiple ones)
            tagsItems = mapStringToCollection(tagsItems)
        }

        // if is an Array of Strings, convert to an Array of Objects
        else if( isArray ){
            // flatten the 2D array
            tagsItems = tagsItems.reduce((acc, item) => {
                if( isObject(item) ) {
                    var itemCopy = extend({}, item)

                    // if 'tagTextProp' property does not exist in the item, use `value` instead
                    if(!(tagTextProp in itemCopy))
                        tagTextProp = 'value'

                    itemCopy[tagTextProp] = this.trim(itemCopy[tagTextProp])

                    // discard empty tags but allow `0` as a valid value
                    if( itemCopy[tagTextProp] || itemCopy[tagTextProp] === 0 )
                        acc.push(itemCopy) // mapStringToCollection(item.value).map(newItem => ({...item,...newItem}))
                }

                else if(item != null && item !== '' && item !== undefined) {
                    acc.push( ...mapStringToCollection(item) )
                }

                return acc
            }, [])
        }

        // search if the tag exists in the whitelist as an Object (has props),
        // to be able to use its properties.
        // skip matching collections with whitelist items as they are considered "whole"
        if( whitelistWithProps && !isCollection ){
            tagsItems.forEach(item => {
                var whitelistMatchesValues = whitelistMatches.map(a=>a.value)

                // if suggestions are shown, they are already filtered, so it's easier to use them,
                // because the whitelist might also include items which have already been added
                var filteredList = this.dropdown.filterListItems.call(this, item[tagTextProp], { exact:true })

                if( !this.settings.duplicates )
                    // also filter out items which have already been matched in previous iterations
                    filteredList = filteredList.filter(filteredItem => !whitelistMatchesValues.includes(filteredItem.value))

                // get the best match out of list of possible matches.
                // if there was a single item in the filtered list, use that one
                var matchObj = filteredList.length > 1
                    ? this.getWhitelistItem(item[tagTextProp], tagTextProp, filteredList)
                    : filteredList[0]

                if( matchObj && matchObj instanceof Object ){
                    whitelistMatches.push( matchObj ) // set the Array (with the found Object) as the new value
                }
                else if( mode != 'mix' ){
                    if( item.value == undefined )
                        item.value = item[tagTextProp]
                    whitelistMatches.push(item)
                }
            })

            if( whitelistMatches.length )
                tagsItems = whitelistMatches
        }

        return tagsItems;
    },

    /**
     * Parse the initial value of a textarea (or input) element and generate mixed text w/ tags
     * https://stackoverflow.com/a/57598892/104380
     * @param {String} s
     */
    /**
     * Parses interpolated text (e.g., "text [[{"value":"tag"}]] more text") into tags
     * @param {String} s - Text with interpolated tags
     * @param {Object} [options] - Optional settings
     * @param {Boolean} [options.skipDOM=false] - If true, returns a DocumentFragment instead of updating DOM
     * @param {Map} [options.mentions] - With skipDOM, the mentions found by "convertPastedTextToMixTags"
     * @param {Array} [options.refused] - With skipDOM, gets the data of each pasted mention that "maxTags" refuses
     * @returns {String|DocumentFragment} - HTML string (default) or DocumentFragment (if skipDOM=true)
     */
    parseMixTags( s, options ){
        var {mixTagsInterpolator, duplicates, transformTag, enforceWhitelist, maxTags, tagTextProp, dropdown} = this.settings,
            skipDOM = options?.skipDOM,
            fragment = skipDOM ? document.createDocumentFragment() : null,
            // without the separators of "convertPastedTextToMixTags"
            addText = text => {
                text = text.replace(/\0/g, '')
                text && fragment.append(text)
            },
            tagsDataSet = [];

        // the text replaces the whole content: the tags from before are not duplicates of its tags
        if( !skipDOM )
            this.value = []

        s = splitMixText(s, mixTagsInterpolator).map((s2, i) => {
            var s1 = s2.join(mixTagsInterpolator[1]),
                preInterpolated = s2[0],
                textAfter = s2.slice(1).join(mixTagsInterpolator[1]),
                // a paste adds to the tags of the field
                maxTagsReached = skipDOM ? this.hasMaxTags() : tagsDataSet.length == maxTags,
                textProp,
                tagData,
                tagElm,
                mention = options?.mentions?.get(preInterpolated),
                isDuplicate;

            // the text before the first tag
            if( i == 0 ){
                if( !skipDOM )
                    return escapeHTML(s1)

                addText(s1)
                return ''
            }

            try{
                tagData = mention?.tagData || JSON.parse(preInterpolated)
                // other JSON, such as a number or "null", is the text of a tag, whole: go to the "catch" statement
                if( !isObject(tagData) )
                    throw Error
            } catch(err){
                tagData = this.normalizeTags(preInterpolated, null)[0] || {value:preInterpolated}
            }

            transformTag.call(this, tagData)
            isDuplicate = !duplicates && this.isTagDuplicate(tagData.value, dropdown.caseSensitive)

            if( !maxTagsReached   &&
                s2.length > 1   &&
                preInterpolated.trim()   && // an empty "[[]]" is text
                (!enforceWhitelist || this.isTagWhitelisted(tagData.value))   &&
                !isDuplicate ){

                // copied, since two tags of the same whitelist item ("[[a]] and [[a]]") would otherwise share its data, and so one `__tagId` (#1779)
                // Allowed, as `addTags()` says too: without it, the reason of a refused edit would stay on the tag (#1682)
                tagData = {...tagData, __isValid: true}

                // in case "tagTextProp" setting is set to other than "value" and this tag does not have this prop
                textProp = tagData[tagTextProp] ? tagTextProp : 'value'
                tagData[textProp] = this.trim(tagData[textProp])

                tagElm = this.createTagElem(tagData)
                tagsDataSet.push( tagData )
                this.value.push( tagData ) // the next tags are compared with it (#1629)
                toggleClasses.call(this, tagElm, this.settings.classNames.tagNoAnimation, true)

                if( skipDOM ){
                    fragment.appendChild(tagElm)
                    addText(textAfter)
                    return ''
                }
                else {
                    // the result is written as HTML (below), so everything which is not a tag is escaped: it is text, and must stay text
                    return tagElm.outerHTML + escapeHTML(textAfter) //+ "&#8288;"  // put a zero-space at the end so the caret won't jump back to the start (when the last input's child element is a tag)
                }
            }
            else {
                if( skipDOM ){
                    if( mention && maxTagsReached && !isDuplicate )
                        options.refused.push( tagData )

                    // Invalid tag - add it back as the text that was pasted
                    addText(mention ? mention.text + textAfter : mixTagsInterpolator[0] + s1)
                    return ''
                }
                return escapeHTML(mixTagsInterpolator[0] + s1)
            }
        }).join('')

        if( skipDOM )
            return fragment

        // DOM mode: update the input element
        this.DOM.input.innerHTML = s
        this.state.history.edited = null // undo stops here, also when the content is equal to what it was (see "onBeforeInput")
        this.DOM.input.appendChild(document.createTextNode(''))
        this.DOM.input.normalize()

        var tagNodes = this.getTagElms()

        tagNodes.forEach((elm, idx) => getSetTagData(elm,  tagsDataSet[idx]))
        this.update({withoutChangeEvent:true})

        fixCaretBetweenTags(tagNodes)
        return s
    },

    /**
     * in mix-mode, whether a tag may start after this character, or end before it
     * @param {String} char [empty at the start, at the end, and next to a tag]
     */
    isMixTagBoundary( char ){
        const { mixTagsAllowedAfter } = this.settings
        // "search" and not "test", which remembers where it stopped when the setting has the flag "g"
        return !char || char == ZERO_WIDTH_CHAR || !mixTagsAllowedAfter || char.search(mixTagsAllowedAfter) != -1
    },

    /**
     * in mix-mode, the matches of "pattern" in a text which may start a tag
     * @param {String} text
     * @param {String} charBefore [the character before the text]
     * @returns {Array} RegExp matches
     */
    getMixTagStarts( text, charBefore ){
        const { pattern } = this.settings,
            // a string is matched literally
            regex = new RegExp(pattern?.source || String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g' + (pattern?.flags || '').replace(/[gy]/g, ''))

        return [...text.matchAll(regex)].filter(({0: prefix, index}) => {
            // a pattern such as /(^|\s)@/ matches the space before the prefix too
            index += prefix.length - prefix.trimStart().length
            return prefix && this.isMixTagBoundary(index ? text[index - 1] : charBefore)
        })
    },

    /**
     * Converts pasted text in mix-mode into tags by detecting pattern-prefixed text
     * that matches items in the whitelist
     * @param {String} text - The pasted text to process
     * @param {String} charBefore - The character before the caret
     * @param {Map} mentions - Gets the data and the pasted text of each matched item, by its key
     * @returns {String} - Text with a key in the place of each matched item, wrapped in mixTagsInterpolator
     */
    convertPastedTextToMixTags( text, charBefore, mentions ){
        const { pattern, whitelist, mixTagsInterpolator, tagTextProp, dropdown } = this.settings

        if( !pattern || !whitelist?.length )
            return text

        // Extract all possible prefix patterns (e.g., [@, #] from /@|#/)
        const prefixPatterns = pattern.source ? pattern.source.split('|') : [pattern]

        const matchKey = value => dropdown.caseSensitive ? value : value.toLowerCase()

        // Build a mapping of prefix -> whitelist items
        const prefixWhitelistMap = {}

        prefixPatterns.forEach(prefix => {
            // Normalize prefix (remove escape chars if any)
            const normalizedPrefix = prefix.replace(/\\/g, '')
            prefixWhitelistMap[normalizedPrefix] = whitelist.map(item => {
                // Get the text to match against - use tagTextProp for objects, or the string itself
                let textValue
                if( typeof item === 'string' ) {
                    textValue = item
                } else {
                    // For objects, use tagTextProp (e.g., 'text' or 'value')
                    textValue = item[tagTextProp] || item.value
                }

                // Convert to string (in case value is a number or other type)
                textValue = String(textValue)

                return {
                    originalItem: item,
                    value: textValue,
                    searchValue: matchKey(textValue)
                }
            })
            // Sort by length (longest first) for greedy matching
            .sort((a, b) => b.value.length - a.value.length)
        })

        const replacements = [] // Store replacements to apply in reverse order

        for( const match of this.getMixTagStarts(text, charBefore) ){
            const prefix = match[0]
            const startIndex = match.index

            // inside the previous match
            if( startIndex < replacements.at(-1)?.end ) continue

            const afterPrefixIndex = startIndex + prefix.length

            // Get text after the prefix
            const textAfterPrefix = text.slice(afterPrefixIndex)

            // Try to match whitelist items (longest first)
            const whitelistItems = prefixWhitelistMap[prefix]
            if( !whitelistItems ) continue

            let matchedItem = null
            let matchedLength = 0

            // Try each whitelist item starting with longest
            for( const item of whitelistItems ){
                const itemValue = item.value
                const itemLength = itemValue.length

                // Extract the same length from text after prefix
                const textSegment = textAfterPrefix.slice(0, itemLength)

                if( matchKey(textSegment) === item.searchValue ){
                    // Check if this match ends at a valid boundary or end of text
                    const charAfterMatch = textAfterPrefix[itemLength]

                    if( this.isMixTagBoundary(charAfterMatch) ){
                        matchedItem = item
                        matchedLength = itemLength
                        break // Found longest match
                    }
                }
            }

            if( matchedItem ){
                // Build tag data: full whitelist object + prefix
                const tagData = typeof matchedItem.originalItem === 'string'
                    ? { value: matchedItem.value, prefix }
                    : { ...matchedItem.originalItem, prefix }

                // Validate the tag
                const isValid = this.validateTag(tagData)

                if( isValid === true ){
                    const end = afterPrefixIndex + matchedLength,
                        // not the data itself: "parseMixTags" finds the pasted text of a refused mention by it
                        key = `mention${mentions.size}\0`,
                        // a copy, so that "transformTag" cannot change the whitelist
                        data = JSON.parse(JSON.stringify(tagData))

                    mentions.set(key, { tagData: data, text: text.slice(startIndex, end) })
                    // "\0" separates it from a "[" or "]" next to it
                    replacements.push({ start: startIndex, end, replacement: `\0${mixTagsInterpolator.join(key)}\0` })
                }
            }
        }

        // Apply replacements in reverse order to maintain indices
        let result = text
        replacements.reverse().forEach(({ start, end, replacement }) => {
            result = result.slice(0, start) + replacement + result.slice(end)
        })

        return result
    },

    /**
     * For mixed-mode: replaces a text starting with a prefix with a wrapper element (tag or something)
     * First there *has* to be a "this.state.tag" which is a string that was just typed and is staring with a prefix
     */
    replaceTextWithNode( newWrapperNode, strToReplace ){
        if( !this.state.tag && !strToReplace ) return;

        strToReplace = strToReplace || this.state.tag.prefix + this.state.tag.value;
        var idx, nodeToReplace,
            selection = this.state.selection || this.setStateSelection(), // `hide()` clears the saved one
            nodeAtCaret = selection.anchorNode,
            firstSplitOffset = this.state.tag.delimiters ? this.state.tag.delimiters.length : 0;

        // STEP 1: ex. replace #ba with the tag "bart" where "|" is where the caret is:
        // CURRENT STATE: "foo #ba #ba| #ba"

        // split the text node at the index of the caret
        nodeAtCaret.splitText(selection.anchorOffset - firstSplitOffset)

        // node 0: "foo #ba #ba|"
        // node 1: " #ba"

        // get index of LAST occurence of "#ba"
        idx = nodeAtCaret.nodeValue.lastIndexOf(strToReplace)

        if( idx == -1 ) return true;

        nodeToReplace = nodeAtCaret.splitText(idx)

        // node 0: "foo #ba "
        // node 1: "#ba"    <- nodeToReplace

        newWrapperNode && nodeAtCaret.parentNode.replaceChild(newWrapperNode, nodeToReplace)

        // must NOT normalize contenteditable or it will cause unwanted issues:
        // https://monosnap.com/file/ZDVmRvq5upYkidiFedvrwzSswegWk7
        // nodeAtCaret.parentNode.normalize()

        return true;
    },

    /**
     * Validate a tag's data and create a new tag node
     * @param {*} tagData
     * @param {*} options
     * @returns Object
     */
    prepareNewTagNode(tagData, options) {
        options = options || {}

        var tagElm,
            _s = this.settings,
            aggregatedInvalidInput = [],
            tagElmParams = {},
            originalData = Object.assign({}, tagData, {value:tagData.value+""});

        // shallow-clone tagData so later modifications will not apply to the source
        tagData = Object.assign({}, originalData)
        _s.transformTag.call(this, tagData)

        // a value that takes the place of the selected one is validated as if none was selected
        const currentValue = this.value

        if( options.replacesValue )
            this.value = []

        try{
            tagData.__isValid = this.hasMaxTags() || this.validateTag(tagData)
        }
        finally{ // also when "validate" throws, or the field would submit nothing while it shows the value
            if( options.replacesValue )
                this.value = currentValue
        }

        if( tagData.__isValid !== true ){
            if( options.skipInvalid )
                return

            extend(tagElmParams, this.getInvalidTagAttrs(tagData, tagData.__isValid))

            if( tagData.__isValid == this.TEXTS.duplicate )
                // mark, for a brief moment, the tag (this this one) which THIS CURRENT tag is a duplcate of
                this.flashTag( this.getTagElmByValue(tagData.value) )

            if( !_s.createInvalidTags || options.keepSelected ){
                // no tag element, so no "tag" and no "index": the reason lets the app explain the refusal
                this.trigger('invalid', {data:tagData, message:tagData.__isValid})
                _s.mode == 'select' && this.toggleScopeValidation(tagData.__isValid) // pasted text was not checked before
                aggregatedInvalidInput.push(originalData[_s.tagTextProp] || originalData.value) // the text as it was typed
                return {aggregatedInvalidInput}
            }
        }

        if( 'readonly' in tagData ){
            if( tagData.readonly )
                tagElmParams["aria-readonly"] = true
            // `readonly: false` is the default: it is not saved with the added tag
            else
                delete tagData.readonly
        }

        // Create tag HTML element
        tagElm = this.createTagElem(tagData, tagElmParams)

        return {tagElm, tagData, aggregatedInvalidInput}
    },

    /**
     * Logic to happen once a tag has just been injected into the DOM
     * @param {Node} tagElm
     * @param {Object} tagData
     */
    postProcessNewTagNode(tagElm, tagData) {
        var _s = this.settings,
            isValid = tagData.__isValid;

        if( isValid && isValid === true ){
            // update state
            this.value.push(tagData)
        }
        else{
            this.trigger('invalid', {data:tagData, index:this.value.length, tag:tagElm, message:isValid})
            if( !_s.keepInvalidTags )
                // remove invalid tags (if "keepInvalidTags" is set to "false")
                setTimeout(() => this.removeTags(tagElm, true), 1000)
        }

        this.dropdown.position() // reposition the dropdown because the just-added tag might cause a new-line
    },

    /**
     * For selecting a single option (not used for multiple tags, but for "mode:select" only)
     * @param {Object} tagElm   Tag DOM node
     * @param {Object} tagData  Tag data
     */
    selectTag( tagElm, tagData ){
        var _s = this.settings

        if( _s.enforceWhitelist && !this.isTagWhitelisted(tagData.value) )
            return

        // this.input.set.call(this, tagData[_s.tagTextProp] || tagData.value, true)

        // place the caret at the end of the input, only if a dropdown option was selected (and not by manually typing another value and clicking "TAB")
        if( this.state.actions.selectOption )
            setTimeout(() => this.setRangeAtStartEnd(false, this.DOM.input))

        var lastTagElm = this.getLastTag()

        if( lastTagElm )
            this.replaceTag(lastTagElm, tagData)
        else
            this.appendTag(tagElm)

        // if( _s.enforceWhitelist )
        //     this.setContentEditable(false);

        this.value[0] = tagData
        this.update()
        this.trigger('add', { tag:tagElm, data:tagData })

        return [tagElm]
    },

    /**
     * add an empty "tag" element in an editable state
     */
    addEmptyTag( initialData ){
        var tagData = extend({ value:"" }, initialData || {}),
            tagElm = this.createTagElem(tagData)

        getSetTagData(tagElm, tagData)
        // nothing of it is saved until the user confirms its text, a given `value` included, and Escape removes it (#1742).
        // Not in its data, which is saved
        tagElm.isNewTag = true

        // add the tag to the component's DOM
        this.appendTag(tagElm)
        this.editTag(tagElm, {skipValidation:true})
        this.toggleFocusClass(true)
    },

    /**
     * add a "tag" element to the "tags" component
     * @param {String/Array} tagsItems   [A string (single or multiple values with a delimiter), or an Array of Objects or just Array of Strings]
     * @param {Boolean}      clearInput  [flag if the input's value should be cleared after adding tags]
     * @param {Boolean}      skipInvalid [do not add, mark & remove invalid tags]
     * @param {Boolean|'select'} keepInvalidInput [internal: the user gave the value. A refused one goes back to the input with "createInvalidTags: false", and leaves the selected value of select mode in place. 'select': the text that goes back is selected, if the input has the focus]
     * @return {Array} Array of DOM elements (tags)
     */
    addTags( tagsItems, clearInput, skipInvalid, keepInvalidInput ){
        var tagElems = [],
            _s = this.settings,
            aggregatedInvalidInput = [],
            frag = document.createDocumentFragment(),
            addedTags = [], // all tags, also invalid. this is used for firing the `add` event
            // the user's refused value makes no tag while an allowed one is selected, so that one stays (#1624)
            keepSelected = _s.mode == 'select' && keepInvalidInput && this.value.length && isAllowed(this.value[0]);

        if( !tagsItems || tagsItems.length == 0 ){
            return tagElems
        }

        // converts Array/String/Object to an Array of Objects
        tagsItems = this.normalizeTags(tagsItems)

        if( _s.mode == 'mix' )
            return this.addMixTags(tagsItems)

        // an empty option, such as "None", clears the field
        if( _s.mode == 'select' && !tagsItems.length )
            this.removeAllTags()

        this.DOM.input.removeAttribute('style')

        tagsItems.forEach(tagData => {
            const newTagNode = this.prepareNewTagNode(tagData, {
                skipInvalid: skipInvalid || _s.skipInvalid,
                keepSelected,
                replacesValue: _s.mode == 'select' && !tagElems.length
            });

            if( !newTagNode) return;

            // a refused value which is not created ("createInvalidTags: false") goes back to the input
            aggregatedInvalidInput.push(...newTagNode.aggregatedInvalidInput)

            if( !newTagNode.tagElm ) return;

            const tagElm = newTagNode.tagElm;

            tagData = newTagNode.tagData

            // only now, when there is a tag to show: a value refused without one leaves the selected value in place (#1589)
            if( _s.mode == 'select' && !tagElems.length ){
                clearInput = false // "removeAllTags" clears it
                this.removeAllTags()
            }

            tagElems.push(tagElm)

            // mode-select overrides
            if( _s.mode == 'select' ){
                return this.selectTag(tagElm, tagData)
            }

            // add the tag to the component's DOM
            // this.appendTag(tagElm)
            frag.appendChild(tagElm)
            this.postProcessNewTagNode(tagElm, tagData)
            addedTags.push({tagElm, tagData})
        })

        this.appendTag(frag)

        // the input can stand between two tags (`allowCaretBetweenTags`): the value follows the order of the tag elements
        if( addedTags.length && isNodeTag.call(this, this.DOM.input.nextElementSibling) )
            this.updateValueByDOMTags()

        addedTags.forEach(({tagElm, tagData}) =>
            this.trigger('add', {tag:tagElm, index:this.getTagIdx(tagData), data:tagData})
        )

        this.update()


        if( tagsItems.length && clearInput ){
            // several refused values are joined by one of the delimiters: the setting can be a pattern of them, such as ",| "
            let delimiter = typeof _s.delimiters == 'string'
                ? _s.delimiters // not a valid RegExp, so it is used as text
                : String(_s._delimiters).match(_s.delimiters)?.[0],
                // in select mode the input is hidden while a value is selected: no text goes back to it, nor the caret
                isInputHidden = keepSelected || (_s.mode == 'select' && this.value.length)

            this.input.set.call(this, keepInvalidInput && !isInputHidden ? aggregatedInvalidInput.join(delimiter) : '')

            // the caret stays in a tag that is being edited
            if( !isInputHidden && !this.state.editing ){
                // typing on replaces the refused text, or it would join the next value (#1562, #1843). Not when a listener moved the focus
                if( keepInvalidInput == 'select' && this.DOM.scope.getRootNode().activeElement == this.DOM.input )
                    window.getSelection().selectAllChildren(this.DOM.input)
                else
                    this.setRangeAtStartEnd(false, this.DOM.input)
            }
        }

        // the user's value was refused and the selected one stays: its text may have been typed over (#1589). It is shown
        // again also with `editTags.keepInvalid`: the field shows the value it holds
        if( _s.mode == 'select' && keepInvalidInput && !tagElems.length && this.value.length )
            this.replaceTag(this.getTagElms()[0], {...this.value[0]})

        // hydrate the suggestions list
        this.dropdown.refilter()
        return tagElems
    },

    /**
     * Adds a mix-content tag
     * @param {String/Array} tagData    A string (single or multiple values with a delimiter), or an Array of Objects or just Array of Strings
     */
    addMixTags( tagsData ){
        tagsData = this.normalizeTags(tagsData);

        if( !tagsData.length ) return []

        // flow for creating custom tags which aren't a part of the whitelist
        if( tagsData[0].prefix || this.state.tag ){
            return this.prefixedTextToTag(tagsData[0])
        }

        var frag = document.createDocumentFragment();
        var addedTags = [];

        tagsData.forEach(tagData => {
            const newTagNode = this.prepareNewTagNode(tagData)
            frag.appendChild(newTagNode.tagElm)
            this.insertAfterTag(newTagNode.tagElm)
            this.postProcessNewTagNode(newTagNode.tagElm, newTagNode.tagData)
            addedTags.push({tagElm: newTagNode.tagElm, tagData: newTagNode.tagData})
        })

        this.appendMixTags(frag, addedTags)

        return frag.children
    },

    appendMixTags( node, addedTags ) {
        const DOCUMENT_FRAGMENT_NODE = 11
        const insertedNodes = node
            ? (node.nodeType === DOCUMENT_FRAGMENT_NODE ? Array.prototype.slice.call(node.childNodes) : [node])
            : []

        if( this.getMixInsertRange() ){
            this.injectAtCaret(node)
        }
        else{
            const lastChild = this.DOM.input.lastChild

            this.DOM.input.focus()
            // the content ends with a <br> (MIX-MODE.md): the end of the text is before it
            this.DOM.input.insertBefore(node, lastChild?.nodeName == 'BR' ? lastChild : null)

            this.updateValueByDOMTags() // updates internal "this.value"
            this.update() // updates original input/textarea

            this.placeCaretAfterInsert(insertedNodes)
        }

        addedTags?.forEach(({tagElm, tagData}) =>
            this.trigger('add', {tag:tagElm, index:this.getTagIdx(tagData), data:tagData})
        )
    },

    /**
     * Adds a tag which was activly typed by the user
     * @param {String/Array} tagData   [A string (single or multiple values with a delimiter), or an Array of Objects or just Array of Strings]
     */
    prefixedTextToTag( tagData ){
        var _s = this.settings,
            tagElm,
            newTag,
            // the last two: the user went on before a slow "suggestionClick" hook answered (#1787)
            {delimiters: createdFromDelimiters, isSpaceTyped, keepsCaret} = this.state.tag || {};

        // while a tag is being typed its prefix is the typed one. Otherwise ("addTags" called from outside) it is the given
        // one, or the first pattern character when none was given
        tagData.prefix = this.state.tag ? this.state.tag.prefix : (tagData.prefix || (_s.pattern.source||_s.pattern)[0]);

        newTag = this.prepareNewTagNode(tagData)
        tagElm = newTag.tagElm

        // tries to replace a taged textNode with a tagElm, and if not able,
        // insert the new tag to the END if "addTags" was called from outside
        if( !this.replaceTextWithNode(tagElm) ){
            const lastChild = this.DOM.input.lastChild

            // the content ends with a <br> (MIX-MODE.md): the end of the text is before it
            this.DOM.input.insertBefore(tagElm, lastChild?.nodeName == 'BR' ? lastChild : null)
        }

        setTimeout(()=> toggleClasses.call(this, tagElm, this.settings.classNames.tagNoAnimation, true), 300)

        if( !createdFromDelimiters ) {
            // not a second space. Anything else that the app chose is added
            var elm = !(isSpaceTyped && !String(_s.mixMode.insertAfterTag).trim()) && this.insertAfterTag(tagElm) || tagElm;
            // a timeout is needed when selecting a tag from the suggestions via mouse.
            // Without it, it seems the caret is placed right after the tag and not after the
            // node which was inserted after the tag (whitespace by default)
            // The caret stays in a tag that is being edited (#1762), and in another field (#1784)
            this.state.editing || keepsCaret || setTimeout(() => isInFieldElsewhere.call(this) || placeCaretAfterNode(elm));
        }
        // WebKit leaves the caret before the tag
        else if( tagElm.nextSibling )
            window.getSelection().collapse(tagElm.nextSibling, createdFromDelimiters.length)

        this.update()

        this.state.tag = null

        this.postProcessNewTagNode(tagElm, newTag.tagData)

        this.trigger('add', {tag:tagElm, index:this.getTagIdx(newTag.tagData), data:newTag.tagData})

        return tagElm
    },

    /**
     * appened (validated) tag to the component's DOM scope
     */
    appendTag(tagElm){
        var DOM = this.DOM,
            insertBeforeNode = DOM.input;

        //if( insertBeforeNode === DOM.input )
            DOM.scope.insertBefore(tagElm, insertBeforeNode)
        //else
        //    DOM.scope.appendChild(tagElm)
    },

    /**
     * Moves the contenteditable input among tag siblings (when `allowCaretBetweenTags`), or places it immediately
     * after the last tag (`reset`). No-op in `mix` mode, wrong parent, `reset` with no tags or input already after
     * last tag, or when `left`/`right` but `allowCaretBetweenTags` is off.
     * @param {'left'|'right'|'ArrowLeft'|'ArrowRight'|'reset'} direction
     * @param {{focus?: boolean}} [options] - Whether to call `focus()` on the input after a successful move. Defaults to `true` for `left`/`right`, `false` for `reset` (e.g. blur should not steal focus back).
     * @returns {boolean} `true` if the input’s position in the DOM changed
     */
    repositionScopeInput(direction, options = {}){
        var input = this.DOM.input,
            scope = this.DOM.scope,
            _s = this.settings,
            parent = input && input.parentNode,
            isReset = direction === 'reset',
            focus = options.focus !== undefined ? options.focus : !isReset;

        // mix-mode layout is not “tags + input siblings”; moving the input would corrupt the DOM
        if( _s.mode == 'mix' || this.state.dropdown.visible )
            return false;

        if( !input || !scope || parent != scope )
            return false;

        if( isReset ){
            var tagElms = this.getTagElms(),
                lastTag = tagElms[tagElms.length - 1];

            if( !lastTag )
                return false;

            if( lastTag.nextElementSibling === input )
                return false;

            lastTag.after(input);
            focus && input.focus();
            return true;
        }

        if( !_s.allowCaretBetweenTags )
            return false;

        if( direction === 'left' || direction === 'ArrowLeft' ){
            var tagBefore = this.getTagElmBeforeInput();
            if( !tagBefore )
                return false;
            scope.insertBefore(input, tagBefore);
            focus && input.focus();
            return true;
        }

        if( direction === 'right' || direction === 'ArrowRight' ){
            var nextSibling = input.nextElementSibling;
            if( !isNodeTag.call(this, nextSibling) )
                return false;
            nextSibling.after(input);
            focus && input.focus();
            return true;
        }

        return false;
    },

    /**
     * creates a DOM tag element and injects it into the component (this.DOM.scope)
     * @param  {Object}  tagData [text value & properties for the created tag]
     * @param  {Object}  extraData [properties which are for the HTML template only]
     * @return {Object} [DOM element]
     */
    createTagElem( tagData, extraData ){
        tagData.__tagId = getUID()

        var tagElm,
            data = {...tagData, ...extraData},
            escaped = {
                [this.settings.tagTextProp]: escapeHTML((data[this.settings.tagTextProp] || data.value) + ""),
                title: escapeHTML((data.title || data.value) + ""),
                value: escapeHTML(data.value + ""),
                class: data.class && escapeHTML(data.class + "")
            },
            templateData = extend({}, data, escaped);

        templateData[ESCAPED] = escaped

        // any `readonly` attribute makes the tag read-only for the styles and the handlers, even `readonly="false"` (#1735)
        if( !templateData.readonly )
            delete templateData.readonly

        // if( this.settings.readonly )
        //     tagData.readonly = true

        tagElm = this.parseTemplate('tag', [templateData, this])

        // crucial for proper caret placement when deleting content. if textNodes are allowed as children of a tag element,
        // a browser bug casues the caret to be misplaced inside the tag element (especially affects "readonly" tags)
        removeTextChildNodes(tagElm)
        // while( tagElm.lastChild.nodeType == 3 )
        //     tagElm.lastChild.parentNode.removeChild(tagElm.lastChild)

        getSetTagData(tagElm, tagData)
        return tagElm
    },

    /**
     * Creates the element of a tag, marked when the tag is refused. Not its data, where the marks would stay once the tag is valid
     * @param {Object} tagData
     * @returns {HTMLElement}
     */
    renderTag(tagData){
        return this.createTagElem(tagData, !isAllowed(tagData) && this.getInvalidTagAttrs(tagData, tagData.__isValid))
    },

    /**
     * re-check all invalid tags.
     * called after a tag was edited or removed
     */
    reCheckInvalidTags(){
        var _s = this.settings

        this.getTagElms().filter(tagElm => hasClasses(tagElm, _s.classNames.tagNotAllowed)).forEach(tagElm => {
            // on its way out: replaced by a valid tag, it would come back (#1681). Not by `__removed`, which a tag that the hook kept can hold
            if( hasClasses(tagElm, _s.classNames.tagHide) ) return

            var tagData = getSetTagData(tagElm),
                isEdited = hasClasses(tagElm, _s.classNames.tagEditing),
                hasMaxTags = this.hasMaxTags(),
                tagValidation, isValid;

            // the text of an open edit is unchecked
            if( isEdited )
                tagData = this.getDataWithoutEdit(tagElm)

            // only the text typed so far is refused, and `tagInvalid` has the same classes: the user may still correct it (#1842)
            if( isEdited && _s.mode == 'mix' && isAllowed(tagData) ) return

            // refused by the app (see "replaceTag" in the README), for a reason these checks do not know (#1683)
            if( typeof tagData.__isValid == 'string' && !this.state.ownReasons.has(tagData.__isValid) ) return

            // the text is checked too once an edit was refused
            tagValidation = tagData.__preInvalidData ? this.validateEditedTag(tagData) : this.validateTag(tagData)
            isValid = tagValidation === true && !hasMaxTags

            if( _s.mode == 'select' )
                this.toggleScopeValidation(tagValidation)

            // if the tag has become valid
            if( isValid ){
                const refusedData = tagData

                tagData = {...omit(tagData, this.dataProps), __isValid: true}

                const validTagElm = !isEdited && this.createTagElem(tagData)

                // an open edit ends with its element, and a template may give a valid tag another kind of element
                if( isEdited || validTagElm.nodeName != tagElm.nodeName )
                    return this.replaceTag(tagElm, tagData)

                // the same element stays, or it would lose the focus (#1715), and a click on its × that has just begun (#1716)
                if( isWebComponent(tagElm) ){
                    // what it changed on its own tag stays, see "swapTagElm": only the marks of the refusal go, which the template may leave out
                    const refusedTagElm = this.renderTag({...refusedData})

                    toggleClasses.call(this, refusedTagElm, _s.classNames.tagNotAllowed, true)
                    refusedTagElm.title = tagElm.title
                    applyDifference(tagElm, refusedTagElm, validTagElm)
                }
                else
                    updateElement(tagElm, validTagElm)

                getSetTagData(tagElm, tagData, true)
                return this.updateValueByDOMTags()
            }

            // if the tag is still invaild, set its title as such (reson of invalid might have changed)
            tagElm.title = hasMaxTags || tagValidation
        })
    },

    /**
     * Removes a tag
     * @param  {Array|Node|String}  tagElms         [DOM element(s) or a String value. if undefined or null, remove last added tag]
     * @param  {Boolean}            silent          [A flag, which when turned on, does not remove any value and does not update the original input value but simply removes the tag from tagify]
     * @param  {Number}             tranDuration    [Transition duration in MS]
     * @param  {Boolean}            isAgreed        [internal: the `beforeRemoveTag` hook has agreed already, see `askBeforeDeletingTags()`]
     * TODO: Allow multiple tags to be removed at-once
     */
    removeTags( tagElms, silent, tranDuration, isAgreed ){
        var tagsToRemove,
            _s = this.settings;

        tagElms = tagElms && tagElms instanceof HTMLElement
            ? [tagElms]
            : tagElms instanceof Array
                ? tagElms
                : tagElms
                    ? [tagElms]
                    : [this.getLastTag()].filter(n => n)   // must filter because "this.getLastTag()" might be `undefined` if there are not tags

        // normalize tagElms array values:
        // 1. removing invalid items
        // 2, if an item is String try to get the matching Tag HTML node
        // 3. get the tag data
        // 4. return a collection of Objects
        tagsToRemove = tagElms.reduce((elms, tagElm) => {
            if( tagElm && typeof tagElm == 'string')
                tagElm = this.getTagElmByValue(tagElm)

            var tagData = getSetTagData(tagElm);

            if( tagElm && tagData && !tagData.readonly ){ // make sure it's a tag and not some other node
                const idx = this.getTagIdx(tagData), // this.getNodeIndex(tagElm); // this.getTagIndexByValue(tagElm.textContent)
                    // a refused tag, and one without a value, are left out of the field of mix mode whatever the hook answers
                    isLeftOut = (idx < 0 && !_s.keepInvalidTags) || !String(tagData.value).trim()

                elms.push({
                    node: tagElm,
                    idx,
                    data: getSetTagData(tagElm, isLeftOut && {'__removed':true})
                })
            }

            return elms
        }, [])

        tranDuration = typeof tranDuration == "number" ? tranDuration : this.CSSVars.tagHideTransition

        if( _s.mode == 'select' ){
            tranDuration = 0;
            this.input.set.call(this)
        }

        const isSilentCall = silent,
              // tags that stay once an edit made them valid: a refused one that Tagify takes back by itself, and one
              // whose edit ended before this call, which got its old element (an unchanged tag is still in "value")
              staysIfValid = tagsToRemove.filter(({node, idx}) =>
                  (silent && hasClasses(node, _s.classNames.tagNotAllowed)) || (idx < 0 && !this.DOM.scope.contains(node)))

        // if only a single tag is to be removed.
        // skip "select" mode because invalid tags are actually set to `this.value`
        if( tagsToRemove.length == 1 && _s.mode != 'select' ){
            if( hasClasses(tagsToRemove[0].node, _s.classNames.tagNotAllowed) )
                silent = true
        }

        if( !tagsToRemove.length )
            return;

        const removing = (isAgreed ? Promise.resolve() : _s.hooks.beforeRemoveTag(tagsToRemove, {tagify:this}))
            .then(() => {
                // an error in one step does not stop the next ones, so that the value and the tags on screen still agree (#1563)
                const errors = [],
                      attempt = step => { try { step() } catch(err){ errors.push(err) } }

                tagsToRemove = tagsToRemove.filter(tag => {
                    // an edit that ended meanwhile put another element in the place of the tag (#1627)
                    while( tag.node.__tagifyReplacedBy ){
                        tag.node = tag.node.__tagifyReplacedBy
                        tag.data = getSetTagData(tag.node)
                    }

                    // valid by now, after an edit or because the tag it duplicated is gone
                    if( !hasClasses(tag.node, _s.classNames.tagNotAllowed) ){
                        if( staysIfValid.includes(tag) ) return false
                        silent = isSilentCall

                        // it became valid in its own element, with new data: the "remove" event should not tell that it is refused
                        if( tag.data.__tagId != getSetTagData(tag.node).__tagId )
                            tag.data = this.getSavedTagData(tag.node)
                    }

                    return true
                })

                // because the DOM node might be removed by async animation, the state will be updated while
                // the node might still be in the DOM, so the "update" method should know which nodes to ignore.
                // Not before the hook answers: a tag it keeps stays in the field
                tagsToRemove.forEach(tag => getSetTagData(tag.node, {'__removed':true}))

                function removeNode( tag ){
                    if( !tag.node.parentNode ) return

                    // Chromium fires "blur" inside `removeChild`, and its handler would replace the edited tag (see "replaceTag")
                    if( this.state.editing && this.state.editing.scope == tag.node )
                        this.state.editing = false

                    tag.node.parentNode.removeChild(tag.node)

                    try {
                        // in mix mode the field is written from the DOM, which held the refused tag until now
                        if( silent && _s.mode == 'mix' )
                            this.update()

                        if( !silent ){
                            // this.removeValueById(tagData.__uid)

                            // while a tag is typed in mix mode, such as "@ke", its open list stays as it is until the next letter: `refilter()`
                            // would take the typed "ke" out of it, and Enter would make no tag (#1800)
                            if( !this.state.tag || this.state.dropdown.query == null )
                                this.dropdown.refilter()

                            this.dropdown.position()

                            // check if any of the current tags which might have been marked as "duplicate" should be un-marked
                            if( _s.keepInvalidTags )
                                this.reCheckInvalidTags()

                            // below code is unfinished. it should iterate all currently invalid edited tags, which their edits have not
                            // changed the value yet, and should re-trigger the check, but since nothing has changed, it does not work...
                            // this.getTagElms(_s.classNames.tagEditing).forEach( this.events.callbacks.onEditTagBlur.bind )
                        }
                    }
                    finally { // the tag is gone, so its event fires also after an error (#1563)
                        noteContent.call(this)

                        if( !silent )
                            this.trigger('remove', { tag:tag.node, index:tag.idx, data:tag.data })
                        else if( _s.keepInvalidTags )
                            this.trigger('remove', { tag:tag.node, index:tag.idx })
                    }
                }

                function animation( tag ){
                    tag.node.style.width = parseFloat(window.getComputedStyle(tag.node).width) + 'px'
                    document.body.clientTop // force repaint for the width to take affect before the "hide" class below
                    toggleClasses.call(this, tag.node, _s.classNames.tagHide, true)

                    // manual timeout (hack, since transitionend cannot be used because of hover)
                    setTimeout(removeNode.bind(this), tranDuration, tag)
                }

                // update state regardless of animation
                if( !silent ){
                    this.removeTagsFromValue(tagsToRemove.map(tag => tag.node))
                    attempt(() => this.update()) // update the original input with the current value

                    if( _s.mode == 'select' && _s.userInput )
                        this.setContentEditable(true);
                }

                // "removeNode" should be called AFTER "removeTagsFromValue" has been called,
                // so the "remove" event is triggered after the tag is removed from the DOM.
                // A tag that is being edited goes at once: an edit that ends during the transition would bring it back (#1627).
                // Not a refused tag that is taken back: there the end of the edit saves the correction
                if( tranDuration && tranDuration > 10 && tagsToRemove.length == 1 && (staysIfValid.includes(tagsToRemove[0]) || this.state.editing?.scope != tagsToRemove[0].node) )
                    animation.call(this, tagsToRemove[0])
                else {
                    // all before the first goes: what its removal sets off reads the tags on screen (#1681).
                    // Not with `classList`, which throws on a custom name with a space, and no tag would go
                    tagsToRemove.forEach(tag => tag.node.className += ' ' + _s.classNames.tagHide)
                    tagsToRemove.forEach(tag => attempt(() => removeNode.call(this, tag)))
                }

                // the first error rejects the promise, and the others are not lost
                errors.slice(1).forEach(err => logger.warn(err))
                if( errors.length ) throw errors[0]
            }, warnOfHookError)

        // the hook may return a promise of a library, which can lack `finally()`
        return Promise.resolve(removing)
    },

    removeTagsFromDOM(){
        this.getTagElms().forEach(node => node.remove())
    },

    /**
     * @param {Array/Node} tags to be removed from the this.value array
     */
    removeTagsFromValue( tags ){
        tags = Array.isArray(tags) ? tags : [tags];

        tags.forEach(tag => {
            var tagData = getSetTagData(tag),
                tagIdx = this.getTagIdx(tagData)

            //  delete tagData.__removed

            if( tagIdx > -1 )
                this.value.splice(tagIdx, 1)
        })
    },

    removeAllTags( opts ){
        opts = opts || {}
        this.value = []

        // an edit in progress goes with its tag, and the text typed in it is dropped. Otherwise Chromium's "blur" on the removal
        // would save the edit in the middle of it (see "replaceTag"), and in the other browsers the edit would never end (#1626)
        this.state.editing = false

        // for the "focusout" that Chromium fires with that "blur"
        this.state.isRemovingAll = true

        if( this.settings.mode == 'mix' )
            this.DOM.input.innerHTML = ''
        else
            this.removeTagsFromDOM()

        this.state.isRemovingAll = false

        this.dropdown.refilter()
        this.dropdown.position()

        // in select mode only while the list is shown: "state.dropdown.visible" stays set for a moment after it closed, and
        // select mode calls this method on every selection, also from the blur of the field (#903)
        if( this.state.dropdown.visible && (this.settings.mode != 'select' || this.DOM.dropdown.isConnected) )
            setTimeout(() => {
                this.DOM.input.focus()
            })

        if( this.settings.mode == 'select' ){
            this.input.set.call(this)
            this.settings.userInput && this.setContentEditable(true)
        }

        const updateCallback = this.state.blockChangeEvent ? undefined : () => {
            !this.state.blockChangeEvent && this.trigger('remove', {})
        }

        // technically for now only "withoutChangeEvent" exists in the opts.
        // if more properties will be added later, only pass what's needed to "update"
        this.update(opts, updateCallback)

    },

    postUpdate(){
        this.state.blockChangeEvent = false

        var _s = this.settings,
            classNames = _s.classNames,
            hasValue = _s.mode == 'mix'
                ? _s.mixMode.integrated
                    ? this.DOM.input.textContent.replaceAll(ZERO_WIDTH_CHAR, '') // one stays when a first tag is deleted (#1767)
                    : this.DOM.originalInput.value.replaceAll(ZERO_WIDTH_CHAR, '').trim()
                : this.value.length + this.input.raw.call(this).length;

        this.toggleClass(classNames.hasMaxTags, this.value.length >= _s.maxTags)
        this.toggleClass(classNames.hasNoTags, !this.value.length)
        this.toggleClass(classNames.empty, !hasValue)

        // specifically the "select mode" might have the "invalid" classname set when the field is changed, so it must be toggled on add/remove/edit
        // but not while a refused text waits in the input to be corrected
        if( _s.mode == 'select' && (_s.createInvalidTags || !this.input.raw.call(this)) ){
            this.toggleScopeValidation(this.value?.[0]?.__isValid)
        }
    },

    setOriginalInputValue( v ){
        var inputElm = this.DOM.originalInput;

        if( !this.settings.mixMode.integrated ){
            inputElm.value = v
            inputElm.tagifyValue = inputElm.value // must set to "inputElm.value" and not again to "inputValue" because for some reason the browser changes the string afterwards a bit.
        }
    },

    /**
     * update the origianl (hidden) input field's value.
     * uses a debounced timeout to prevent multiple rapid updates
     * see - https://stackoverflow.com/q/50957841/104380
     */
    update( args, cb ){
        this.pendingUpdate = [args, cb] // until its timer runs. See `saveMixKey`
        clearTimeout(this.debouncedUpdateTimeout)
        this.debouncedUpdateTimeout = setTimeout(reallyUpdate.bind(this), UPDATE_DELAY)
        this.events.bindOriginaInputListener.call(this, UPDATE_DELAY)

        var inputValue = this.getInputValue();
        this.setOriginalInputValue(inputValue)

        noteContent.call(this)

        function reallyUpdate() {
            this.pendingUpdate = null
            this.setPersistedData(inputValue, 'value')

            if( (!this.settings.onChangeAfterBlur || !(args||{}).withoutChangeEvent) && !this.state.blockChangeEvent )
                this.triggerChangeEvent()

            this.postUpdate()

            cb?.()
        }
    },

    getInputValue(){
        var value = this.getCleanValue();

        return this.settings.mode == 'mix'
            ? this.getMixedTagsAsString(value)
            : value.length
                ? this.settings.originalInputValueFormat
                    ? this.settings.originalInputValueFormat(value)
                    : JSON.stringify(value)
                : ""
    },

    /**
     * removes properties from `this.value` which are only used internally
     */
    getCleanValue(v){
        return removeCollectionProp(v || this.value, this.dataProps);
    },

    getMixedTagsAsString(){
        var result = "",
            that = this,
            _s = this.settings,
            originalInputValueFormat = _s.originalInputValueFormat || JSON.stringify,
            _interpolator = _s.mixTagsInterpolator;

        function iterateChildren(rootNode){
            rootNode.childNodes.forEach((node) => {
                if( node.nodeType == 1 ){
                    const tagData = that.getSavedTagData(node);

                    if( node.tagName == 'BR'  ){
                        result += "\r\n";
                    }

                    if( tagData && isNodeTag.call(that, node) ){
                        if( tagData.__removed )
                            return;
                        // a refused "@bad" is saved as that text: saved as a tag, it would be an allowed one after a reload (#1682).
                        // By its class and its data: an allowed tag may have that class too, and typing in it writes the validity of the typed text
                        // into its data, so while it is edited the data from before the edit counts
                        else if( hasClasses(node, _s.classNames.tagNotAllowed) && !isAllowed(hasClasses(node, _s.classNames.tagEditing) && tagData.__originalData || tagData) )
                            result += (tagData.prefix || '') + (tagData[_s.tagTextProp] || tagData.value)
                        else
                            result += _interpolator[0] + originalInputValueFormat( omit(tagData, that.dataProps) ) + _interpolator[1]
                    }
                    else if( node.getAttribute('style') || ['B', 'I', 'U'].includes(node.tagName)  )
                        result += node.textContent;

                    else if( node.tagName == 'DIV' || node.tagName == 'P' ){
                        result += "\r\n";
                        //  if( !node.children.length && node.textContent )
                        //  result += node.textContent;
                        iterateChildren(node)
                    }
                }
                else
                    result += node.textContent;
            })
        }

        iterateChildren(this.DOM.input)

        // nothing but what Tagify itself keeps there: the zero-width space before a first tag that is gone, and the last <br> (#1767)
        return result.replaceAll(ZERO_WIDTH_CHAR, '').replace(/\r\n$/, '') && result
    }
}

// legacy support for changed methods names
Tagify.prototype.removeTag = Tagify.prototype.removeTags

export default Tagify
