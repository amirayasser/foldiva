const vscode = require('vscode');
const { getJsonFoldNodes } = require('./src/parsers/jsonParser');
const { foldNodes, unfoldNodes, foldRanges, unfoldRanges } = require('./src/core/foldingEngine');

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

    const { getJsxFoldRanges } = require('./src/parsers/jsxParser');
    const ranges = getJsxFoldRanges(text);
    await (collapse ? foldRanges(editor, ranges) : unfoldRanges(editor, ranges));
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand('foldiva.collapseNested', () => runOnTargets(true)),
        vscode.commands.registerCommand('foldiva.expandNested', () => runOnTargets(false))
    );
}

function deactivate() {}

module.exports = { activate, deactivate };
