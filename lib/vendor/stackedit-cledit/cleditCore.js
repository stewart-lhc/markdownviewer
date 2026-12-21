import { commonTextEdges } from '../../markdown/text-change';
import DiffMatchPatch from 'googlediff';

function cledit(contentElt, scrollEltOpt, isMarkdown = false) {
  const scrollElt = scrollEltOpt || contentElt;
  const editor = {
    $contentElt: contentElt,
    $scrollElt: scrollElt,
    $keystrokes: [],
    $markers: {},
  };
  cledit.Utils.createEventHooks(editor);
  const { debounce } = cledit.Utils;

  contentElt.setAttribute('tabindex', '0'); // To have focus even when disabled
  // Markdown editing never accepts formatted input. Keep native text and
  // selection handling where available, including during React commits.
  let editableMode = 'true';
  if (isMarkdown) {
    contentElt.setAttribute('contenteditable', 'plaintext-only');
    if (contentElt.contentEditable === 'plaintext-only') {
      editableMode = 'plaintext-only';
    } else {
      contentElt.setAttribute('contenteditable', 'true');
    }
  }
  editor.toggleEditable = (isEditable) => {
    const enabled = isEditable == null ? contentElt.contentEditable !== editableMode : isEditable;
    contentElt.contentEditable = enabled ? editableMode : 'false';
  };
  editor.toggleEditable(true);

  function normalizeLineEndings(text) {
    return text.replace(/\r[\n\u0085]?|[\u2424\u2028\u0085]/g, '\n');
  }

  function readDomTextContent() {
    // Markdown-it sanitization (Mac/DOS to Unix)
    let textContent = normalizeLineEndings(contentElt.textContent);
    if (textContent.slice(-1) !== '\n') {
      textContent += '\n';
    }
    return textContent;
  }

  let cachedTextContent = readDomTextContent();

  function getTextContent() {
    return cachedTextContent;
  }

  let lastTextContent = cachedTextContent;
  const highlighter = new cledit.Highlighter(editor);

  /* eslint-disable new-cap */
  const diffMatchPatch = new DiffMatchPatch();
  /* eslint-enable new-cap */
  const selectionMgr = new cledit.SelectionMgr(editor);

  function computeFastDiffs(oldText, newText) {
    if (oldText === newText) {
      return [];
    }

    const oldLen = oldText.length;
    const newLen = newText.length;
    const { prefix: prefixLen, suffix: suffixLen } = commonTextEdges(oldText, newText);

    const oldMid = oldText.slice(prefixLen, oldLen - suffixLen);
    const newMid = newText.slice(prefixLen, newLen - suffixLen);

    if (!oldMid || !newMid) {
      const diffs = [];
      if (prefixLen > 0) {
        diffs.push([0, oldText.slice(0, prefixLen)]);
      }
      if (oldMid) {
        diffs.push([-1, oldMid]);
      }
      if (newMid) {
        diffs.push([1, newMid]);
      }
      if (suffixLen > 0) {
        diffs.push([0, oldText.slice(oldLen - suffixLen)]);
      }
      return diffs;
    }

    const midDiffs = (oldMid.length <= 4096 && newMid.length <= 4096)
      ? diffMatchPatch.diff_main(oldMid, newMid)
      : [[-1, oldMid], [1, newMid]];

    const diffs = [];
    if (prefixLen > 0) {
      diffs.push([0, oldText.slice(0, prefixLen)]);
    }
    for (let i = 0; i < midDiffs.length; i += 1) {
      const part = midDiffs[i];
      if (part[1]) {
        diffs.push(part);
      }
    }
    if (suffixLen > 0) {
      diffs.push([0, oldText.slice(oldLen - suffixLen)]);
    }
    return diffs;
  }

  function adjustCursorPosition(force) {
    selectionMgr.saveSelectionState(true, true, force);
  }

  function replaceContent(selectionStart, selectionEnd, replacement) {
    const min = Math.min(selectionStart, selectionEnd);
    const max = Math.max(selectionStart, selectionEnd);
    const range = selectionMgr.createRange(min, max);
    const rangeText = `${range}`;
    // Range can contain a br element, which is not taken into account in rangeText
    if (rangeText.length === max - min && rangeText === replacement) {
      return null;
    }
    undoMgr.captureSelection();
    // The selection may be restored before the MutationObserver runs. At
    // either edge of the edit, the cached section length is already stale.
    // Interior sections are deleted by Range.deleteContents().
    function invalidateSection(node) {
      while (node && node !== contentElt) {
        if (node.section) {
          node.section.forceHighlighting = true;
          return;
        }
        node = node.parentNode;
      }
    }
    invalidateSection(range.startContainer);
    invalidateSection(range.endContainer);
    range.deleteContents();
    range.insertNode(document.createTextNode(replacement));
    const normalizedReplacement = normalizeLineEndings(replacement);
    let nextCached = cachedTextContent.slice(0, min)
      + normalizedReplacement
      + cachedTextContent.slice(max);
    if (nextCached.slice(-1) !== '\n') {
      nextCached += '\n';
    }
    cachedTextContent = nextCached;
    return range;
  }

  let ignoreUndo = false;
  let noContentFix = false;

  function setContent(value, noUndo, maxStartOffsetOpt) {
    const textContent = getTextContent();
    const maxStartOffset = maxStartOffsetOpt != null && maxStartOffsetOpt < textContent.length
      ? maxStartOffsetOpt
      : textContent.length - 1;
    const startOffset = Math.min(
      diffMatchPatch.diff_commonPrefix(textContent, value),
      maxStartOffset,
    );
    const endOffset = Math.min(
      diffMatchPatch.diff_commonSuffix(textContent, value),
      textContent.length - startOffset,
      value.length - startOffset,
    );
    const replacement = value.substring(startOffset, value.length - endOffset);
    const range = replaceContent(startOffset, textContent.length - endOffset, replacement);
    if (range) {
      ignoreUndo = noUndo;
      noContentFix = true;
    }
    return {
      start: startOffset,
      end: value.length - endOffset,
      range,
    };
  }

  const undoMgr = new cledit.UndoMgr(editor);

  function replace(selectionStart, selectionEnd, replacement) {
    undoMgr.setDefaultMode('single');
    replaceContent(selectionStart, selectionEnd, replacement);
    const startOffset = Math.min(selectionStart, selectionEnd);
    const endOffset = startOffset + replacement.length;
    selectionMgr.setSelectionStartEnd(endOffset, endOffset);
    selectionMgr.updateCursorCoordinates(true);
  }

  function replaceAll(search, replacement, startOffset = 0) {
    undoMgr.setDefaultMode('single');
    const text = getTextContent();
    const subtext = text.slice(startOffset);
    const value = subtext.replace(search, replacement);
    if (value !== subtext) {
      const offset = editor.setContent(text.slice(0, startOffset) + value);
      selectionMgr.setSelectionStartEnd(offset.end, offset.end);
      selectionMgr.updateCursorCoordinates(true);
    }
  }

  function focus() {
    selectionMgr.restoreSelection();
    contentElt.focus();
  }

  function addMarker(marker) {
    editor.$markers[marker.id] = marker;
  }

  function removeMarker(marker) {
    delete editor.$markers[marker.id];
  }

  const triggerSpellCheck = debounce(() => {
    if (contentElt.spellcheck === false || contentElt.getAttribute('spellcheck') === 'false') {
      return;
    }
    // Hack for Chrome to trigger the spell checker
    const selection = window.getSelection();
    if (selectionMgr.hasFocus()
      && !highlighter.isComposing
      && selectionMgr.selectionStart === selectionMgr.selectionEnd
      && selection.modify
    ) {
      if (selectionMgr.selectionStart) {
        selection.modify('move', 'backward', 'character');
        selection.modify('move', 'forward', 'character');
      } else {
        selection.modify('move', 'forward', 'character');
        selection.modify('move', 'backward', 'character');
      }
    }
  }, 250);

  function readIncrementalTextContent(modifiedSections, forceFullDomRead) {
    if (forceFullDomRead) {
      return readDomTextContent();
    }

    const dirtySet = new Set(modifiedSections);
    const seenSections = new Set();
    const parts = [];
    let child = contentElt.firstChild;
    while (child) {
      const sec = child.section;
      if (
        sec
        && sec.elt === child
        && !sec.forceHighlighting
        && !dirtySet.has(sec)
        && !seenSections.has(sec)
      ) {
        seenSections.add(sec);
        parts.push(sec.text);
      } else if (child !== highlighter.trailingNode || child.firstChild) {
        parts.push(child.textContent);
      }
      child = child.nextSibling;
    }

    let textContent = normalizeLineEndings(parts.join(''));
    if (textContent.slice(-1) !== '\n') {
      textContent += '\n';
    }
    return textContent;
  }

  let watcher;
  let skipSaveSelection;
  function checkContentChange(mutations) {
    const removedSections = [];
    const modifiedSections = [];
    let forceFullDomCheck = false;
    let textOnly = false;

    watcher.noWatch(() => {
      function markModifiedSection(node) {
        let currentNode = node;
        while (currentNode && currentNode !== contentElt) {
          if (currentNode.section) {
            const array = currentNode.parentNode ? modifiedSections : removedSections;
            if (array.indexOf(currentNode.section) === -1) {
              array.push(currentNode.section);
            }
            return;
          }
          currentNode = currentNode.parentNode;
        }
      }

      if (mutations && mutations.length > 0) {
        mutations.cl_each((mutation) => {
          markModifiedSection(mutation.target);
          mutation.addedNodes.cl_each(markModifiedSection);
          mutation.removedNodes.cl_each(markModifiedSection);
        });
      } else {
        // Handle mutations.length === 0 (e.g. compositionend or programmatic re-check)
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          if (selection.anchorNode && contentElt.contains(selection.anchorNode)) {
            markModifiedSection(selection.anchorNode);
          }
          if (selection.focusNode && contentElt.contains(selection.focusNode)) {
            markModifiedSection(selection.focusNode);
          }
        }
        let hasForceHighlighted = false;
        let child = contentElt.firstChild;
        while (child) {
          if (child.section && child.section.forceHighlighting) {
            hasForceHighlighted = true;
            break;
          }
          child = child.nextSibling;
        }
        if (!modifiedSections.length && !hasForceHighlighted) {
          forceFullDomCheck = true;
        }
      }

      // Plain typing already has the correct line-break nodes. Rewriting
      // them would force a section replacement and a browser selection reset.
      textOnly = mutations && mutations.length > 0
        && mutations.every(mutation => mutation.type === 'characterData'
          && !mutation.target.parentElement?.closest('.lf'))
        && modifiedSections.length === 1
        && modifiedSections[0].elt.textContent.endsWith('\n');
      highlighter.fixContent(modifiedSections, removedSections, noContentFix || textOnly);
      noContentFix = false;
    });

    const localEdit = textOnly && highlighter.tryEditSection(modifiedSections[0], lastTextContent);
    const newTextContent = localEdit ? localEdit.content : readIncrementalTextContent(modifiedSections, forceFullDomCheck);
    // The caret is already in the new DOM. Comparing its offset with the old
    // length would treat typing at the end as moving past the terminal LF.
    cachedTextContent = newTextContent;
    if (!skipSaveSelection) {
      selectionMgr.saveSelectionState();
    }
    skipSaveSelection = false;

    const diffs = computeFastDiffs(lastTextContent, newTextContent);
    editor.$markers.cl_each((marker) => {
      marker.adjustOffset(diffs);
    });

    const sectionList = localEdit ? localEdit.sections : highlighter.parseSections(newTextContent, false, forceFullDomCheck);
    editor.$trigger('contentChanged', newTextContent, diffs, sectionList);
    undoMgr.record(lastTextContent, newTextContent, diffs, ignoreUndo);
    ignoreUndo = false;
    lastTextContent = newTextContent;
    if (contentElt.spellcheck !== false && contentElt.getAttribute('spellcheck') !== 'false') {
      triggerSpellCheck();
    }
  }

  // Detect editor changes
  watcher = new cledit.Watcher(editor, checkContentChange);
  watcher.startWatching();

  contentElt.addEventListener('beforeinput', (event) => {
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      if (event.cancelable) {
        event.preventDefault();
        if (event.inputType === 'historyUndo') undoMgr.undo();
        else undoMgr.redo();
      }
      return;
    }
    selectionMgr.saveSelectionState();
    undoMgr.captureSelection();
  });

  function setSelection(start, end) {
    selectionMgr.setSelectionStartEnd(start, end == null ? start : end);
    selectionMgr.updateCursorCoordinates();
  }

  function keydownHandler(handler) {
    return (evt) => {
      if (
        evt.which !== 17 && // Ctrl
        evt.which !== 91 && // Cmd
        evt.which !== 18 && // Alt
        evt.which !== 16 // Shift
      ) {
        handler(evt);
      }
    };
  }

  const scrollNavigationKeys = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'PageUp',
    'PageDown',
    'Home',
    'End',
  ]);

  function isScrollNavigationKey(evt) {
    return !evt.altKey && !evt.ctrlKey && !evt.metaKey && scrollNavigationKeys.has(evt.key);
  }

  let windowKeydownListener;
  let windowMouseListener;
  let windowResizeListener;
  function tryDestroy() {
    if (document.contains(contentElt)) {
      return false;
    }
    watcher.stopWatching();
    window.removeEventListener('keydown', windowKeydownListener);
    window.removeEventListener('mousedown', windowMouseListener);
    window.removeEventListener('mouseup', windowMouseListener);
    window.removeEventListener('resize', windowResizeListener);
    editor.$trigger('destroy');
    return true;
  }

  // In case of Ctrl/Cmd+A outside the editor element
  windowKeydownListener = (evt) => {
    if (!tryDestroy()) {
      if (evt.target && evt.target.nodeType && contentElt.contains(evt.target)) {
        return;
      }

      keydownHandler(() => {
        adjustCursorPosition();
      })(evt);
    }
  };
  window.addEventListener('keydown', windowKeydownListener);

  // Mouseup can happen outside the editor element
  windowMouseListener = () => {
    if (!tryDestroy()) {
      selectionMgr.saveSelectionState(true, false);
    }
  };
  window.addEventListener('mousedown', windowMouseListener);
  window.addEventListener('mouseup', windowMouseListener);

  // Resize provokes cursor coordinate changes
  windowResizeListener = () => {
    if (!tryDestroy()) {
      selectionMgr.updateCursorCoordinates();
    }
  };
  window.addEventListener('resize', windowResizeListener);

  // Provokes selection changes and does not fire mouseup event on Chrome/OSX
  contentElt.addEventListener(
    'contextmenu',
    selectionMgr.saveSelectionState.cl_bind(selectionMgr, true, false),
  );

  contentElt.addEventListener('keydown', keydownHandler((evt) => {
    selectionMgr.saveSelectionState();

    // Perform keystroke
    let contentChanging = false;
    const textContent = getTextContent();
    let min = Math.min(selectionMgr.selectionStart, selectionMgr.selectionEnd);
    let max = Math.max(selectionMgr.selectionStart, selectionMgr.selectionEnd);
    const state = {
      before: textContent.slice(0, min),
      after: textContent.slice(max),
      selection: textContent.slice(min, max),
      isBackwardSelection: selectionMgr.selectionStart > selectionMgr.selectionEnd,
    };
    editor.$keystrokes.cl_some((keystroke) => {
      if (!keystroke.handler(evt, state, editor)) {
        return false;
      }
      const newContent = state.before + state.selection + state.after;
      if (newContent !== getTextContent()) {
        editor.setContent(newContent, false, min);
        contentChanging = true;
        skipSaveSelection = true;
        highlighter.cancelComposition = true;
      }
      min = state.before.length;
      max = min + state.selection.length;
      selectionMgr.setSelectionStartEnd(
        state.isBackwardSelection ? max : min,
        state.isBackwardSelection ? min : max,
        !contentChanging, // Expect a restore selection on mutation event
      );
      return true;
    });

    if (!contentChanging) {
      if (isScrollNavigationKey(evt)) {
        selectionMgr.saveSelectionState(true, false);
      } else {
        // Optimization to avoid saving selection
        adjustCursorPosition();
      }
    }
  }));

  contentElt.addEventListener('compositionstart', () => {
    highlighter.isComposing += 1;
  });

  contentElt.addEventListener('compositionend', () => {
    setTimeout(() => {
      if (highlighter.isComposing) {
        highlighter.isComposing -= 1;
        if (!highlighter.isComposing) {
          checkContentChange([]);
        }
      }
    }, 1);
  });

  if (isMarkdown) {
    contentElt.addEventListener('copy', (evt) => {
      if (evt.clipboardData) {
        selectionMgr.saveSelectionState();
        evt.clipboardData.setData('text/plain', selectionMgr.getSelectedText());
        evt.preventDefault();
      }
    });

    contentElt.addEventListener('cut', (evt) => {
      if (evt.clipboardData) {
        selectionMgr.saveSelectionState();
        evt.clipboardData.setData('text/plain', selectionMgr.getSelectedText());
        evt.preventDefault();
        replace(selectionMgr.selectionStart, selectionMgr.selectionEnd, '');
      } else {
        undoMgr.setCurrentMode('single');
      }
      adjustCursorPosition();
    });
  }

  contentElt.addEventListener('paste', (evt) => {
    selectionMgr.saveSelectionState();
    undoMgr.setCurrentMode('single');
    evt.preventDefault();
    let data;
    let { clipboardData } = evt;
    if (clipboardData) {
      data = clipboardData.getData('text/plain');
    } else {
      ({ clipboardData } = window.clipboardData);
      data = clipboardData && clipboardData.getData('Text');
    }
    if (!data) {
      return;
    }
    replace(selectionMgr.selectionStart, selectionMgr.selectionEnd, data);
    adjustCursorPosition();
  });

  contentElt.addEventListener('focus', () => {
    editor.$trigger('focus');
  });

  contentElt.addEventListener('blur', () => {
    editor.$trigger('blur');
  });

  function addKeystroke(keystroke) {
    const keystrokes = Array.isArray(keystroke) ? keystroke : [keystroke];
    editor.$keystrokes = editor.$keystrokes
      .concat(keystrokes)
      .sort((keystroke1, keystroke2) => keystroke1.priority - keystroke2.priority);
  }
  addKeystroke(cledit.defaultKeystrokes);

  editor.selectionMgr = selectionMgr;
  editor.undoMgr = undoMgr;
  editor.highlighter = highlighter;
  editor.watcher = watcher;
  editor.adjustCursorPosition = adjustCursorPosition;
  editor.setContent = setContent;
  editor.replace = replace;
  editor.replaceAll = replaceAll;
  editor.getContent = getTextContent;
  editor.focus = focus;
  editor.setSelection = setSelection;
  editor.addKeystroke = addKeystroke;
  editor.addMarker = addMarker;
  editor.removeMarker = removeMarker;

  editor.init = (opts = {}) => {
    const options = ({
      getCursorFocusRatio() {
        return 0.1;
      },
      sectionHighlighter(section) {
        return section.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\u00a0/g, ' ');
      },
      sectionDelimiter: '',
    }).cl_extend(opts);
    editor.options = options;

    if (options.content !== undefined) {
      lastTextContent = normalizeLineEndings(options.content.toString());
      if (lastTextContent.slice(-1) !== '\n') {
        lastTextContent += '\n';
      }
      cachedTextContent = lastTextContent;
    } else {
      cachedTextContent = readDomTextContent();
      lastTextContent = cachedTextContent;
    }

    const sectionList = highlighter.parseSections(lastTextContent, true);
    editor.$trigger('contentChanged', lastTextContent, [0, lastTextContent], sectionList);
    if (options.selectionStart !== undefined && options.selectionEnd !== undefined) {
      editor.setSelection(options.selectionStart, options.selectionEnd);
    } else {
      selectionMgr.saveSelectionState();
    }
    undoMgr.init(options);

    if (options.scrollTop !== undefined) {
      scrollElt.scrollTop = options.scrollTop;
    }
  };

  return editor;
}

export default cledit;
