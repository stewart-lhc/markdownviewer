import cledit from './cleditCore';

// History belongs to one local document. An edit is an exact replacement,
// never a fuzzy patch that could match a different occurrence of the text.
function UndoMgr(editor) {
  cledit.Utils.createEventHooks(this);
  const undoStack = [];
  const redoStack = [];
  let mode;
  let before;
  let lastEditTime = 0;

  this.options = { undoStackMaxSize: 200, bufferStateUntilIdle: 1000 };
  this.init = (options) => {
    this.options.cl_extend(options || {});
  };
  this.setCurrentMode = (value) => { mode = value; };
  this.setDefaultMode = (value) => { mode = mode || value; };
  this.canUndo = () => undoStack.length > 0;
  this.canRedo = () => redoStack.length > 0;
  this.clear = () => {
    undoStack.length = 0;
    redoStack.length = 0;
    mode = undefined;
    before = undefined;
    lastEditTime = 0;
  };

  function selection() {
    const { selectionStart, selectionEnd } = editor.selectionMgr;
    return { start: selectionStart, end: selectionEnd };
  }

  this.captureSelection = () => { before = selection(); };
  this.record = (oldText, newText, diffs, ignored) => {
    const action = mode || 'typing';
    const prior = before;
    mode = undefined;
    before = undefined;
    if (ignored || !diffs.length) return;

    // Reuse the prefix and suffix already computed for the changed sections.
    const start = diffs[0][0] === 0 ? diffs[0][1].length : 0;
    const tail = diffs[diffs.length - 1];
    const suffix = tail[0] === 0 ? tail[1].length : 0;
    const removed = oldText.slice(start, oldText.length - suffix);
    const added = newText.slice(start, newText.length - suffix);
    const now = Date.now();
    let group = undoStack[undoStack.length - 1];
    const contiguous = prior && group && group.after.end === prior.start &&
      group.after.start === prior.start && prior.start === prior.end;

    if (action === 'single' || !contiguous || action !== group.mode ||
      now - lastEditTime >= this.options.bufferStateUntilIdle) {
      group = {
        mode: action,
        before: prior || { start, end: start + removed.length },
        edits: [],
      };
      undoStack.push(group);
      if (undoStack.length > this.options.undoStackMaxSize) undoStack.shift();
    }
    group.edits.push({ start, added, removed });
    group.after = selection();
    lastEditTime = now;
    redoStack.length = 0;
    this.$trigger('undoStateChange');
  };

  const restore = (from, to, forward) => {
    const group = from.pop();
    if (!group) return;
    let content = editor.getContent();
    const edits = forward ? group.edits : group.edits.slice().reverse();
    for (const { start, added, removed } of edits) {
      const expected = forward ? removed : added;
      const replacement = forward ? added : removed;
      // Never apply a stale history entry to unrelated document text.
      if (!content.startsWith(expected, start)) {
        this.clear();
        return;
      }
      content = content.slice(0, start) + replacement + content.slice(start + expected.length);
    }
    to.push(group);
    lastEditTime = 0;
    editor.setContent(content, true);
    const { start, end } = forward ? group.after : group.before;
    editor.selectionMgr.setSelectionStartEnd(start, end);
    editor.selectionMgr.updateCursorCoordinates(true);
    this.$trigger('undoStateChange');
  };

  this.undo = () => restore(undoStack, redoStack, false);
  this.redo = () => restore(redoStack, undoStack, true);
}

cledit.UndoMgr = UndoMgr;
