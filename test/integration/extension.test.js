const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vscode = require('vscode');

const SUPPORTED_LANGUAGE_IDS = ['json', 'jsonc', 'javascriptreact', 'typescriptreact'];
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'foldiva-integration-'));

async function openFixture(name, content) {
    const filePath = path.join(tempRoot, name);
    fs.writeFileSync(filePath, content, 'utf8');
    const document = await vscode.workspace.openTextDocument(vscode.Uri.file(filePath));
    return vscode.window.showTextDocument(document, { preview: false });
}

async function runCollapseExpand() {
    await vscode.commands.executeCommand('foldiva.collapseNested');
    await vscode.commands.executeCommand('foldiva.expandNested');
}

function assertUnchanged(editor, content) {
    assert.strictEqual(editor.document.getText(), content);
}

function visibleLineCount(editor) {
    return editor.visibleRanges.reduce(
        (total, range) => total + range.end.line - range.start.line + 1,
        0
    );
}

suite('Foldiva Extension Integration', () => {
    suiteTeardown(async () => {
        await vscode.commands.executeCommand('workbench.action.closeAllEditors');
        fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    teardown(async () => {
        await vscode.commands.executeCommand('workbench.action.closeAllEditors');
    });

    test('activates and registers explicit collapse and expand commands', async () => {
        const extension = vscode.extensions.all.find(
            (candidate) => candidate.packageJSON.name === 'foldiva'
        );
        assert.ok(extension, 'Foldiva extension should be available in the Extension Development Host');

        await extension.activate();
        assert.strictEqual(extension.isActive, true);

        const commands = await vscode.commands.getCommands(true);
        assert.ok(commands.includes('foldiva.collapseNested'));
        assert.ok(commands.includes('foldiva.expandNested'));
    });

    test('collapses and expands nested JSON', async () => {
        const content = '{\n  "a": {\n    "b": [\n      1,\n      2\n    ]\n  }\n}\n';
        const editor = await openFixture('nested.json', content);
        assert.strictEqual(editor.document.languageId, 'json');

        await runCollapseExpand();
        assertUnchanged(editor, content);
    });

    test('collapses and expands nested JSONC', async () => {
        const content = '// leading comment\n{\n  "a": {\n    "b": [\n      1\n    ]\n  }\n}\n';
        const editor = await openFixture('nested.jsonc', content);
        assert.strictEqual(editor.document.languageId, 'jsonc');

        await runCollapseExpand();
        assertUnchanged(editor, content);
    });

    test('collapses and expands nested JSX', async () => {
        const content = [
            'const Card = () => (',
            '  <div className="card">',
            '    <span>Hello</span>',
            '    <Widget',
            '      title="demo"',
            '    />',
            '  </div>',
            ');',
            '',
        ].join('\n');
        const editor = await openFixture('nested.jsx', content);
        assert.strictEqual(editor.document.languageId, 'javascriptreact');

        await runCollapseExpand();
        assertUnchanged(editor, content);
    });

    test('collapses and expands nested TSX', async () => {
        const content = [
            'type Props = { title: string };',
            'export const Card = ({ title }: Props) => (',
            '  <section>',
            '    <h1>{title}</h1>',
            '  </section>',
            ');',
            '',
        ].join('\n');
        const editor = await openFixture('nested.tsx', content);
        assert.strictEqual(editor.document.languageId, 'typescriptreact');

        await runCollapseExpand();
        assertUnchanged(editor, content);
    });

    test('handles empty documents without errors', async () => {
        const editor = await openFixture('empty.json', '');
        assert.strictEqual(editor.document.languageId, 'json');

        await runCollapseExpand();
        assertUnchanged(editor, '');
    });

    test('handles documents without foldable nested structures', async () => {
        const jsonContent = '{"a": 1}\n';
        const jsonEditor = await openFixture('flat.json', jsonContent);
        await runCollapseExpand();
        assertUnchanged(jsonEditor, jsonContent);

        const jsxContent = 'const value = 1;\n';
        const jsxEditor = await openFixture('flat.jsx', jsxContent);
        assert.strictEqual(jsxEditor.document.languageId, 'javascriptreact');
        await runCollapseExpand();
        assertUnchanged(jsxEditor, jsxContent);
    });

    test('is safe to invoke repeatedly', async () => {
        const content = '{\n  "a": {\n    "b": {\n      "c": 1\n    }\n  }\n}\n';
        const editor = await openFixture('repeat.json', content);

        for (let i = 0; i < 2; i++) {
            await vscode.commands.executeCommand('foldiva.collapseNested');
        }
        for (let i = 0; i < 2; i++) {
            await vscode.commands.executeCommand('foldiva.expandNested');
        }

        assertUnchanged(editor, content);
    });

    test('handles switching between documents and languages', async () => {
        const jsonContent = '{\n  "a": {\n    "b": [\n      1\n    ]\n  }\n}\n';
        const jsxContent = 'const View = () => (\n  <main>\n    <p>Hello</p>\n  </main>\n);\n';
        const jsonEditor = await openFixture('switch.json', jsonContent);
        const jsxEditor = await openFixture('switch.jsx', jsxContent);

        assert.strictEqual(
            vscode.window.activeTextEditor.document.uri.toString(),
            jsxEditor.document.uri.toString()
        );
        await vscode.commands.executeCommand('foldiva.collapseNested');

        await vscode.window.showTextDocument(jsonEditor.document, { preview: false });
        await vscode.commands.executeCommand('foldiva.collapseNested');

        await vscode.window.showTextDocument(jsxEditor.document, { preview: false });
        await vscode.commands.executeCommand('foldiva.expandNested');

        await vscode.window.showTextDocument(jsonEditor.document, { preview: false });
        await vscode.commands.executeCommand('foldiva.expandNested');

        assertUnchanged(jsonEditor, jsonContent);
        assertUnchanged(jsxEditor, jsxContent);
    });

    test('handles the same document in two editor groups', async () => {
        const content = '{\n  "a": {\n    "b": [\n      1\n    ]\n  }\n}\n';
        const filePath = path.join(tempRoot, 'split.json');
        fs.writeFileSync(filePath, content, 'utf8');
        const document = await vscode.workspace.openTextDocument(vscode.Uri.file(filePath));
        const firstEditor = await vscode.window.showTextDocument(document, {
            viewColumn: vscode.ViewColumn.One,
            preview: false,
        });
        const secondEditor = await vscode.window.showTextDocument(document, {
            viewColumn: vscode.ViewColumn.Two,
            preview: false,
        });

        await vscode.commands.executeCommand('foldiva.collapseNested');
        await vscode.window.showTextDocument(firstEditor.document, {
            viewColumn: vscode.ViewColumn.One,
            preview: false,
        });
        await vscode.commands.executeCommand('foldiva.expandNested');
        await vscode.window.showTextDocument(secondEditor.document, {
            viewColumn: vscode.ViewColumn.Two,
            preview: false,
        });
        await vscode.commands.executeCommand('foldiva.collapseNested');

        assertUnchanged(secondEditor, content);
    });

    test('resets tracked state after the document changes', async () => {
        const content = '{\n  "a": {\n    "b": [\n      1\n    ]\n  }\n}\n';
        const editor = await openFixture('changed.json', content);

        await vscode.commands.executeCommand('foldiva.collapseNested');

        const edit = new vscode.WorkspaceEdit();
        edit.insert(editor.document.uri, new vscode.Position(0, 0), ' ');
        assert.strictEqual(await vscode.workspace.applyEdit(edit), true);
        assert.strictEqual(await editor.document.save(), true);

        await vscode.commands.executeCommand('foldiva.expandNested');
        assert.strictEqual(editor.document.getText(), ` ${content}`);
    });

    test('ignores unsupported language documents safely', async () => {
        const content = 'hello\nworld\n';
        const editor = await openFixture('notes.txt', content);
        assert.ok(!SUPPORTED_LANGUAGE_IDS.includes(editor.document.languageId));

        await runCollapseExpand();
        assertUnchanged(editor, content);
    });

    test('folds a nested multiline self-closing JSX element with object attributes', async () => {
        const content = [
            'function Test({ product }) {',
            '  return (',
            '    <article>',
            '      <div>',
            '        <CustomBadge',
            '          config={{',
            '            type: "sale",',
            '            style: {',
            '              color: "red",',
            '            },',
            '          }}',
            '        />',
            '      </div>',
            '    </article>',
            '  );',
            '}',
            '',
        ].join('\n');
        const editor = await openFixture('self-closing-object-props.jsx', content);
        assert.strictEqual(editor.document.languageId, 'javascriptreact');

        const before = visibleLineCount(editor);
        await vscode.commands.executeCommand('foldiva.collapseNested');
        const afterCollapse = visibleLineCount(editor);
        assert.ok(afterCollapse < before, 'expected the nested multiline self-closing element to fold');

        await vscode.commands.executeCommand('foldiva.expandNested');
        assert.strictEqual(visibleLineCount(editor), before);
        assertUnchanged(editor, content);
    });

    test('keeps preserved JSX levels unfolded for a single-line nested self-closing element', async () => {
        const content = [
            'function Test() {',
            '  return (',
            '    <article>',
            '      <div>',
            '        <CustomBadge />',
            '      </div>',
            '    </article>',
            '  );',
            '}',
            '',
        ].join('\n');
        const editor = await openFixture('self-closing-single-line.jsx', content);
        assert.strictEqual(editor.document.languageId, 'javascriptreact');

        const before = visibleLineCount(editor);
        await vscode.commands.executeCommand('foldiva.collapseNested');
        assert.strictEqual(visibleLineCount(editor), before);

        await vscode.commands.executeCommand('foldiva.expandNested');
        assertUnchanged(editor, content);
    });

    test('is a no-op when there is no active editor', async () => {
        await vscode.commands.executeCommand('workbench.action.closeAllEditors');
        assert.strictEqual(vscode.window.activeTextEditor, undefined);

        await runCollapseExpand();
    });
});
