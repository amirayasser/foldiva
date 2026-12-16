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

/** @type {WeakMap<import('vscode').TextEditor, { version: number }>} */
const foldedEditors = new WeakMap();

/**
 * @param {import('vscode').TextEditor} editor
 * @param {FoldRange[]} ranges
 */
async function foldRanges(editor, ranges) {
    const valid = normalizeRanges(ranges);
    if (!valid.length) return;

    const selectionLines = valid.map((range) => range.startLine);
    const action = nextAction(foldedEditors.get(editor), editor.document.version);

    if (action === 'unfold') {
        foldedEditors.delete(editor);
        await vscode.commands.executeCommand('editor.unfold', {
            selectionLines,
            levels: 1,
        });
        return;
    }

    foldedEditors.set(editor, { version: editor.document.version });
    await vscode.commands.executeCommand('editor.fold', {
        selectionLines,
        levels: 1,
        direction: 'down',
    });
}

/**
 * Folds jsonc-parser nodes (kept for JSON parser compatibility).
 * @param {import('vscode').TextEditor} editor
 * @param {{ offset: number, length: number }[]} nodes
 */
async function foldNodes(editor, nodes) {
    const document = editor.document;
    const ranges = nodes.map((node) => {
        const start = document.positionAt(node.offset);
        const end = document.positionAt(node.offset + node.length - 1);
        return { startLine: start.line, endLine: end.line };
    });

    await foldRanges(editor, ranges);
}

module.exports = { foldNodes, foldRanges, normalizeRanges, nextAction };
