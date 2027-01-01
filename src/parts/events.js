import { decode, extend, getfirstTextNode, isChromeAndroidBrowser, isNodeTag, isWithinNodeTag, isFieldInTag, getFocusedInside, getFocusedField, isInFieldElsewhere, isAround, usesArrowKeys, injectAtCaret, getSetTagData, fixCaretBetweenTags, getCharBefore, getNodeBeforeCaret, getNodeAfter, getNodeAfterCaret, placeCaretAfterNode, mergeTextNode, getCaretRange, isSameRange, isAllowed, hasClasses, toggleClasses, warnOfHookError, keepPlaceBeforeTag, deleteTextInRange, getRangeBetweenTags, omit } from './helpers'
import {ZERO_WIDTH_CHAR} from './constants'
import DEFAULTS from './defaults'

// what the browser's undo history depends on: the text, the tags and the line breaks of the input. Not the attributes,
// which Tagify changes from timers without editing anything (`tagNoAnimation`, `flashTag`), nor the zero-width spaces it
// puts before tags in text nodes of their own: undo works on beside them (#1751)
function historyContent(input){
    return [...input.childNodes]
        .map(node => node.nodeType == 3 ? node.data.replaceAll(ZERO_WIDTH_CHAR, '') : node.nodeName + ':' + node.textContent)
        .filter(Boolean).map(line => '\n' + line).join('') // also before the first, see the end of `onInputDOMChange`
}

// notes how Tagify left the input. In mix mode the observer ("onInputDOMChange") does it after every change, but only later: call
// this too where a program may insert text at once, as in a listener of "add" or "remove". See "onInput"
export function noteContent(){
    this.state.history.seen = historyContent(this.DOM.input)
}

// when the input differs from what the browser's last edit left, Tagify changed it since: undo and redo stop here (see "onBeforeInput")
function noteOwnChange(content){
    const history = this.state.history

    if( content != history.edited ){
        history.base = content
        history.redos = 0
        history.typed = false
    }
}

// is the event for a form field inside a tag (a custom template)? In mix mode the input gets its events too, but the browser must
// handle its paste and undo (#1672). For a field in a web component "e.target" is the component, and the path starts with the
// field (#1679). A `contenteditable` counts only in a web component: elsewhere its text is part of the input's.
// shortcut: a field in a closed shadow root can't be seen, so a paste in it still lands outside that field
function isForFieldInTag(e){
    const field = e.composedPath()[0]
    return (field.matches('input, textarea, select') || field != e.target && field.isContentEditable) && isFieldInTag.call(this, e.target, field)
}

// saves what a key changed in the mix-mode input, once `onInputDOMChange` has tidied the line breaks. Not from a microtask, nor
// from a timer without a delay: a program's own "input" listener may change the text after either (an emoji for ":)")
function saveMixKey(target){
    // the text of a tag being edited is saved when the edit is confirmed: Escape may still drop it
    if( this.state.editing?.input?.contains(target) ) return

    const lastUpdate = this.debouncedUpdateTimeout

    setTimeout(() => {
        // a later update has saved this key already, and this one would write the field again (#1644).
        // This one replaces an update from just before the key, and takes over its "change" and "remove" (#1665)
        if( this.debouncedUpdateTimeout == lastUpdate )
            this.update(...(this.pendingUpdate || [{ withoutChangeEvent:true }]))
    }, 10)
}

// in select mode the input is hidden until the value is removed (#1322), so it gets the focus once the "beforeRemoveTag" hook has
// answered. Not when the user is by then in another field (#1763)
export function focusInputOnceRemoved(removing){
    removing?.finally(() => getFocusedField.call(this) || focusAfterRemoval.call(this))
}

// focuses the input (or the next tag) after the user removed a tag. With `dropdown.enabled: 0` the focus alone opens the
// suggestions list, but whoever clicks a × did not ask for it (#1833). A list that is open already stays open
function focusAfterRemoval(elm = this.DOM.input){
    this.state.isListKeptClosed = true
    elm.focus()
    this.state.isListKeptClosed = false
}

// notes the tags kept by `keepInvalidTags` before the browser edits the input: they are not in the value, so
// onMixTagsInput can tell which of them the edit removed only from this list
function noteTags(){
    this.state.mixTags = this.getTagElms() // for the readonly ones that the edit removes
    this.state.mixInvalidTags = this.settings.keepInvalidTags ? this.state.mixTags.filter(node => hasClasses(node, this.settings.classNames.tagNotAllowed)) : []
}

// lets the browser delete a part of the mix-mode input, or put a line break in its place, so that its undo brings it back
// @param {String} command [`forwardDelete` or `insertLineBreak`]
function deleteMixRange(range, command = 'forwardDelete'){
    noteTags.call(this)
    keepPlaceBeforeTag.call(this, range, command == 'insertLineBreak')
    window.getSelection().setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset)
    this.state.mixMode.isDeleting = true // WebKit fires "beforeinput" for this too, and the hook would be asked again
    document.execCommand(command)
    this.state.mixMode.isDeleting = false
}

// asks the `beforeRemoveTag` hook before the browser deletes tags of the mix-mode input: "x [[a]]" and Delete before "a", or
// a selection that is deleted, cut (#1766) or replaced by a line break (#1805). Without a hook of the program there is nothing
// to ask, and the browser goes on
// @param {String} command [see `deleteMixRange()`]
// @returns {Boolean} true when the hook was asked: the deletion waits for its answer
function askBeforeDeletingTags(e, range, command){
    const _s = this.settings,
          { input, scope } = this.DOM,
          tagElms = this.getTagElms().filter(node => range.comparePoint(node, 0) == 0
              && !node.hasAttribute('readonly') && !hasClasses(node, _s.classNames.tagHide))

    // Backspace on the screen of an Android phone, right after a tag, is for "onMixTagsInput", which asks the hook too
    if( !tagElms.length || !command && !e.cancelable || _s.hooks.beforeRemoveTag == DEFAULTS.hooks.beforeRemoveTag
        || isChromeAndroidBrowser() && e.inputType == 'deleteContentBackward' && getCaretRange(scope)?.collapsed )
        return false

    e.preventDefault()

    // a late "beforeKeyDown" hook: once it resolves, "onKeydown" removes or edits the tag, as the `backspace` setting says
    if( tagElms.includes(this.state.mixMode.backspacedTag) ){
        this.state.mixMode.backspacedTag = null
        return true
    }

    const content = historyContent(input),
          caret = getCaretRange(scope),
          tags = tagElms.map(node => ({ node, idx:this.getTagIdx(getSetTagData(node)), data:getSetTagData(node) }))

    _s.hooks.beforeRemoveTag(tags, {tagify:this}).then(() => {
        const nodes = tagElms.map(node => {
            while( node.__tagifyReplacedBy ) node = node.__tagifyReplacedBy // edited meanwhile, as in "removeTags" (#1627)
            return node
        }).filter(node => input.contains(node) && !hasClasses(node, _s.classNames.tagHide))

        const isSameContent = tagElms.every(node => nodes.includes(node)) && historyContent(input) == content,
              isSameCaret = isSameRange(getCaretRange(scope), caret)

        if( isSameContent && isSameCaret && scope.contains(scope.getRootNode().activeElement) )
            return deleteMixRange.call(this, range, command)

        // the user went on before the answer, maybe to another field: a script deletes, which leaves the caret alone. No undo
        // here, nor the line break of Enter. After an edit of the content only the tags go, since what was typed may be in the range
        if( isSameContent )
            deleteTextInRange.call(this, range)

        return this.removeTags(nodes, false, 0, true)
    }, warnOfHookError)

    return true
}

export function triggerChangeEvent(){
    if( this.settings.mixMode.integrated ) return;

    var inputElm = this.DOM.originalInput,
        changed = this.state.lastOriginalValueReported !== inputElm.value,
        event = new CustomEvent("change", {bubbles: true}); // must use "CustomEvent" and not "Event" to support IE

    if( !changed ) return;

    // must apply this BEFORE triggering the simulated event
    this.state.lastOriginalValueReported = inputElm.value

    // React hack: https://github.com/facebook/react/issues/11488
    event.simulated = true
    if (inputElm._valueTracker)
        inputElm._valueTracker.setValue(Math.random())

    inputElm.dispatchEvent(event)

    // also trigger a Tagify event
    this.trigger("change", this.state.lastOriginalValueReported)

    // React, for some reason, clears the input's value after "dispatchEvent" is fired
    inputElm.value = this.state.lastOriginalValueReported
}

export default {
    // bind custom events which were passed in the settings
    customBinding(){
        this.customEventsList.forEach(name => {
            this.on(name, this.settings.callbacks[name])
        })
    },

    binding( bindUnbind = true ){
        var _s = this.settings,
            _CB = this.events.callbacks,
            _CBR,
            action = bindUnbind ? 'addEventListener' : 'removeEventListener';

        // do not allow the main events to be bound more than once
        if( (this.state.mainEvents && bindUnbind ) || _s.disabled || _s.readonly )
            return;


        // set the binding state of the main events, so they will not be bound more than once
        this.state.mainEvents = bindUnbind;

        // everything inside gets executed only once-per instance
        if( bindUnbind && !this.listeners.main ){
            this.events.bindGlobal.call(this);

            if( this.settings.isJQueryPlugin )
                jQuery(this.DOM.originalInput).on('tagify.removeAllTags', this.removeAllTags.bind(this))
        }

        // setup callback references so events could be removed later
        _CBR = (this.listeners.main = this.listeners.main || {
            keydown          : ['input', _CB.onKeydown.bind(this)],
            mousedown        : ['scope', _CB.onMouseDownScope.bind(this)],
            click            : ['scope', _CB.onClickScope.bind(this)],
            dblclick         : _s.mode != 'select' && ['scope', _CB.onDoubleClickScope.bind(this)],
            beforeinput      : ['input', _CB.onBeforeInput.bind(this)],
            paste            : ['input', _CB.onPaste.bind(this)],
            drop             : ['input', _CB.onDrop.bind(this)],
            compositionstart : ['input', _CB.onCompositionStart.bind(this)],
            compositionend   : ['input', _CB.onCompositionEnd.bind(this)]
        })

        for( var eventName in _CBR ){
            _CBR[eventName] && this.DOM[_CBR[eventName][0]][action](eventName, _CBR[eventName][1]);
        }

        // observers
        // not in `listeners.main`, which is cleared below: `placeCaretAfterInsert()` needs it
        var inputMutationObserver = this.listeners.inputMutationObserver ||= new MutationObserver(_CB.onInputDOMChange.bind(this));

        // cleaup just-in-case
        inputMutationObserver.disconnect()

        // observe stuff
        if( _s.mode == 'mix' ) {
            inputMutationObserver.observe(this.DOM.input, {childList:true})
        }

        this.events.bindOriginaInputListener.call(this)

        if( bindUnbind ) {
            this.listeners.main = undefined
        }
    },

    bindOriginaInputListener(delay) {
        const DELAY = (delay||0) + 500

        if(!this.listeners.main) return
        // listen to original input changes (unfortunetly this is the best way...)
        // https://stackoverflow.com/a/1949416/104380
        // the id is kept outside `listeners.main`, which `binding()` clears, so `destroy()` can stop the interval
        clearInterval(this.listeners.originalInputValueObserverInterval)
        this.listeners.originalInputValueObserverInterval = setInterval(this.events.callbacks.observeOriginalInputValue.bind(this), DELAY)
    },

    bindGlobal( unbind ) {
        var _CB = this.events.callbacks,
            action = unbind ? 'removeEventListener' : 'addEventListener',
            e;

        if( !this.listeners || (!unbind  && this.listeners.global) ) return; // do not re-bind

        // these events are global and should never be unbinded, unless the instance is destroyed:
        this.listeners.global = this.listeners.global || [
            {
                type: this.isIE ? 'keydown' : 'input',  // IE cannot register "input" events on contenteditable elements, so the "keydown" should be used instead..
                target: this.DOM.input,
                cb: _CB[this.isIE ? 'onInputIE' : 'onInput'].bind(this)
            },
            {
                type: 'keydown',
                target: window,
                cb: _CB.onWindowKeyDown.bind(this)
            },
            {
                type: 'focusin',
                target: this.DOM.scope,
                cb: _CB.onFocusBlur.bind(this)
            },
            {
                type: 'focusout',
                target: this.DOM.scope,
                cb: _CB.onFocusBlur.bind(this)
            },
            {
                type: 'click',
                target: document,
                cb: _CB.onClickAnywhere.bind(this),
                useCapture: true
            },
        ]

        for( e of this.listeners.global )
            e.target[action](e.type, e.cb, !!e.useCapture);

        if( unbind ) {
            this.listeners.global = undefined
        }
    },

    unbindGlobal() {
        this.events.bindGlobal.call(this, true);
    },

    /**
     * DOM events callbacks
     */
    callbacks : {
        onFocusBlur(e){
            // when focusing within a tag which is in edit-mode
            var _s = this.settings,
                nodeTag = isWithinNodeTag.call(this, e.relatedTarget),
                targetIsTagNode = isNodeTag.call(this, e.target),
                isTargetXBtn = e.target.matches(_s.classNames.tagXSelector),
                isFocused = e.type == 'focusin',
                lostFocus = e.type == 'focusout';

            // the user went on to the input: a refused edit stays open, but a chosen suggestion is not for its tag (#1670).
            // Back in that tag, its "focus" listener sets the state again (see `editTag`)
            if( isFocused && e.target === this.DOM.input && this.state.editing ){
                const tagElm = this.state.editing.scope

                this.state.editing = false

                // Firefox leaves the caret in the tag when no click places it, and in mix mode the typing would go on there
                if( tagElm.contains(getCaretRange(this.DOM.scope)?.startContainer) )
                    placeCaretAfterNode(tagElm)
            }

            // a click on the padding or the edge focuses `<tags>` itself, which hands the focus on to the input at once
            if( e.target === this.DOM.scope && _s.focusable && _s.mode != 'select' && _s.mode != 'mix' ){
                isFocused && this.DOM.input.focus()
                return
            }

            // without `a11y.focusableTags` no key reaches a ×: a press on it that does not end in a click keeps no focus there
            if( isTargetXBtn && !_s.a11y.focusableTags && _s.mode != 'mix' && _s.focusInputOnRemove )
                focusAfterRemoval.call(this)

            // when focusing within a tag which is in edit-mode, only and specifically on the text-part of the tag node
            // and not the X button or any other custom element thatmight be there
            // var tagTextNode = e.target?.closest(this.settings.classNames.tagTextSelector)

            if( nodeTag && isFocused && (!targetIsTagNode) && !isTargetXBtn) {
                this.toggleFocusClass(this.state.hasFocus = +new Date())

                // only if focused within a tag's text node should the `onEditTagFocus` function be called.
                // if clicked anywhere else inside a tag, which had triggered an `focusin` event,
                // the onFocusBlur should be aborted. This part was spcifically written for `select` mode.
                // tagTextNode && this.events.callbacks.onEditTagFocus.call(this, nodeTag)
            }

            var text = e.target ? this.trim(this.DOM.input.textContent) : '', // a string
                ddEnabled = _s.dropdown.enabled >= 0,
                eventData = {relatedTarget:e.relatedTarget},
                isTargetSelectOption = this.state.actions.selectOption && (ddEnabled || !_s.dropdown.closeOnSelect),
                isTargetAddNewBtn = this.state.actions.addNew && ddEnabled,
                shouldAddTags;

            if( lostFocus ){
                // normalize input to end of scope; skip while focus moves into the portaled dropdown (avoid layout jump mid-selection)
                if( _s.mode != 'mix' ){
                    var focusWentToDropdown = e.relatedTarget && this.DOM.dropdown?.contains(e.relatedTarget);
                    if( !focusWentToDropdown )
                        this.repositionScopeInput('reset', { focus: false })
                }

                if( e.relatedTarget === this.DOM.scope ){
                    this.dropdown.hide()
                    this.DOM.input.focus()
                    return
                }

                // not while "removeAllTags" takes the focused tag away: the original field still holds the old value (#1626)
                if( !this.state.isRemovingAll ){
                    this.postUpdate()
                    _s.onChangeAfterBlur && this.triggerChangeEvent()
                }
            }

            // the focus went from a × to an element outside the field: keys pressed there are not for the list (#1674)
            if( isTargetXBtn && lostFocus && e.relatedTarget && !this.DOM.scope.contains(e.relatedTarget) && !this.DOM.dropdown?.contains(e.relatedTarget) ){
                this.toggleFocusClass(this.state.hasFocus = false)
                this.dropdown.hide()
            }

            if( isTargetSelectOption || isTargetAddNewBtn || isTargetXBtn ) {
                return;
            }

            // should only loose focus at this point if the event was not generated from within a tag
            if( isFocused || nodeTag ) {
                // not a time when the list was kept closed: the next click on the input opens it, however soon (see "onClickScope")
                this.state.hasFocus = (this.state.isListKeptClosed && this.state.dropdown.query == null) || +new Date()
            }
            else {
                this.state.hasFocus = false;
            }

            this.toggleFocusClass(this.state.hasFocus)

            if( _s.mode == 'mix' ){
                if( isFocused ){
                    this.trigger("focus", eventData)
                }

                else if( lostFocus ){
                    this.trigger("blur", eventData)
                    this.loading(false)
                    this.dropdown.hide()
                    // reset state which needs reseting
                    this.state.dropdown.visible = undefined
                    this.setStateSelection()
                }

                return
            }

            if( isFocused ){
                if( !_s.focusable ) return;

                // if( !targetIsTagNode && _s.mode != 'select' ){
                //     this.DOM.input.focus()
                // }

                var dropdownCanBeShown = _s.dropdown.enabled === 0 && !this.state.dropdown.visible && !this.state.isListKeptClosed,
                    tagText = this.DOM.scope.querySelector(this.settings.classNames.tagTextSelector)

                this.trigger("focus", eventData)
                //  e.target.classList.remove('placeholder');
                if( dropdownCanBeShown && !targetIsTagNode ){  // && _s.mode != "select"
                    this.dropdown.show(this.value.length ? '' : undefined)

                    // the caret goes to the text, but not out of a field inside the tag, where the user is about to type (#1697)
                    if(_s.mode === 'select' && !isFieldInTag.call(this, e.target)) {
                        this.setRangeAtStartEnd(false, tagText)
                    }
                }

                return
            }

            else if( lostFocus ){
                this.trigger("blur", eventData)
                this.loading(false)

                // when clicking the X button of a selected tag, it is unwanted for it to be added back
                // again in a few more lines of code (shouldAddTags && addTags)
                if( _s.mode == 'select' ) {
                    if( this.value.length ) {
                        let firstTagNode = this.getTagElms()[0],
                            // a custom template may lack the class of the text: then what the user could type in
                            textNode = this.getTagTextNode(firstTagNode) || (e.target.isContentEditable && e.target);

                        // Chromium fires "focusout" while a focused tag is replaced: the text typed in it is dropped (#1639).
                        // Nor is it saved while a chosen suggestion waits for the "suggestionClick" hook (#1740)
                        text = firstTagNode.__tagifyReplacedBy || textNode?.pendingPick ? '' : this.trim(textNode?.textContent)

                        // if nothing has changed (same display value), do not add a tag
                        if( this.trim(String(this.value[0][_s.tagTextProp] || this.value[0].value)) === text )
                            text = ''
                    }
                }

                shouldAddTags = text && !this.state.isRemovingAll && !this.state.actions.selectOption && _s.addTagOnBlur && _s.addTagOn.includes('blur');
                // do not add a tag if "selectOption" action was just fired (this means a tag was just added from the dropdown)
                if( shouldAddTags ){
                    // a switch to another window keeps the input focused: a refused text that was selected stays so (#1843), and one that is being typed does not
                    const selectOrKeep = this.trim(String(window.getSelection())) == text ? 'select' : true,
                        addTypedText = () => this.addTags(this.input.autocomplete.completed.call(this, text) || text, true, false, selectOrKeep),
                        pick = this.DOM.input.pendingPick

                    // a suggestion was chosen for this text (not for one completed with Tab since), and the "suggestionClick" hook has yet
                    // to agree (see "askSuggestionClick") (#1762)
                    if( pick?.text === text )
                        pick.addTypedText = addTypedText
                    else
                        addTypedText()
                }
            }

            // when clicking a tag, do not consider this is a "blur" event
            if ( !nodeTag )  {
                this.DOM.input.removeAttribute('style')
                this.dropdown.hide()
            }
        },

        onCompositionStart(e){
            this.state.composing = true
        },

        onCompositionEnd(e){
            this.state.composing = false
        },

        onWindowKeyDown(e){
            var _s = this.settings,
                focusedElm = this.DOM.scope.getRootNode().activeElement || document.activeElement,
                withinTag = isWithinNodeTag.call(this, focusedElm),
                isBelong = withinTag && this.DOM.scope.contains(focusedElm),
                // the input takes its own keys (see "onKeydown"). Without user input it takes none, and ArrowDown is handled here (#1636)
                isInputKey = focusedElm === this.DOM.input && (_s.userInput || e.key != 'ArrowDown'),
                // not when the tag is a web component, and a field in it has the focus (#1758)
                isTagFocused = isNodeTag.call(this, focusedElm) && !isFieldInTag.call(this, focusedElm),
                isReadyOnlyTag = isBelong && focusedElm.hasAttribute('readonly'),
                innerElm = getFocusedInside(focusedElm),
                // a focused web component elsewhere on the page keeps its keys: for a field in its closed shadow root, the browser
                // names only the component (#1774).
                // shortcut: one around Tagify does not, since a box in it, such as a <dialog>, can't be told from such a field
                isOtherComponent = innerElm.localName.includes('-') && !isAround(innerElm, this.DOM.scope),
                // "hasFocus" may still be set: after an edit that Enter ended, a listener may focus another field (#1649).
                // Not any element: <body>, or a box around the field, gets the focus when the focused element is gone
                isInOtherField = (isOtherComponent || innerElm.matches('input, textarea, select, button, [contenteditable]'))
                    && !this.DOM.scope.contains(focusedElm) && !this.DOM.dropdown?.contains(focusedElm),
                tagText = this.DOM.scope.querySelector(this.settings.classNames.tagTextSelector),
                nextTag;

            if( !this.state.hasFocus && (!isBelong || isReadyOnlyTag) || isInputKey || isInOtherField ) return;

            // a locked text of a select-mode value (see isTextLocked) has the focus but cannot be typed in: with these keys the browser
            // would scroll the page, or go back a page
            if( _s.mode == 'select' && focusedElm === tagText && tagText.contentEditable == 'false' && [' ', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Backspace'].includes(e.key) )
                e.preventDefault()

            var targetIsRemoveBtn = focusedElm.matches(_s.classNames.tagXSelector),
                isLocked = _s.readonly || _s.disabled; // its tags still get the focus with "a11y.focusableTags"

            switch( e.key ){
                // remove tag if has focus
                case 'Delete':
                case 'Backspace': {
                    // when the scope itself has the focus (a click on its edge) there is no tag to remove here, and its next sibling is
                    // the original field, which must never be focused: the key would then edit its value.
                    // The key is also kept from the browser, because some browsers go back a page when nothing editable has the focus
                    if( focusedElm === this.DOM.scope )
                        e.preventDefault()

                    if( !this.state.editing && isBelong ) {
                        // the tag itself, or what stands for it: its ×, or the text of a value that is chosen, never typed (#1724).
                        // Any other element inside a tag (a custom template) keeps the key
                        let standsForTag = targetIsRemoveBtn || (_s.mode == 'select' && _s.enforceWhitelist && focusedElm === tagText),
                            tagElm = standsForTag ? focusedElm.closest(_s.classNames.tagSelector) : isTagFocused ? focusedElm : null
                        if( !tagElm ) break

                        // the focus may then land on another tag, which is not editable: WebKit would go back a page
                        e.preventDefault()

                        // a read-only tag and the tags of a locked field stay, and so does the focus. So does a select-mode value
                        // without user input: only the list changes it (decision 40)
                        if( isLocked || tagElm.hasAttribute('readonly') || (_s.mode == 'select' && !_s.userInput) ) break

                        nextTag = tagElm.nextElementSibling

                        // the input gets the focus: an open list would take the same key as Backspace in the empty input, and remove
                        // one more tag, when the removed one leaves without a transition. The list closes by itself when the focus
                        // leaves a tag, but not when it leaves a ×
                        if( standsForTag && !isNodeTag.call(this, nextTag) )
                            this.dropdown.hide()

                        var removing = this.removeTags(tagElm);

                        _s.mode == 'select' ? focusInputOnceRemoved.call(this, removing) : focusAfterRemoval.call(this, nextTag || this.DOM.input)
                    }

                    break;
                }

                // a focused × is a button: Space and Enter press it. Prevented, or the page would scroll, or the text left in the input,
                // which gets the focus, would get a line break and become a tag. The focus then goes on as after Backspace
                case ' ':
                case 'Enter': {
                    if( targetIsRemoveBtn ) {
                        e.preventDefault()
                        this.dropdown.hide() // an open list would add its highlighted suggestion on the same key (#1634)
                        nextTag = focusedElm.parentNode.nextElementSibling
                        let removing = this.removeTags( focusedElm.parentNode )
                        _s.mode == 'select' ? focusInputOnceRemoved.call(this, removing) : focusAfterRemoval.call(this, nextTag || this.DOM.input)
                        return
                    }

                    // not a held Enter: its repeats reach the tag that took the focus from a removed one
                    if( e.key == 'Enter' && _s.a11y.focusableTags && !isLocked && isTagFocused && !e.repeat ){
                        // only a tag that a double-click would edit
                        if( _s.editTags && _s.userInput && !focusedElm.hasAttribute('readonly') && getSetTagData(focusedElm)?.editable !== false ){
                            // in select mode the open list gets the key: its highlighted suggestion replaces the value
                            if( _s.mode == 'select' && this.state.ddItemElm?.isConnected && _s.dropdown.position != 'manual' ) break

                            e.preventDefault() // WebKit would put line breaks in the text of an edit that a refusal left open (#1675)
                            this.dropdown.hide() // as above
                            setTimeout(this.editTag.bind(this), 0, focusedElm)
                        }
                        // the edit of a select-mode value also opens the list, which can still replace the value
                        else if( _s.mode == 'select' && !this.state.dropdown.visible )
                            this.dropdown.show()
                    }

                    break;
                }

                case 'ArrowDown' : {
                    let isInField = isFieldInTag.call(this, focusedElm),
                        // a custom template may lack the class of the text: then what the user could type in stands for it
                        isValueText = _s.mode == 'select' && !tagText && focusedElm.isContentEditable

                    // a field of its own inside a tag (a custom template) uses the key itself (#1685)
                    if( isInField && !isValueText && usesArrowKeys(getFocusedInside(focusedElm)) ) break

                    // if( _s.mode == 'select' ) // issue #333
                    if( !this.state.dropdown.visible && _s.mode != 'mix' ){
                        this.dropdown.show()

                        // the list opened, so the key does not also scroll the page. Only on these: any other element may use the key,
                        // as a text or a web component does
                        if( this.state.dropdown.query != null && ([this.DOM.input, this.DOM.scope].includes(focusedElm) || isTagFocused || targetIsRemoveBtn) )
                            e.preventDefault()
                    }
                    break;
                }

                case 'Tab': {
                    // the browser goes on from the text. Not from another element in the tag, nor back from the tag itself:
                    // the focus would return to the same place (#1674)
                    if( !isBelong || !e.shiftKey && isTagFocused )
                        tagText?.focus();
                    break;
                }
            }
        },

        onKeydown(e){
            var _s = this.settings;

            // ignore keys during IME composition or when user input is not allowed
            if( this.state.composing || !_s.userInput )
                return

            if( _s.mode == 'select' && _s.enforceWhitelist && this.value.length && e.key != 'Tab' ){
                e.preventDefault()
            }

            // read the target now: after the event, in a shadow root, "e.target" is the host (#1620). And its text: Firefox runs
            // the promise callback below after the key's own action, a deleted character included
            var target = e.target,
                text = target.textContent,
                s = this.trim(text),
                isInField = isFieldInTag.call(this, target),
                isInEdit = this.state.editing?.input?.contains(target),
                // and the node before the caret, when the caret is between two children of an element (#1482)
                selection = window.getSelection(),
                nodeBeforeCaret = selection.isCollapsed && selection.anchorNode?.nodeType == 1 ? selection.anchorNode.childNodes[selection.anchorOffset - 1] : null,
                // mix mode (#1687). First the window's selection: after an edit in a shadow root, Chromium's other one is a character off
                tagBeforeCaret = e.key == 'Backspace' && (isNodeTag.call(this, nodeBeforeCaret) ? nodeBeforeCaret : getNodeBeforeCaret(this.DOM.scope));

            // What the key must not do by itself is prevented here, at once. Further down it is prevented again, but only
            // after the "beforeKeyDown" hook has resolved, and a browser may have done the key's own action by then
            if( _s.mode == 'mix' ){
                // "onKeydown" itself handles it below, see `askBeforeDeletingTags()`
                this.state.mixMode.backspacedTag = e.key == 'Backspace' && isNodeTag.call(this, nodeBeforeCaret) ? nodeBeforeCaret : null

                // with the caret between a text and a tag, as after a paste, Backspace in Firefox deletes the tag (#1828)
                if( e.key == 'Backspace' && target.contains(nodeBeforeCaret) && nodeBeforeCaret.data )
                    selection.collapse(nodeBeforeCaret, nodeBeforeCaret.length)

                // Enter belongs to the list of the text typed after the pattern: while it is open, about to be drawn, or loading.
                // With the list turned off it is left to the program, which may show suggestions of its own
                var listHandlesEnter = this.state.tag && (_s.dropdown.enabled === false || this.state.dropdown.query != null || this.state.mixMode.isListPending || this.state.isLoading),
                    // what Enter replaces. Nothing with Ctrl or Cmd, with which many programs send the text
                    rangeOnKey = e.key == 'Enter' && !e.ctrlKey && !e.metaKey && getCaretRange(this.DOM.scope)

                if( e.key == 'Enter' && !isInField )
                    e.preventDefault() // solves Chrome bug - http://stackoverflow.com/a/20398191/104380
            }
            else {
                var {ddItemData, ddItemElm, dropdown: {visible}} = this.state,
                    // the list does nothing on Tab without a highlighted suggestion (one from before the list was redrawn does not count):
                    // the key then adds the typed text, as with a closed list (#1814). Shift+Tab leaves the field, and so does Tab while a chosen
                    // suggestion, no longer highlighted, waits for the "suggestionClick" hook: the blur then leaves the text to that suggestion
                    listIgnoresTab = visible && e.key == 'Tab' && !e.shiftKey && !this.DOM.input.pendingPick && !(ddItemData && this.DOM.dropdown.contains(ddItemElm)),
                    listHandlesKey = visible && _s.dropdown.position != 'manual' && !listIgnoresTab;

                // in select mode Tab is not held back: the focus moves on, and the blur selects the typed text (#725)
                if( !listHandlesKey && (e.key == 'Enter' || (e.key == 'Tab' && _s.mode != 'select' && _s.addTagOn.includes('tab') && s)) )
                    e.preventDefault()

                // a list that closed less than 100ms ago, or is about to open, counts as open but does not handle Enter. The browser would
                // put a line break in the input, which adds the typed text as a delimiter does (#1801)
                if( e.key == 'Enter' && !_s.addTagOn.includes('enter') )
                    e.preventDefault()
            }

            this.trigger("keydown", {event:e})

            const answer = _s.hooks.beforeKeyDown(e, {tagify:this}),
                textOnKey = this.input.raw.call(this) // after the hook and the listeners of "keydown", which may change it

            answer
                .then(result => {
                    /**
                     * ONLY FOR MIX-MODE:
                     */
                    if( _s.mode == 'mix' ){
                        this.state.mixMode.backspacedTag = null // or a later deletion without a key would be taken for this one

                        // the tags are inside the input, and so are their fields: the key is for the field (#1653)
                        if( isInField ) return

                        switch( e.key ){
                            case 'Left' :
                            case 'ArrowLeft' : {
                                // when left arrow was pressed, set a flag so when the dropdown is shown, right-arrow will be ignored
                                // because it seems likely the user wishes to use the arrows to move the caret
                                this.state.actions.ArrowLeft = true
                                break
                            }

                            case 'Delete':
                            case 'Backspace' : {
                                if( isInEdit || this.state.editing || e.browserDeleted ) return

                                var sel = document.getSelection(),
                                    // in a shadow root, `sel` of Chromium and WebKit is at the host: the caret is read from elsewhere (#1831).
                                    // And WebKit leaves the caret between a pasted text, then in `tagBeforeCaret`, and a tag
                                    { startContainer: caretNode = sel.anchorNode, startOffset: caretOffset = sel.anchorOffset } =
                                        !this.DOM.input.contains(sel.anchorNode) && getCaretRange(this.DOM.scope) || {},
                                    deleteKeyTagDetected = e.key == 'Delete' && caretOffset == (caretNode.length || 0),
                                    isCaretAfterTag = caretNode.nodeType == 1 && !tagBeforeCaret?.data || !caretOffset && caretNode.previousSibling?.nodeType == 1 && caretNode.previousSibling,
                                    lastInputValue = decode(this.DOM.input.innerHTML),
                                    //  isCaretInsideTag = sel.anchorNode.parentNode('.' + _s.classNames.tag),
                                    tagElmToBeDeleted;

                                // with no tag right before the caret, or a read-only one, Backspace acts as with `backspace: true` (#1687)
                                if( _s.backspace == 'edit' && isNodeTag.call(this, tagBeforeCaret) && !tagBeforeCaret.hasAttribute('readonly') ){
                                    setTimeout(this.editTag.bind(this), 0, tagBeforeCaret); // timeout is needed to the last cahacrter in the edited tag won't get deleted
                                    e.preventDefault() // needed so the tag elm won't get deleted
                                    return;
                                }

                                // Chrome on Android left the tag in place (see "onMixTagsInput"), and wrongly hides the keyboard and loses the
                                // focus: this hack brings them back. First, since the "beforeRemoveTag" hook may open a dialog. Not once the user
                                // went on to another element, while a late "beforeKeyDown" hook was waited for
                                let focusStayed = document.activeElement == document.body || this.DOM.scope.contains(this.DOM.scope.getRootNode().activeElement)

                                if( e.browserDeleted === false && focusStayed && isNodeTag.call(this, tagBeforeCaret) ){
                                    this.DOM.input.focus()
                                    setTimeout(() => this.DOM.input.click())
                                }

                                if( sel.anchorNode.nodeName == 'BR')
                                    return

                                // find out if a tag *might* be a candidate for deletion, and if so, which
                                if( e.key == 'Delete' )
                                    tagElmToBeDeleted = getNodeAfterCaret(this.DOM.scope)

                                else if( sel.anchorNode.nodeType == 1 )
                                    tagElmToBeDeleted = isNodeTag.call(this, nodeBeforeCaret) ? nodeBeforeCaret : null

                                else if( isCaretAfterTag instanceof Element )
                                    tagElmToBeDeleted = isCaretAfterTag;

                                // tagElm.hasAttribute('readonly')
                                if( sel.anchorNode.nodeType == 3 &&   // node at caret location is a Text node
                                    !sel.anchorNode.nodeValue    &&   // has some text
                                    sel.anchorNode.previousElementSibling )  // text node has a Tag node before it
                                    e.preventDefault()

                                // if backspace not allowed, do nothing
                                // TODO: a better way to detect if nodes were deleted is to simply check the "this.value" before & after
                                if( (isCaretAfterTag || deleteKeyTagDetected) && !_s.backspace ){
                                    e.preventDefault()
                                    return
                                }

                                if( sel.type != 'Range' && !sel.anchorOffset && sel.anchorNode == this.DOM.input && e.key != 'Delete' ){
                                    e.preventDefault()
                                    return
                                }

                                if( sel.type != 'Range' && tagElmToBeDeleted?.hasAttribute?.('readonly') ){
                                    // the browser would delete the tag, which is not always put back in a shadow root
                                    if( e.key == 'Delete' ){
                                        e.preventDefault()
                                        return
                                    }

                                    // allows the continuation of deletion by placing the caret on the first previous textNode.
                                    // since a few readonly-tags might be one after the other, iteration is needed:

                                    placeCaretAfterNode( getfirstTextNode(tagElmToBeDeleted) )
                                    return
                                }

                                // with the caret between two children of the input, right after a tag, Chromium and WebKit delete nothing (#1482),
                                // and Chrome on Android leaves the tag also with the caret in the text after it (#628)
                                let tagToRemove = e.browserDeleted === false ? tagBeforeCaret : nodeBeforeCaret

                                // `backspace` is read again: the check above is of the caret, which a late hook may find elsewhere
                                if( e.key == 'Backspace' && _s.backspace && isNodeTag.call(this, tagToRemove) ){
                                    e.preventDefault()

                                    // a hiding tag is already being removed
                                    if( !hasClasses(tagToRemove, _s.classNames.tagHide) ){
                                        this.setStateSelection() // a "remove" listener may inject at the caret (#1366)
                                        this.removeTags(tagToRemove, false, 0)
                                    }
                                }

                                // update regarding https://github.com/yairEO/tagify/issues/762#issuecomment-786464317:
                                // the bug described is more severe than the fix below, therefore I disable the fix until a solution
                                // is found which work well for both cases.
                                // -------
                                // nodeType is "1" only when the caret is at the end after last tag (no text after), or before first first (no text before)
                                /*
                                if( this.isFirefox && sel.anchorNode.nodeType == 1 && sel.anchorOffset != 0 ){
                                    this.removeTags() // removes last tag by default if no parameter supplied
                                    // place caret inside last textNode, if exist. it's an annoying bug only in FF,
                                    // if the last tag is removed, and there is a textNode before it, the caret is not placed at its end
                                    placeCaretAfterNode( setRangeAtStartEnd(false, this.DOM.input) )
                                }
                                */

                                break;
                            }
                            // currently commented to allow new lines in mixed-mode
                            case 'Enter' : {
                                if( listHandlesEnter ) return
                                this.state.tag = null // what was typed after the pattern stays text
                                this.state.mixMode.matchedPatternCount = 0 // the new line has none yet
                                if( isInEdit ) return // Enter ends the edit of a tag: a line break there stays in a refused one (#1641)
                                // https://stackoverflow.com/a/72279112/104380
                                let range = getCaretRange(this.DOM.scope); // also in a shadow root (#1795)
                                // the user may have clicked elsewhere in the page while a late "beforeKeyDown" hook was awaited: no line break then
                                if( !this.DOM.input.contains(range?.startContainer) || isInFieldElsewhere.call(this) ) return

                                // the line break replaces what is selected (#1805), but not what the user selected after the key
                                if( !range.collapsed && isSameRange(range, rangeOnKey) ){
                                    // inside a tag Firefox would do nothing, and Chromium would add a second line break
                                    range = getRangeBetweenTags.call(this, range)
                                    askBeforeDeletingTags.call(this, e, range, 'insertLineBreak') || deleteMixRange.call(this, range, 'insertLineBreak')
                                    return
                                }

                                keepPlaceBeforeTag.call(this, range, true)
                                range.insertNode(document.createElement('br'));
                                window.getSelection().collapse(range.endContainer, range.endOffset);
                                saveMixKey.call(this, target) // no "input" event follows (#1664)
                            }
                        }

                        return true
                    }

                    var isManualDropdown = _s.dropdown.position == 'manual';

                    switch( e.key ){
                        case 'Backspace' : {
                            var tagBefore = this.getTagElmBeforeInput();

                            if( _s.mode == 'select' && _s.enforceWhitelist && this.value.length)
                                tagBefore && this.removeTags(tagBefore)

                            else if( !this.state.dropdown.visible || _s.dropdown.position == 'manual' ){
                                if( text == "" || s.charCodeAt(0) == 8203 ){  // 8203: ZERO WIDTH SPACE unicode
                                    if( _s.backspace === true )
                                        tagBefore && this.removeTags(tagBefore)
                                    else if( _s.backspace == 'edit' )
                                        tagBefore && !tagBefore.hasAttribute('readonly') && setTimeout(() => this.editTag(tagBefore), 0) // timeout reason: when edited tag gets focused and the caret is placed at the end, the last character gets deletec (because of backspace)
                                }
                            }
                            break;
                        }

                        case 'Esc' :
                        case 'Escape' :
                            if( this.state.dropdown.visible ) return
                            target.blur()
                            break;

                        case 'Down' :
                        case 'ArrowDown' :
                            // if( _s.mode == 'select' ) // issue #333
                            if( !this.state.dropdown.visible )
                                this.dropdown.show()
                            break;

                        case 'ArrowLeft' : {
                            // with typed text the key moves the caret inside it; only an empty input moves between the tags
                            if( !s && this.repositionScopeInput('left') )
                                e.preventDefault();
                            break;
                        }

                        case 'ArrowRight' : {
                            // as ArrowLeft: only an empty input moves between the tags
                            if( !s && this.repositionScopeInput('right') ){
                                e.preventDefault();
                                break;
                            }
                            // `rightKey` adds the suggestion only where no tag follows the input, as in the list (decision 3)
                            let tagData = this.state.inputSuggestion || this.state.ddItemData
                            if( tagData && _s.autoComplete.rightKey && !isNodeTag.call(this, this.DOM.input.nextElementSibling) ){
                                this.addTags([tagData], true, false, true)
                                return;
                            }
                            break;
                        }

                        case 'Tab' : {
                            const shouldAddTag = _s.addTagOn.includes(e.key.toLowerCase()) && _s.mode != 'select';
                            if(!shouldAddTag) {
                                break;
                            }
                        }

                        case 'Enter' : {
                            // manual suggestion boxes are assumed to always be visible
                            if( (e.isListKey || this.state.dropdown.visible) && !isManualDropdown && !listIgnoresTab ) return

                            // if nothing to add and tab key was pressed, return true (must be before preventDefault)
                            if(!s && e.key === "Tab") return true

                            e.preventDefault(); // solves Chrome bug - http://stackoverflow.com/a/20398191/104380
                            // because the main "keydown" event is bound before the dropdown events, this will fire first and will not *yet*
                            // know if an option was just selected from the dropdown menu. If an option was selected,
                            // the dropdown events should handle adding the tag



                            setTimeout(()=>{
                                if( (!this.state.dropdown.visible || isManualDropdown || listIgnoresTab) && !this.state.actions.selectOption && _s.addTagOn.includes(e.key.toLowerCase()) ) {
                                    // before "addTags", which puts a refused value back: a listener of "dropdown:hide" or "add" may move the focus,
                                    // and the blur would add the text that is still in the input once more (#1853)
                                    this.input.asOnKey.call(this, textOnKey, () => {
                                        const typed = this.trim(this.input.raw.call(this))

                                        if( s && !typed ) return // a listener has added it. An empty value would clear the field in select mode

                                        typed && this.input.set.call(this)
                                        this.dropdown.hide()
                                        this.addTags([this.input.autocomplete.completed.call(this, typed) || typed], true, false, 'select')
                                        this.state.autoCompleteData = null
                                    })
                                }
                            })
                        }
                    }
                })
                .catch(err => err)
        },

        onInput(e){
            // the input as the browser's edit left it, before Tagify changes it (see onBeforeInput)
            if( !isForFieldInTag.call(this, e) ){
                const history = this.state.history,
                      content = historyContent(this.DOM.input)

                // Text that a program inserts with `execCommand`, as an emoji button does, comes without a "beforeinput" in Chromium
                // and Firefox. A tag made right before it is noticed only here, or undo would go on past that tag (#1781).
                // When the two are equal, a listener of the page got this event first, and the observer has seen this very edit
                if( history.seen != content )
                    noteOwnChange.call(this, history.seen)

                history.edited = history.seen = content
                history.typed = e.inputType != 'historyUndo'
            }

            this.postUpdate() // toggles "tagify--empty" class

            var _s = this.settings;

            if( _s.mode == 'mix' )
                return this.events.callbacks.onMixTagsInput.call(this, e);

            var value = this.input.normalize.call(this, undefined, {trim: false}),
                showSuggestions = value.length >= _s.dropdown.enabled,
                eventData = {value, inputElm:this.DOM.input},
                validation = this.validateTag({value});

            if( _s.mode == 'select' ) {
                this.toggleScopeValidation(validation)
            }

            eventData.isValid = validation;

            // for IE; since IE doesn't have an "input" event so "keyDown" is used instead to trigger the "onInput" callback,
            // and so many keys do not change the input, and for those do not continue.
            if( this.state.inputText == value ) return;

            this.DOM.input.pendingPick = null // text typed from now on does not wait for the "suggestionClick" hook, which may never answer (#1762)

            // save the value on the input's State object
            this.input.set.call(this, value, false); // update the input with the normalized value and run validations
            // this.setRangeAtStartEnd(false, this.DOM.input); // fix caret position

            // if delimiters detected, add tags
            if( _s.delimiters && value.search(_s.delimiters) != -1 ){
                this.input.set.call(this) // before "addTags", which puts a refused value back ("createInvalidTags: false")
                this.addTags(value, true, false, 'select')
            }

            else if( _s.dropdown.enabled >= 0 ){
                var wasListClosed = this.state.dropdown.query == null

                this.dropdown[showSuggestions ? "show" : "hide"](value);

                // "show" binds the events of the list from a timer, for the key that opens it. Here that key is done, and the next
                // one (Enter, Escape) may come before the timer
                if( wasListClosed && this.state.dropdown.query != null )
                    this.dropdown.events.binding.call(this)
            }

            this.trigger('input', eventData) // "input" event must be triggered at this point, before the dropdown is shown
        },

        // The browser's undo history knows only its own edits of the input. Once Tagify has changed the input (emptied it
        // after adding a tag, replaced typed text with a tag), the steps before that change would replay in the wrong
        // place ("abcabc"), so undo stops at that change, and redo only gives back what undo took since
        onBeforeInput(e){
            if( isForFieldInTag.call(this, e) ) return

            // A mix field always ends with a <br>, except one created empty, until its first text. If the <br> came only after
            // that text (`onInputDOMChange`), the undo below would take it for a change by Tagify, and stop (#1739).
            // Not for Delete in an empty field: a <br> there hides the placeholder
            if( this.settings.mode == 'mix' && !this.DOM.input.hasChildNodes() && /^insert/.test(e.inputType) )
                this.DOM.input.appendChild(document.createElement('br'))

            var history = this.state.history,
                content = historyContent(this.DOM.input);

            history.before = history.seen = content
            noteOwnChange.call(this, content)

            if( e.inputType == 'historyUndo' ){
                // WebKit moves even a cancelled step to its redo history, so nothing after it can be redone either
                // Text typed and deleted again also leaves the content as it was, but there is something to undo
                if( content == history.base && !history.typed ){
                    history.redos = 0
                    return e.preventDefault()
                }
                history.redos++
            }
            else if( e.inputType == 'historyRedo' ){
                if( !history.redos ) return e.preventDefault()
                history.redos--
            }
            else
                history.redos = 0 // a new edit empties the browser's redo history

            if( this.settings.mode == 'mix' )
                this.events.callbacks.onMixTagsBeforeInput.call(this, e)
        },

        onMixTagsBeforeInput(e){
            noteTags.call(this)

            // the page cancelled it: nothing is deleted. Or it comes from `deleteMixRange()`
            if( e.defaultPrevented || this.state.mixMode.isDeleting ) return

            // a zero-width space between the caret and a tag cannot be seen, so Delete should delete the tag with it, not the space
            // alone (#1751). The browser does it, so that undo works. Not a tag that Delete must leave: a late hook cannot stop the key
            const _s = this.settings,
                  caret = /^delete(Content|Word)Forward$/.test(e.inputType) && getCaretRange(this.DOM.scope),
                  tagElm = caret?.collapsed && _s.backspace && getNodeAfterCaret(this.DOM.scope),
                  isPastSpace = isNodeTag.call(this, tagElm) && tagElm != getNodeAfter(caret.startContainer, caret.startOffset)
                      && !tagElm.hasAttribute('readonly') && !hasClasses(tagElm, _s.classNames.tagHide),
                  // what the browser is about to delete
                  deleted = e.inputType?.startsWith('delete') && e.getTargetRanges()[0],
                  range = isPastSpace ? caret : document.createRange()

            if( isPastSpace )
                range.setEndAfter(tagElm)
            else if( deleted ){
                range.setStart(deleted.startContainer, deleted.startOffset)
                range.setEnd(deleted.endContainer, deleted.endOffset)
            }
            else return

            // a dragged selection is moved, not deleted
            if( e.inputType != 'deleteByDrag' && askBeforeDeletingTags.call(this, e, range) ) return

            if( isPastSpace ){
                e.preventDefault()
                deleteMixRange.call(this, range)
            }
            else
                keepPlaceBeforeTag.call(this, range)
        },

        onMixTagsInput( e ){
            var rangeText, tagStarts, match, matchedPatternCount, showSuggestions, selection,
                _s = this.settings,
                lastTagsCount = this.value.length,
                matchFlaggedTag,
                matchDelimiters,
                lastTag = this.state.tag,
                // as in updateValueByDOMTags(), a refused tag, a hiding one and that of `addEmptyTag()` are not in the value
                isValueTag = node => !node.isNewTag && !hasClasses(node, _s.classNames.tagNotAllowed) && !hasClasses(node, _s.classNames.tagHide),
                tagsElems = this.getTagElms().filter(isValueTag),
                fragment = document.createDocumentFragment(),
                selection = window.getSelection(),
                range = selection.rangeCount ? selection.getRangeAt(0) : null,
                // in a shadow root, Chromium and WebKit say that the selection is at the host, outside the field
                fieldRange = this.DOM.input.contains(range?.startContainer) ? range : getCaretRange(this.DOM.scope),
                remainingTagIds = tagsElems.map(node => getSetTagData(node).__tagId);

            // a kept invalid tag that the browser removed fires "remove" as its × does; one Tagify removes itself is `__removed`
            this.state.mixInvalidTags?.forEach(tagElm => {
                if( !tagElm.isConnected && !getSetTagData(tagElm).__removed )
                    this.trigger('remove', { tag:tagElm, index:this.getTagIdx(getSetTagData(tagElm)) })
            })
            this.state.mixInvalidTags = []

            // Android Chrome "keydown" event argument does not report the correct "key".
            // this workaround is needed to manually call "onKeydown" method with a synthesized event object.
            // Chrome has already handled the key. Only when it deleted nothing, which happens right after a tag, does "onKeydown"
            // remove the tag. Otherwise Backspace after "x" in "[tag]x" would remove both (#1692)
            if( e.inputType == "deleteContentBackward" && isChromeAndroidBrowser() ){
                this.events.callbacks.onKeydown.call(this, {
                    target: e.target,
                    key: "Backspace",
                    preventDefault(){},
                    browserDeleted: this.state.history.before != this.state.history.edited,
                })
            }
            this.state.history.before = null // a deletion by a program (`execCommand`) comes without a "beforeinput"

            // if there's a tag as the first child of the input, always make sure it has a zero-width character before it
            // or if two tags are next to each-other, add a zero-space width character (For the caret to appear)
            fixCaretBetweenTags(this.getTagElms())

            // re-add "readonly" tags which might have been removed. The same elements, never new ones: the browser's undo of the deletion
            // puts its own back, and only moves them then, while new ones would stay beside them (#1760)
            this.value.slice().forEach(item => {
                // compared by id: with `duplicates`, a tag that is left may have the same value (#1779)
                if( item.readonly && !remainingTagIds.includes(item.__tagId) )
                    fragment.appendChild( this.state.mixTags?.find(tagElm => getSetTagData(tagElm)?.__tagId == item.__tagId) || this.createTagElem(item) )
            })

            const firstReadonly = fragment.firstChild

            if( firstReadonly && this.DOM.input.contains(fieldRange?.startContainer) ){
                fieldRange.insertNode(fragment)

                // the caret goes before the tags. Otherwise they stay selected, and the next typed character replaces them (#1760)
                if( this.DOM.scope.contains(this.DOM.scope.getRootNode().activeElement) ){
                    // first what the observer would add around the tags only later, which moves the caret (as in "placeCaretAfterInsert")
                    this.events.callbacks.onInputDOMChange.call(this, this.listeners.inputMutationObserver.takeRecords())

                    // in the text before them, if there is one: from a caret between it and the tag, Backspace in Firefox deletes the tag
                    const nodeBefore = firstReadonly.previousSibling

                    if( nodeBefore?.nodeType == 3 )
                        fieldRange.setStart(nodeBefore, nodeBefore.length)
                    else
                        fieldRange.setStartBefore(firstReadonly)

                    selection.collapse(fieldRange.startContainer, fieldRange.startOffset)
                }
            }

            // check if tags were "magically" added/removed (browser redo/undo or CTRL-A -> delete)
            if( tagsElems.length != lastTagsCount ){
                var lastValue = this.value

                this.value = this.getTagElms().filter(isValueTag).map(node => this.getSavedTagData(node))

                // the browser deleted "ann": a second "ann", refused as its duplicate, is allowed now (#1842).
                // Not while a tag is edited: a refused text typed in it may take it out of the value too
                _s.keepInvalidTags && !this.state.editing && this.reCheckInvalidTags()
                this.update({ withoutChangeEvent:true })

                // the browser removed them (Backspace, Delete, a cut selection): their elements are gone, so the event has no `tag`
                this.setStateSelection() // a "remove" listener may inject at the caret (#1366)
                lastValue.forEach((data, index) => {
                    if( !this.value.some(item => item.__tagId == data.__tagId) )
                        this.trigger('remove', { index, data })
                })
                return
            }

            // the text is saved also when no more tags are allowed (#1664)
            saveMixKey.call(this, e.target)

            if( this.hasMaxTags() )
                return true

            // set again below while the caret is after a pattern
            this.state.tag = null

            if( window.getSelection ){
                // read again: a listener of "remove" above may have moved the caret
                range = getCaretRange(this.DOM.scope)

                // only detect tags if selection is inside a textNode (not somehow on already-existing tag)
                if( range?.startContainer.nodeType == 3 ){
                    range.collapse(true)
                    range.setStart(range.startContainer, 0)

                    rangeText = range.toString().slice(0, range.endOffset)  // slice the range so everything AFTER the caret will be trimmed
                    tagStarts = this.getMixTagStarts(rangeText, getCharBefore(range.startContainer, 0))
                    matchedPatternCount = tagStarts.length

                    match = tagStarts.at(-1)

                    if( match ){
                        this.state.actions.ArrowLeft = false // start fresh, assuming the user did not (yet) used any arrow to move the caret
                        // example: "@aaa ccc"
                        this.state.tag = {
                            prefix : match[0],
                            value  : rangeText.slice(match.index + match[0].length),
                        }
                        // the place of its prefix (see "askSuggestionClick"). Not in `state.tag`, which the "input" event passes on
                        this.state.tagStart = range.cloneRange()
                        this.state.tagStart.setStart(range.startContainer, match.index + match[0].length)
                        this.state.tagStart.collapse(true)
                        this.state.tag.baseOffset = range.endOffset - this.state.tag.value.length
                        this.setStateSelection() // where the tag goes. One saved earlier is from before the last character (#1249)

                        // without the setting "delimiters" is null, and match(null) would look for the word "null"
                        matchDelimiters = _s.delimiters && this.state.tag.value.match(_s.delimiters)
                        // if a delimeter exists, add the value as tag (exluding the delimiter)
                        if( matchDelimiters ){
                            this.state.tag.value = this.state.tag.value.replace(_s.delimiters, '')
                            this.state.tag.delimiters = matchDelimiters[0]
                            this.addTags(this.state.tag.value, _s.dropdown.clearOnSelect)
                            this.dropdown.hide()
                            return
                        }

                        showSuggestions = this.state.tag.value.length >= _s.dropdown.enabled

                        // When writing something that might look like a tag (an email address) but isn't one - it is unwanted
                        // the suggestions dropdown be shown, so the user can close it (in any way), and while continue typing,
                        // dropdown should stay closed until another tag is typed.
                        // if( this.state.tag.value.length && this.state.dropdown.visible === false )
                        //     showSuggestions = false

                        // test for similar flagged tags to the current tag

                        try{
                            matchFlaggedTag = this.state.flaggedTags[this.state.tag.baseOffset]
                            matchFlaggedTag = matchFlaggedTag.prefix   == this.state.tag.prefix &&
                                              matchFlaggedTag.value[0] == this.state.tag.value[0]

                            // reset
                            if( this.state.flaggedTags[this.state.tag.baseOffset] && !this.state.tag.value )
                                delete this.state.flaggedTags[this.state.tag.baseOffset];
                        }
                        catch(err){}

                        // scenario: (do not show suggestions of another matched tag, if more than one detected)
                        // (2 tags exist)                          " a@a.com and @"
                        // (second tag is removed by backspace)    " a@a.com and "
                        if( matchFlaggedTag || matchedPatternCount < this.state.mixMode.matchedPatternCount )
                            showSuggestions = false
                    }
                    // no (potential) tag found
                    else{
                        this.state.flaggedTags = {}
                    }

                    this.state.mixMode.matchedPatternCount = matchedPatternCount
                }
            }


            // wait until the "this.value" has been updated (see "onKeydown" method for "mix-mode")
            // the dropdown must be shown only after this event has been triggered, so an implementer could
            // dynamically change the whitelist.
            this.state.mixMode.isListPending = showSuggestions
            setTimeout(()=>{
                this.state.mixMode.isListPending = false
                this.trigger('input', extend({}, this.state.tag, {textContent:this.DOM.input.textContent}))

                if( this.state.tag || lastTag )
                    this.dropdown[this.state.tag && showSuggestions ? "show" : "hide"](this.state.tag?.value);
            }, 10)
        },

        onInputIE(e){
            var _this = this;
            // for the "e.target.textContent" to be changed, the browser requires a small delay
            setTimeout(function(){
                _this.events.callbacks.onInput.call(_this, e)
            })
        },

        observeOriginalInputValue(){
            // if, for some reason, the Tagified element is no longer in the DOM,
            // call the "destroy" method to kill all references to timeouts/intervals
            if( !this.DOM.originalInput.parentNode ) this.destroy()

            // if original input value changed for some reason (for exmaple a form reset)
            if( this.DOM.originalInput.value != this.DOM.originalInput.tagifyValue )
                this.loadOriginalValues()
        },

        onClickAnywhere(e){
            const path = e.composedPath() // for a field in a shadow root "e.target" is the host (#1780)

            if( !path.includes(this.DOM.scope) ){
                this.toggleFocusClass(false)
                this.state.hasFocus = false

                // do not hide the dropdown if a click was initiated within it and that dropdown belongs to this Tagify instance,
                // or if it is yet to be drawn: the "mouseup" of this same click may have opened it
                if( !path.includes(this.DOM.dropdown) && this.DOM.dropdown?.parentNode )
                    this.dropdown.hide()
            }
        },

        onMouseDownScope(){
            this.state.pressedAt = +new Date()
        },

        onClickScope(e){
            var _s = this.settings,
                tagElm = e.target.closest(_s.classNames.tagSelector),
                isScope = e.target === this.DOM.scope,
                // from the press, not from its release: a press that gave the focus has opened the list, however long it is held
                timeDiffFocus = (this.state.pressedAt || +new Date()) - this.state.hasFocus;

            this.state.pressedAt = undefined // a click made by a script has no press

            if( e.target.matches(_s.classNames.tagXSelector) ){
                var removing = this.removeTags( e.target.parentNode )

                // on the click, not when the × gets the focus: with `a11y.focusableTags` Tab and Shift+Tab stop on it
                if( _s.mode != 'mix' && _s.focusInputOnRemove )
                    _s.mode == 'select' ? focusInputOnceRemoved.call(this, removing) : focusAfterRemoval.call(this)
                return
            }

            else if( tagElm && !this.state.editing ){
                this.trigger("click", { tag:tagElm, index:this.getNodeIndex(tagElm), data:getSetTagData(tagElm), event:e })

                if( _s.editTags === 1 || _s.editTags.clicks === 1 || _s.mode == 'select' )
                    this.events.callbacks.onDoubleClickScope.call(this, e)

                // the text of the value may have the focus already, and then no "focus" event opens the list
                if( _s.mode == 'select' && _s.dropdown.enabled === 0 && !this.state.dropdown.visible )
                    this.dropdown.show('')

                return
            }

            // when clicking on the input itself
            else if( e.target == this.DOM.input ){
                if( _s.mode == 'mix' ){
                    // firefox won't show caret if last element is a tag (and not a textNode),
                    // so an empty textnode should be added
                    this.fixFirefoxLastTagNoCaret()
                }

                if( timeDiffFocus > 500 || !_s.focusable ){
                    if( this.state.dropdown.visible )
                        this.dropdown.hide()
                    else if( _s.dropdown.enabled === 0 && _s.mode != 'mix' )
                        this.dropdown.show(this.value.length ? '' : undefined)
                    return
                }
            }

            if( _s.mode == 'select' && _s.dropdown.enabled === 0 && !this.state.dropdown.visible) {
                var selectedTag = this.getTagElms()[0]

                // an empty field has no value to edit: the click opens the list (#1437)
                selectedTag && this.events.callbacks.onDoubleClickScope.call(this, {...e, target: selectedTag})

                ;(!selectedTag || !_s.userInput) && this.dropdown.show()
            }
        },

        // special proccess is needed for pasted content in order to "clean" it
        onPaste(e){
            if( isForFieldInTag.call(this, e) ) return

            e.preventDefault()

            var tagsElems,
                _s = this.settings;

            if( !_s.userInput ){
                return false;
            }

            var clipboardData, pastedText;

            // in mix mode the tags are inside the input: "onEditTagPaste" has pasted into the tag being edited
            if( _s.readonly || this.state.editing?.input?.contains(e.target) ) return

            // Get pasted data via clipboard API
            clipboardData = e.clipboardData || window.clipboardData
            pastedText = clipboardData.getData('Text')

            // the caret for when the focus is elsewhere once "beforePaste" answers
            var range = getCaretRange(this.DOM.scope)

            _s.hooks.beforePaste(e, {tagify:this, pastedText, clipboardData})
                .then(result => {
                    if( result === undefined )
                        result = pastedText;

            if( result ){
                // when the focus has left the input, also for a tag being edited, placing the caret would take it back
                let hasFocus = this.DOM.scope.getRootNode().activeElement == this.DOM.input

                if( hasFocus )
                    range = getCaretRange(this.DOM.scope)

                if( !this.DOM.input.contains(range?.startContainer) )
                    range = undefined

                if( this.settings.mode == 'mix' ){
                    const refused = [] // the mentions beyond "maxTags"

                    range = range && getRangeBetweenTags.call(this, range)

                    // Auto-convert pasted pattern-prefixed text to tags if pasteAsTags is enabled
                    if( this.settings.pasteAsTags ){
                        const charBefore = range ? getCharBefore(range.startContainer, range.startOffset) : '',
                            // the selected tags. A readonly one stays
                            replacedIds = this.getTagElms()
                                .filter(elm => range?.intersectsNode(elm) && !getSetTagData(elm).readonly)
                                .map(elm => getSetTagData(elm).__tagId),
                            mentions = new Map(),
                            value = this.value

                        // the paste replaces them: they do not count against "maxTags", and are no duplicates (#1630)
                        this.value = value.filter(({__tagId}) => !replacedIds.includes(__tagId))

                        try {
                            // a fragment of text nodes and tag elements
                            result = this.parseMixTags(this.convertPastedTextToMixTags(result, charBefore, mentions), { skipDOM: true, mentions, refused })
                        }
                        catch(err){
                            this.value = value // "validate" or "transformTag" threw: nothing is pasted
                            throw err
                        }
                    }

                    if( range && !hasFocus ){
                        injectAtCaret(result, range)
                        fixCaretBetweenTags(this.getTagElms())
                        this.updateValueByDOMTags()
                        _s.keepInvalidTags && this.reCheckInvalidTags() // see the method `injectAtCaret()`
                        this.state.tag = null // the mention being typed before the paste
                    }
                    else {
                        this.injectAtCaret(result, range)
                        this.pendingUpdate = null // pasted text fires "change" on the blur, as typed text does
                        this.events.callbacks.onMixTagsInput.call(this, e);
                    }

                    // after the text is in: a listener may move the caret or change the tags
                    if( !_s.skipInvalid )
                        refused.forEach(data => this.trigger('invalid', { data, message: this.TEXTS.exceed }))
                }

                else {
                    let textNode = document.createTextNode(result)

                    if( range )
                        injectAtCaret(textNode, range)
                    else
                        this.DOM.input.append(textNode)

                    // the pasted text with the typed text around it
                    let fullText = this.input.raw.call(this)

                    if( this.settings.pasteAsTags ){
                        // a line break ends a tag, as a delimiter does: "addTags" then splits each line by the delimiters
                        var lines = fullText.split(/\r\n|\r|\n/),
                            clearInput = true,
                            skipInvalid = false,
                            // with "createInvalidTags: false", a refused pasted value goes back to the input, to be corrected
                            keepInvalidInput = true;

                        tagsElems = this.addTags(lines, clearInput, skipInvalid, keepInvalidInput)
                    }
                    else if( hasFocus ){
                        mergeTextNode(textNode, this.DOM.input)
                        this.state.inputText = fullText
                        this.postUpdate() // the field is not empty now
                        this.dropdown.show(fullText)
                    }
                    else
                        this.input.set.call(this, fullText)
                }
            }

                    this.trigger('paste', {event: e, pastedText, clipboardData, tagsElems})
                })
                .catch(err => err)
        },

        onDrop(e){
            e.preventDefault()
        },

        onEditTagInput( editableElm, e ){
            var _s = this.settings

            // with `enforceWhitelist` a select-mode value is never typed: text that reached it without a key the keydown handler
            // stopped (an Android keyboard, a cut, a drop) is undone (#880)
            if( _s.mode == 'select' && _s.enforceWhitelist ){
                editableElm.textContent = this.value[0]?.[_s.tagTextProp] || this.value[0]?.value || ''
                this.setRangeAtStartEnd(false, editableElm)
                return
            }

            editableElm.pendingPick = null // typing withdraws a suggestion that waits for the "suggestionClick" hook (#1740)

            var tagElm = editableElm.closest(this.settings.classNames.tagSelector),
                tagElmIdx = this.getNodeIndex(tagElm),
                tagData = getSetTagData(tagElm),
                textValue = this.input.normalize.call(this, editableElm),
                dataForChangedProp = {[this.settings.tagTextProp]: textValue, __tagId: tagData.__tagId}, // "__tagId" is needed so validation will skip current tag when checking for dups
                isValid = this.validateTag(dataForChangedProp), // the value could have been invalid in the first-place so make sure to re-validate it (via "addEmptyTag" method)
                hasChanged = this.editTagChangeDetected(extend(tagData, dataForChangedProp));

            // if the value is same as before-editing and the tag was valid before as well, ignore the  current "isValid" result, which is false-positive
            if( !hasChanged && editableElm.originalIsValid === true )
                isValid = true

            toggleClasses.call(this, tagElm, this.settings.classNames.tagInvalid, isValid !== true)
            // it is still edited: with 'ring' for that and 'ring red' for a refused text, `ring` went with `red`
            toggleClasses.call(this, tagElm, this.settings.classNames.tagEditing, true)
            tagData.__isValid = isValid

            tagElm.title = isValid === true
                ? tagData.title || tagData.value
                : isValid // change the tag's title to indicate why is the tag invalid (if it's so)

            // show dropdown if typed text is equal or more than the "enabled" dropdown setting
            if( textValue.length >= this.settings.dropdown.enabled ){
                // this check is needed apparently because doing browser "undo" will fire
                //  "onEditTagInput" but "this.state.editing" will be "false"
                if( this.state.editing )
                    this.state.editing.value = textValue
                this.dropdown.show(textValue)
            }

            this.trigger("edit:input", {
                tag  : tagElm,
                index: tagElmIdx,
                data : extend({}, this.value[tagElmIdx], {newValue:textValue}),
                event: e
            })
        },

        onEditTagPaste( tagElm, e ){
            // Get pasted data via clipboard API
            var clipboardData = e.clipboardData || window.clipboardData,
                pastedText = clipboardData.getData('Text');

            e.preventDefault()

            // nothing is pasted into a select-mode value with `enforceWhitelist` (#880)
            if( this.settings.mode == 'select' && this.settings.enforceWhitelist ) return

            tagElm.pendingPick = null // as typing does, see "onEditTagInput"
            mergeTextNode(injectAtCaret(pastedText, getCaretRange(this.DOM.scope)), tagElm)
        },

        onEditTagClick( tagElm, e) {
            this.events.callbacks.onClickScope.call(this, e)
        },

        onEditTagFocus( tagElm ){
            this.state.editing = {
                scope: tagElm,
                input: this.getTagTextNode(tagElm)
            }
        },

        // If the tag itself is a web component, and the user goes from its text to a field in its shadow root, only a listener inside that shadow
        // root is told the field. "onEditTagBlur", which gets the same event next, is told only that the tag gets the focus (#1771)
        onShadowRootBlur(e){
            e.focusTarget = e.relatedTarget
        },

        onEditTagBlur( editableElm, e ){
            // if "relatedTarget" is the tag then do not continue as this should not be considered a "blur" event
            var _s = this.settings,
                focusTarget = e.focusTarget || e.relatedTarget, // the element the user goes on to
                isRelatedTargetNodeTag = isNodeTag.call(this, e.relatedTarget)

            // in "select-mode" when editing the tag's template to include more nodes other than the editable "span",
            // clicking those elements should not be considered a blur event
            if( this.settings.mode == 'select' && isRelatedTargetNodeTag && focusTarget.contains(e.target) ) {
                this.dropdown.hide()
                return
            }

            // if "ESC" key was pressed then the "editing" state should be `false` and if so, logic should not continue
            // because "ESC" reverts the edited tag back to how it was (replace the node) before editing
            if( !this.state.editing )
                return;

            // the end of the edit replaces the tag, and then "focusout" does not reach the field: what it does is done here (#1649).
            // Not after Enter, which moves the focus to no other element: Tab then goes on from the field
            if( e.relatedTarget && !this.DOM.scope.contains(e.relatedTarget) && !this.DOM.dropdown?.contains(e.relatedTarget) ){
                this.state.hasFocus = false
                this.dropdown.hide()
            }

            if( !this.state.hasFocus )
                this.toggleFocusClass()

            if( !e.isLate && !this.DOM.scope.contains(document.activeElement) ){
                this.trigger("blur", {})
            }

            // a suggestion was chosen, and the "suggestionClick" hook has yet to agree: it ends the edit (see "askSuggestionClick")
            if( editableElm.pendingPick ){
                _s.dropdown.closeOnSelect && this.dropdown.hide()
                return
            }

            // one scenario is when selecting a suggestion from the dropdown, when editing, and by selecting it
            // the "onEditTagDone" is called directly, already replacing the tag, so the argument "editableElm"
            // node isn't in the DOM anynmore because it has been replaced.
            if( !this.DOM.scope.contains(editableElm) ) return;

            var tagElm       = editableElm.closest(_s.classNames.tagSelector),
                tagData      = getSetTagData(tagElm),
                textValue    = this.input.normalize.call(this, editableElm),
                dataForChangedProp = {[_s.tagTextProp]: textValue, __tagId: tagData.__tagId}, // "__tagId" is needed so validation will skip current tag when checking for dups
                originalData = this.getDataWithoutEdit(tagElm),
                typedData    = extend(tagData, dataForChangedProp, {[_s.tagTextProp]: this.trim(textValue)}), // compared as it would be saved: spaces around the text are no change
                // the text alone: what the app has set on the tag is kept either way
                hasChanged   = this.editTagChangeDetected({...typedData, ...omit(originalData, [_s.tagTextProp]), __originalData: originalData}),
                isValid      = this.validateTag(dataForChangedProp), // "__tagId" is needed so validation will skip current tag when checking for dups
                // a mouse press moves the focus at once. An older one is left over from a right-click, or a drag that ended outside
                isPressed    = e.isLate || new Date() - this.state.pressedAt < 100,
                // the other element the user went on to, which then keeps the focus (#1677). These do not count:
                // - this tag itself, or a part of the list: it goes away when the edit is saved. A field inside the tag stays (#1697),
                //   unless the tag was refused: the timer that takes it back would remove the corrected tag, if it kept its element
                // - a ×: it goes away with its tag. Not one in a shadow root, whose click only the web component handles
                // - the input of mix mode without a press: "Select All" selected the whole field, and the next key would replace it (#368)
                // - `<tags>` in mix and select mode: only normal mode hands the focus on to the input, unless `focusable` is off (see "onFocusBlur")
                focusMovedOn = focusTarget && (isAllowed(originalData) ? focusTarget != tagElm : !isAround(tagElm, focusTarget)) && !this.DOM.dropdown?.contains(focusTarget)
                    && !e.relatedTarget.matches(_s.classNames.tagXSelector)
                    && (_s.mode == 'mix' && focusTarget == this.DOM.input ? isPressed
                        : focusTarget != this.DOM.scope || (_s.focusable && _s.mode != 'mix' && _s.mode != 'select'))
                    && focusTarget,
                // the text is still that of a suggestion that was refused: it is checked again as that suggestion. As typed text it
                // would be saved with the `value` from before the edit: the name of one person with the id of another
                picked = editableElm.pickedSuggestion?.text === this.trim(textValue) && editableElm.pickedSuggestion.data,
                isTextValue,
                newTagData;

            if( !textValue ){
                // the tag gets its old text back, in a new element, so "focusout" does not reach the field. This does what it would do:
                // without it, ArrowDown on the page after Enter would open the list. A new tag keeps its element, and when a hook answered
                // late, "focusout" came long ago: the user may be typing in the input by now
                if( !tagElm.isNewTag && !e.isLate )
                    this.events.callbacks.onFocusBlur.call(this, {type: 'focusout', target: editableElm, relatedTarget: e.relatedTarget})

                this.onEditTagDone(tagElm, undefined, focusMovedOn)
                return
            }

            // if nothing changed revert back to how it was before editing, as Escape does: no edit event fires.
            // The tag of `addEmptyTag({ value: 'x' })` is not saved yet, so its given value is
            if( !hasChanged && !tagElm.isNewTag ){
                tagElm = this.revertEditedTag(tagElm, focusMovedOn)
                _s.a11y.focusableTags && !focusMovedOn?.isConnected && tagElm.focus()
                return
            }

            // With `tagTextProp` an edit changes the text and leaves the `value`, which may be an id. But a refused "foo" that the user typed
            // has "foo" as its `value` too, and would be refused for it whatever the new text is (#1709). The tag of `addEmptyTag()` has none
            isTextValue = originalData.value === '' || (!isAllowed(originalData) && originalData.value === (originalData.__textValue ?? originalData[_s.tagTextProp]))

            newTagData = picked ? {...picked} : extend(
                {},
                originalData,
                {
                    // the whitelist item with this text gives its `value`, or else the text is the `value`
                    ...(isTextValue && { value: this.getWhitelistItem(this.trim(textValue), _s.tagTextProp)?.value ?? this.trim(textValue) }),
                    [_s.tagTextProp]: this.trim(textValue),
                    __isValid: isValid
                }
            )

            // pass through optional transformer defined in settings
            _s.transformTag.call(this, newTagData, originalData)

            // for the next edit, if this one is refused: the `value` that came from the text, which may now be that of a whitelist item.
            // `false`: it did not come from the text, and stays
            if( !picked )
                newTagData.__textValue = isTextValue && newTagData.value

            this.events.callbacks.saveEditedTag.call(this, tagElm, newTagData, picked ? this.validateTag : this.validateEditedTag, focusMovedOn)
        },

        /**
         * Ends the edit of a tag with the text the user typed, or with the suggestion they picked, if it is allowed.
         * A refused one leaves the edit open, or ends it as `keepInvalidTags` says (see `editTags.keepInvalid` in the README)
         * @param {Node} tagElm
         * @param {Object} newTagData  after "transformTag"
         * @param {Function} validate  "validateEditedTag" for typed text. "validateTag" for a suggestion, as when it is picked for a new tag
         * @param {Element|false} focusMovedOn see "onEditTagDone"
         */
        saveEditedTag( tagElm, newTagData, validate, focusMovedOn ){
            var _s = this.settings,
                originalData = this.getDataWithoutEdit(tagElm),
                // need to know this because if "keepInvalidTags" setting is "true" and an invalid tag is edited as a valid one,
                // but the maximum number of tags have alreay been reached, so it should not allow saving the new valid value.
                // only if the tag was already counted before editing, ignore this check (see a few lines below)
                hasMaxTags = this.hasMaxTags(),
                isValid;

            // MUST re-validate after tag transformation
            // -- Scenarios: --
            // 1. max 3 tags allowd. there are 4 tags, one has invalid input and is edited to a valid one, and now should be marked as "not allowed" because limit of tags has reached
            // 2. max 3 tags allowed. there are 3 tags, one is edited, and so max-tags vaildation should be OK
            isValid = hasMaxTags && !this.getTagTextNode(tagElm).wasCounted ? hasMaxTags : validate.call(this, newTagData)
            newTagData.__isValid = isValid // the text alone was checked before

            if( isValid !== true ){
                // a select field shows the value it holds: the selected one comes back (#1624). Before the event, so that its
                // listeners find the field as it will be, and can remove the value or move the focus
                const isSelected = _s.mode == 'select' && isAllowed(originalData) && !tagElm.isNewTag

                if( isSelected ){
                    tagElm = this.replaceTag(tagElm, originalData, focusMovedOn)
                    this.dropdown.hide()
                }

                this.trigger("invalid", { data:newTagData, tag:tagElm, message:isValid })

                if( isSelected ) return

                // stay in edit-mode until corrected or reverted by presssing esc. Until then the data of the tag is what it was:
                // typing wrote the refused text into it, and the next change of another tag would save that
                if( _s.editTags.keepInvalid ){
                    // the next line merges: it cannot take the refused text out of a tag that lacked the property before the edit (#1700)
                    if( !(_s.tagTextProp in originalData) )
                        delete getSetTagData(tagElm)[_s.tagTextProp]

                    // read again: a listener of "invalid" may have set data
                    getSetTagData(tagElm, this.getDataWithoutEdit(tagElm))
                    // shown as refused, as while typing: a picked suggestion was not checked before (#1728)
                    toggleClasses.call(this, tagElm, _s.classNames.tagInvalid, true)
                    tagElm.title = isValid
                    this.updateValueByDOMTags()
                    return
                }

                if( _s.keepInvalidTags )
                    newTagData.__preInvalidData = validate == this.validateEditedTag // see "reCheckInvalidTags"
                else
                    // revert back if not specified to keep. A new tag has nothing to go back to, and is removed
                    newTagData = tagElm.isNewTag ? undefined : this.getDataWithoutEdit(tagElm)
            }

            // tagElm.classList.toggle(_s.classNames.tagInvalid, true)

            this.onEditTagDone(tagElm, newTagData, focusMovedOn)
        },

        onEditTagkeydown(e, tagElm){
            // ignore keys during IME composition
            if( this.state.composing )
                return

            this.trigger("edit:keydown", {event:e})

            // with `enforceWhitelist` a select-mode value is chosen, never typed: no key writes into it, and Backspace removes
            // it, as in the input (#880)
            var isEnforcedSelect = this.settings.mode == 'select' && this.settings.enforceWhitelist,
                changesText = (e.key.length == 1 && !e.ctrlKey && !e.metaKey) || e.key == 'Backspace' || e.key == 'Delete'

            if( isEnforcedSelect && changesText ){
                e.preventDefault()

                if( e.key == 'Backspace' || e.key == 'Delete' ){
                    // the list's own Backspace handler, on window, would remove the value a second time
                    e.stopPropagation()
                    this.state.editing = false
                    focusInputOnceRemoved.call(this, this.removeTags(tagElm))
                }

                return
            }

            switch( e.key ){
                case 'Esc' :
                case 'Escape' : {
                    this.state.editing = false
                    // only a tag that `addEmptyTag()` just made goes. Others may have no value either, or the number 0 (#1708)
                    var hasValueToRevertTo = !tagElm.isNewTag

                    if( hasValueToRevertTo )
                        this.revertEditedTag(tagElm)
                    else
                        tagElm.remove()

                    break
                }
                case 'Enter' :
                case 'Tab' : {
                    // in select mode Tab leaves the field, as from any other field, and its blur ends the edit. That blur replaces
                    // the tag before "focusout" reaches the field, so the list is closed here
                    if( e.key == 'Tab' && this.settings.mode == 'select' ){
                        this.dropdown.hide()
                        break
                    }

                    e.preventDefault()

                    var EDITED_TAG_BLUR_DELAY = 0,
                        target = e.target // in the timer, in a shadow root, "e.target" is the host, which Firefox does not blur (#1620)

                    // a setTimeout is used so when editing (in "select" mode) while the dropdown is shown and a suggestion is highlighted
                    // and ENTER key is pressed down - the `dropdown.hide` method won't be invoked immediately and unbind the dropdown's
                    // KEYDOWN "ENTER" before it has time to call the handler and select the suggestion.
                    setTimeout(() => target.blur(), EDITED_TAG_BLUR_DELAY)
                }
            }
        },

        onDoubleClickScope(e){
            var tagElm = e.target.closest(this.settings.classNames.tagSelector);

            if( !tagElm ) return

            var tagData = getSetTagData(tagElm),
                _s = this.settings,
                clickedElm = e.composedPath?.()[0] || e.target, // in a web component "e.target" is the component (#1758)
                isEditingTag,
                isReadyOnlyTag,
                isInOwnField;

            if( tagData?.editable === false ) return

            isEditingTag = hasClasses(tagElm, this.settings.classNames.tagEditing)
            isReadyOnlyTag = tagElm.hasAttribute('readonly')

            // a field of a custom template: the edit would take the focus from it to the text of the tag (#1697).
            // `closest`, because a click in a list box is on its <option>
            isInOwnField = !e.target.closest(_s.classNames.tagTextSelector) && (clickedElm.closest('input, textarea, select') || clickedElm.isContentEditable || e.target.isContentEditable)

            if( !_s.readonly && !isEditingTag && !isReadyOnlyTag && this.settings.editTags && _s.userInput && !isInOwnField ) {
                this.events.callbacks.onEditTagFocus.call(this, tagElm)
                this.editTag(tagElm)
            }

            this.toggleFocusClass(true)

            if( _s.mode != 'select' )
                this.trigger('dblclick', { tag:tagElm, index:this.getNodeIndex(tagElm), data:getSetTagData(tagElm) })
        },

        /**
         *
         * @param {Object} m an object representing the observed DOM changes
         */
        onInputDOMChange(m){
            // get the last child BEFORE processing mutations
            var lastInputChild = this.DOM.input.lastChild;

            // iterate all DOM mutation
            m.forEach(record => {
                // only the ADDED nodes
                record.addedNodes.forEach(addedNode => {
                    // fix chrome's placing '<div><br></div>' everytime ENTER key is pressed, and replace with just `<br'
                    if( addedNode.outerHTML == '<div><br></div>' ){
                        addedNode.replaceWith(document.createElement('br'))
                    }

                    // if the added element is a div containing a tag within it (chrome does this when pressing ENTER before a tag)
                    else if( addedNode.nodeType == 1 && addedNode.querySelector(this.settings.classNames.tagSelector) ){
                        let newlineText = document.createTextNode('')

                        // left by an insert at the start of a text
                        if( addedNode.previousSibling?.nodeValue === '' )
                            addedNode.previousSibling.remove()

                        if( addedNode.childNodes[0].nodeType == 3 && addedNode.previousSibling && addedNode.previousSibling.nodeName != 'BR' )
                            newlineText  = document.createTextNode('\n')

                        // unwrap the useless div
                        // chrome adds a BR at the end which should be removed
                        addedNode.lastChild.nodeName == 'BR' && addedNode.lastChild.remove()
                        addedNode.replaceWith(newlineText, ...addedNode.childNodes)
                        placeCaretAfterNode(newlineText)
                    }

                    // if this is a tag
                    else if( isNodeTag.call(this, addedNode) ){
                        if( addedNode.previousSibling?.nodeType == 3 && !addedNode.previousSibling.textContent )
                            addedNode.previousSibling.remove()

                        // and it is the first node in a new line
                        if( addedNode.previousSibling && addedNode.previousSibling.nodeName == 'BR' ){
                            // allows placing the caret just before the tag, when the tag is the first node in that line
                            addedNode.previousSibling.replaceWith('\n' + ZERO_WIDTH_CHAR)

                            let nextNode = addedNode.nextSibling, anythingAfterNode = '';

                            while (nextNode) {
                                anythingAfterNode += nextNode.textContent
                                nextNode = nextNode.nextSibling;
                            }

                            // when hitting ENTER for new line just before an existing tag, but skip below logic when a tag has been addded.
                            // Not when the user left the field, which ended the edit of this tag: the caret would take the focus back (#1677)
                            this.state.hasFocus && anythingAfterNode.trim() && placeCaretAfterNode(addedNode.previousSibling)
                        }

                        // it is the first node, or comes after another tag or a "\n"
                        else
                            fixCaretBetweenTags([addedNode])
                    }
                })

                record.removedNodes.forEach(removedNode => {
                    // an edit of a tag ended, maybe without a change of the text: the browser's undo steps belong to the old element
                    if( removedNode.__tagifyReplacedBy )
                        this.state.history.redos = this.state.history.typed = 0
                })
            })

            // get the last child only after the above DOM modifications
            // check these scenarios:
            // 1. after a single line, press ENTER once - should add only 1 BR
            // 2. presss ENTER right before a tag
            // 3. press enter within a text node before a tag


            if( lastInputChild && lastInputChild.nodeValue == '' )
                lastInputChild.remove()

            // make sure the last element is always a BR
            if( !lastInputChild || lastInputChild.nodeName != 'BR' ){
                // Chromium and WebKit take the <br> away when text is typed right before it. The same one goes back: their undo only
                // moves it then, while a new one would stay beside it as an extra line break. So it is no change that undo has to
                // stop at (see onBeforeInput) (#1731)
                const removedBr = m.flatMap(record => [...record.removedNodes]).findLast(node => node.nodeName == 'BR' && !node.parentNode)

                if( removedBr )
                    this.state.history.edited += '\nBR:'

                this.DOM.input.appendChild(removedBr || document.createElement('br'))
            }

            noteContent.call(this)
        },
    }
}

