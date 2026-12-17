const vscode = require('vscode');

/**
 * @typedef {{ startLine: number, endLine: number }} FoldRange
 */

/**
 * Keeps only multiline ranges and one range per start line.
 * @param {FoldRange[]} ranges
 * @returns {FoldRange[]}
 */
function normalizeRanges(ranges) {
    const seen = new Set();
    const result = [];

    for (const range of ranges) {
        if (!Number.isInteger(range.startLine) || !Number.isInteger(range.endLine)) continue;
        if (range.startLine >= range.endLine) continue;
        if (seen.has(range.startLine)) continue;
        seen.add(range.startLine);
        result.push(range);
    }

    return result;
}

/**
 * The command toggles: if the document is unchanged since we folded it,
 * the next invocation unfolds instead.
 * @param {{ version: number } | undefined} state
 * @param {number} documentVersion
 * @returns {'fold' | 'unfold'}
 */
function nextAction(state, documentVersion) {
    return state && state.version === documentVersion ? 'unfold' : 'fold';
}

/**
 * @typedef {{ uri: string, version: number, selectionLines: number[] }} TrackedFoldState
 */

/** @type {WeakMap<import('vscode').TextEditor, TrackedFoldState>} */
const trackedEditors = new WeakMap();

/**
 * @param {import('vscode').TextEditor} editor
 * @param {{ offset: number, length: number }[]} nodes
 * @returns {FoldRange[]}
 */
function rangesFromNodes(editor, nodes) {
    const document = editor.document;
    return nodes.map((node) => {
        const start = document.positionAt(node.offset);
        const end = document.positionAt(node.offset + node.length - 1);
        return { startLine: start.line, endLine: end.line };
    });
}

/**
 * @param {number[]} selectionLines
 */
async function foldSelectionLines(selectionLines) {
    if (!selectionLines.length) return;

    await vscode.commands.executeCommand('editor.fold', {
        selectionLines,
        levels: 1,
        direction: 'down',
    });
}

/**
 * Always collapses the valid ranges and remembers the lines it targeted
 * so a follow-up expand can unfold the same structures.
 * @param {import('vscode').TextEditor} editor
 * @param {FoldRange[]} ranges
 */
async function foldRanges(editor, ranges) {
    const valid = normalizeRanges(ranges);
    const selectionLines = valid.map((range) => range.startLine);

    if (!selectionLines.length) {
        trackedEditors.delete(editor);
        return;
    }

    trackedEditors.set(editor, {
        uri: editor.document.uri.toString(),
        version: editor.document.version,
        selectionLines,
    });

    await foldSelectionLines(selectionLines);
}

/**
 * Always collapses the valid ranges without changing the per-editor state
 * used by Collapse Nested and Expand Nested.
 * @param {import('vscode').TextEditor} editor
 * @param {FoldRange[]} ranges
 */
async function foldAllRanges(editor, ranges) {
    const selectionLines = normalizeRanges(ranges).map((range) => range.startLine);
    await foldSelectionLines(selectionLines);
}

/**
 * Expands all folded regions in the active editor using VS Code's built-in command.
 * The public extension API does not expose individual folded ranges or folding state.
 */
async function unfoldAll() {
    await vscode.commands.executeCommand('editor.unfoldAll');
}

/**
 * Always expands: prefers the lines remembered from Foldiva's last collapse
 * while the document is unchanged, otherwise falls back to the current ranges.
 * @param {import('vscode').TextEditor} editor
 * @param {FoldRange[]} ranges
 */
async function unfoldRanges(editor, ranges) {
    const tracked = trackedEditors.get(editor);
    trackedEditors.delete(editor);

    let selectionLines;

    if (
        tracked &&
        tracked.uri === editor.document.uri.toString() &&
        tracked.version === editor.document.version
    ) {
        selectionLines = tracked.selectionLines;
    } else {
        selectionLines = normalizeRanges(ranges).map((range) => range.startLine);
    }

    if (!selectionLines.length) return;

    await vscode.commands.executeCommand('editor.unfold', {
        selectionLines,
        levels: 1,
    });
}

/**
 * Folds jsonc-parser nodes (kept for JSON parser compatibility).
 * @param {import('vscode').TextEditor} editor
 * @param {{ offset: number, length: number }[]} nodes
 */
async function foldNodes(editor, nodes) {
    await foldRanges(editor, rangesFromNodes(editor, nodes));
}

/**
 * Unfolds jsonc-parser nodes.
 * @param {import('vscode').TextEditor} editor
 * @param {{ offset: number, length: number }[]} nodes
 */
async function unfoldNodes(editor, nodes) {
    await unfoldRanges(editor, rangesFromNodes(editor, nodes));
}

/**
 * Folds jsonc-parser nodes without changing the per-editor state
 * used by Collapse Nested and Expand Nested.
 * @param {import('vscode').TextEditor} editor
 * @param {{ offset: number, length: number }[]} nodes
 */
async function foldAllNodes(editor, nodes) {
    await foldAllRanges(editor, rangesFromNodes(editor, nodes));
}

module.exports = {
    foldNodes,
    unfoldNodes,
    foldRanges,
    unfoldRanges,
    foldAllNodes,
    foldAllRanges,
    unfoldAll,
    normalizeRanges,
    nextAction,
};
