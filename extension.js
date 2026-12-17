const vscode = require('vscode');
const { getJsonFoldNodes } = require('./src/parsers/jsonParser');
const { getJsxFoldRanges } = require('./src/parsers/jsxParser');
const {
    foldNodes,
    unfoldNodes,
    foldRanges,
    unfoldRanges,
    foldAllNodes,
    foldAllRanges,
    unfoldAll,
} = require('./src/core/foldingEngine');

const SUPPORTED_LANGUAGES = new Set(['json', 'jsonc', 'javascriptreact', 'typescriptreact']);

/**
 * @param {boolean} collapse
 */
async function runOnTargets(collapse) {
    const editor = vscode.window.activeTextEditor;

    if (!editor) {
        return;
    }

    const { document } = editor;
    const language = document.languageId;

    if (!SUPPORTED_LANGUAGES.has(language)) {
        vscode.window.showWarningMessage(
            `Foldiva: Unsupported file type "${language}". Supported: JSON, JSONC, JSX, TSX.`
        );
        return;
    }

    const text = document.getText();

    if (language === 'json' || language === 'jsonc') {
        const nodes = getJsonFoldNodes(text);
        await (collapse ? foldNodes(editor, nodes) : unfoldNodes(editor, nodes));
        return;
    }

    const ranges = getJsxFoldRanges(text);
    await (collapse ? foldRanges(editor, ranges) : unfoldRanges(editor, ranges));
}

/**
 * @returns {vscode.TextEditor | undefined}
 */
function getActiveSupportedEditor() {
    const editor = vscode.window.activeTextEditor;

    if (!editor) {
        return undefined;
    }

    const { languageId } = editor.document;

    if (!SUPPORTED_LANGUAGES.has(languageId)) {
        vscode.window.showWarningMessage(
            `Foldiva: Unsupported file type "${languageId}". Supported: JSON, JSONC, JSX, TSX.`
        );
        return undefined;
    }

    return editor;
}

async function runCollapseAll() {
    const editor = getActiveSupportedEditor();

    if (!editor) {
        return;
    }

    const { document } = editor;
    const language = document.languageId;
    const text = document.getText();

    if (language === 'json' || language === 'jsonc') {
        const nodes = getJsonFoldNodes(text, { includeRoot: true });
        await foldAllNodes(editor, nodes);
        return;
    }

    const ranges = getJsxFoldRanges(text, { includeAll: true });
    await foldAllRanges(editor, ranges);
}

async function runExpandAll() {
    const editor = getActiveSupportedEditor();

    if (!editor) {
        return;
    }

    await unfoldAll();
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand('foldiva.collapseNested', () => runOnTargets(true)),
        vscode.commands.registerCommand('foldiva.expandNested', () => runOnTargets(false)),
        vscode.commands.registerCommand('foldiva.collapseAll', () => runCollapseAll()),
        vscode.commands.registerCommand('foldiva.expandAll', () => runExpandAll())
    );
}

function deactivate() {}

module.exports = { activate, deactivate };
