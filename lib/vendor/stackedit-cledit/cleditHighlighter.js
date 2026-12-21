import cledit from './cleditCore';

const styleElts = [];

function createStyleSheet(document) {
  const styleElt = document.createElement('style');
  styleElt.type = 'text/css';
  styleElt.innerHTML = '.cledit-section * { display: inline; }';
  document.head.appendChild(styleElt);
  styleElts.push(styleElt);
}

function Highlighter(editor) {
  cledit.Utils.createEventHooks(this);

  if (!styleElts.cl_some(styleElt => document.head.contains(styleElt))) {
    createStyleSheet(document);
  }

  const contentElt = editor.$contentElt;
  this.isComposing = 0;

  let sectionList = [];
  let parsedContent;
  let insertBeforeSection;
  const useBr = cledit.Utils.isWebkit;
  const nativeLineBreaks = contentElt.contentEditable === 'plaintext-only';
  const trailingNodeTag = 'div';
  const hiddenLfInnerHtml = '<br><span class="hd-lf" style="display: none">\n</span>';

  const lfHtml = `<span class="lf">${useBr ? hiddenLfInnerHtml : '\n'}</span>`;

  this.fixContent = (modifiedSections, removedSections, noContentFix) => {
    modifiedSections.cl_each((section) => {
      section.forceHighlighting = true;
      // Native line breaks are already text. Chrome may leave a placeholder
      // <br> in an emptied section after replacing a multi-block selection.
      // Converting that placeholder to text would insert a spurious newline.
      if (!noContentFix && !nativeLineBreaks) {
        if (useBr) {
          section.elt.getElementsByClassName('hd-lf')
            .cl_each(lfElt => lfElt.parentNode.removeChild(lfElt));
          section.elt.getElementsByTagName('br')
            .cl_each(brElt => brElt.parentNode.replaceChild(document.createTextNode('\n'), brElt));
        }
        if (section.elt.textContent.slice(-1) !== '\n') {
          section.elt.appendChild(document.createTextNode('\n'));
        }
      }
    });
  };

  this.addTrailingNode = () => {
    this.trailingNode = document.createElement(trailingNodeTag);
    contentElt.appendChild(this.trailingNode);
  };

  class Section {
    constructor(text) {
      this.text = text.text === undefined ? text : text.text;
      this.data = text.data;
    }
    setElement(elt) {
      this.elt = elt;
      elt.section = this;
    }
  }

  const highlight = (section) => {
    const html = editor.options.sectionHighlighter(section);
    const sectionElt = document.createElement('div');
    sectionElt.className = 'cledit-section';
    // pre-wrap displays literal newlines. The legacy rich editing fallback
    // still needs a marker for each break so caret offsets survive a rewrite.
    sectionElt.innerHTML = nativeLineBreaks ? html : html.replace(/\n/g, lfHtml);
    section.setElement(sectionElt);
    this.$trigger('sectionHighlighted', section);
  };

  // Only a single text-node mutation on the last fully parsed tree qualifies.
  // Verify tokenization as well as block boundaries before reusing the DOM.
  this.tryEditSection = (section, previous) => {
    if (this.isComposing || this.cancelComposition || parsedContent !== previous
      || !editor.options.canEditSectionInPlace || section.elt.parentNode !== contentElt
      || section.elt.section !== section || contentElt.childNodes.length !== sectionList.length + 1) {
      return null;
    }
    const text = section.elt.textContent;
    if (!editor.options.canEditSectionInPlace(section.text, text)) return null;

    const index = sectionList.indexOf(section);
    if (index < 0) return null;
    const next = new Section(text);
    highlight(next);
    if (!section.elt.isEqualNode(next.elt)) return null;

    let offset = 0;
    for (let i = 0; i < index; i += 1) offset += sectionList[i].text.length;
    parsedContent = previous.slice(0, offset) + text + previous.slice(offset + section.text.length);
    next.setElement(section.elt);
    sectionList[index] = next;
    return { content: parsedContent, sections: sectionList };
  };

  this.parseSections = (content, isInit, forceVerifyDom = false) => {
    if (this.isComposing && !this.cancelComposition) {
      parsedContent = undefined;
      return sectionList;
    }

    this.cancelComposition = false;
    parsedContent = content;
    const newSectionList = (editor.options.sectionParser
      ? editor.options.sectionParser(content)
      : [content])
      .cl_map(sectionText => new Section(sectionText));

    let modifiedSections = [];
    let sectionsToRemove = [];
    insertBeforeSection = undefined;

    if (isInit) {
      // Render everything if isInit
      sectionsToRemove = sectionList;
      sectionList = newSectionList;
      modifiedSections = newSectionList;
    } else {
      const oldLen = sectionList.length;
      const newLen = newSectionList.length;

      // Find modified section starting from top
      let leftIndex = 0;
      while (leftIndex < oldLen && leftIndex < newLen) {
        const section = sectionList[leftIndex];
        const newSection = newSectionList[leftIndex];
        if (
          section.forceHighlighting
          // Check text modification
          || section.text !== newSection.text
          // Check that section has not been detached or moved
          || section.elt.parentNode !== contentElt
          || section.elt.section !== section
          // Only inspect DOM textContent across untouched sections when explicitly requested
          || (forceVerifyDom && section.elt.textContent !== newSection.text)
        ) {
          break;
        }
        leftIndex += 1;
      }

      // Find modified section starting from bottom
      let rightCount = 0;
      const maxRightCount = Math.min(oldLen - leftIndex, newLen - leftIndex);
      while (rightCount < maxRightCount) {
        const section = sectionList[oldLen - 1 - rightCount];
        const newSection = newSectionList[newLen - 1 - rightCount];
        if (
          section.forceHighlighting
          // Check modified
          || section.text !== newSection.text
          // Check that section has not been detached or moved
          || section.elt.parentNode !== contentElt
          || section.elt.section !== section
          // Only inspect DOM textContent across untouched sections when explicitly requested
          || (forceVerifyDom && section.elt.textContent !== newSection.text)
        ) {
          break;
        }
        rightCount += 1;
      }

      const leftSections = sectionList.slice(0, leftIndex);
      modifiedSections = newSectionList.slice(leftIndex, newLen - rightCount);
      const rightSections = sectionList.slice(oldLen - rightCount);
      [insertBeforeSection] = rightSections;
      sectionsToRemove = sectionList.slice(leftIndex, oldLen - rightCount);
      sectionList = leftSections.concat(modifiedSections, rightSections);
    }

    const newSectionEltList = document.createDocumentFragment();
    modifiedSections.cl_each((section) => {
      section.forceHighlighting = false;
      highlight(section);
      newSectionEltList.appendChild(section.elt);
    });
    // A character edit usually leaves the token tree exactly as the browser
    // already painted it. Keep the focused text node, caret and native IME.
    if (!isInit && !forceVerifyDom && modifiedSections.length === 1 && sectionsToRemove.length === 1) {
      const previous = sectionsToRemove[0];
      const next = modifiedSections[0];
      if (previous.forceHighlighting && previous.elt.parentNode === contentElt
        && previous.elt.section === previous && previous.elt.isEqualNode(next.elt)
        && contentElt.childNodes.length === sectionList.length + 1
        && previous.elt.nextSibling === (insertBeforeSection?.elt || this.trailingNode)) {
        next.setElement(previous.elt);
        return sectionList;
      }
    }
    editor.watcher.noWatch(() => {
      if (isInit) {
        contentElt.innerHTML = '';
        contentElt.appendChild(newSectionEltList);
        this.addTrailingNode();
        return;
      }

      // Remove outdated sections
      sectionsToRemove.cl_each((section) => {
        // section may be already removed
        if (section.elt.parentNode === contentElt) {
          contentElt.removeChild(section.elt);
        }
        // To detect sections that come back with built-in undo
        section.elt.section = undefined;
      });

      if (modifiedSections.length > 0) {
        if (insertBeforeSection !== undefined) {
          contentElt.insertBefore(newSectionEltList, insertBeforeSection.elt);
        } else if (this.trailingNode && this.trailingNode.parentNode === contentElt) {
          contentElt.insertBefore(newSectionEltList, this.trailingNode);
        } else {
          contentElt.appendChild(newSectionEltList);
        }
      }

      // Remove unauthorized nodes (text nodes outside of sections or
      // duplicated sections via copy/paste)
      let removedUnauthorized = false;
      let childNode = contentElt.firstChild;
      while (childNode) {
        const nextNode = childNode.nextSibling;
        if (!childNode.section && (childNode !== this.trailingNode || childNode.firstChild)) {
          contentElt.removeChild(childNode);
          if (childNode === this.trailingNode) {
            this.trailingNode = undefined;
          }
          removedUnauthorized = true;
        }
        childNode = nextNode;
      }
      if (!this.trailingNode || this.trailingNode.parentNode !== contentElt) {
        this.addTrailingNode();
      } else if (contentElt.lastChild !== this.trailingNode) {
        contentElt.appendChild(this.trailingNode);
      }

      if (modifiedSections.length > 0 || sectionsToRemove.length > 0 || removedUnauthorized) {
        this.$trigger('highlighted');

        if (editor.selectionMgr.hasFocus()) {
          editor.selectionMgr.restoreSelection();
          editor.selectionMgr.updateCursorCoordinates();
        }
      }
    });

    return sectionList;
  };
}

cledit.Highlighter = Highlighter;
