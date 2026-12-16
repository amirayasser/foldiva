const vscode = require('vscode');
const { getJsonNodes } = require('./src/parsers/jsonParser');
const { foldNodes, foldRanges } = require('./src/core/foldingEngine');

const SUPPORTED_LANGUAGES = new Set(['json', 'jsonc', 'javascriptreact', 'typescriptreact']);

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    const disposable = vscode.commands.registerCommand('foldiva.collapseNested', async () => {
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
            const nodes = getJsonNodes(text, 'object');
            await foldNodes(editor, nodes);
            return;
        }

        const { getJsxFoldRanges } = require('./src/parsers/jsxParser');
        const ranges = getJsxFoldRanges(text);
        await foldRanges(editor, ranges);
    });

    context.subscriptions.push(disposable);
}

function deactivate() {}

module.exports = { activate, deactivate };
