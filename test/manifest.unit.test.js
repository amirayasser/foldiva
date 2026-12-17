const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const pkg = require('../package.json');

test('package exposes explicit collapse and expand commands, menus and keybindings', () => {
    const commands = pkg.contributes.commands;
    const ids = commands.map((command) => command.command);
    assert.ok(ids.includes('foldiva.collapseNested'));
    assert.ok(ids.includes('foldiva.expandNested'));
    assert.ok(!ids.includes('foldiva.collapseObjects'));

    const collapse = commands.find((command) => command.command === 'foldiva.collapseNested');
    const expand = commands.find((command) => command.command === 'foldiva.expandNested');
    assert.equal(collapse.title, 'Collapse Nested Structures');
    assert.equal(collapse.category, 'Foldiva');
    assert.equal(expand.title, 'Expand Nested Structures');
    assert.equal(expand.category, 'Foldiva');

    const menuCommands = pkg.contributes.menus['editor/title'].map((item) => item.command);
    assert.ok(menuCommands.includes('foldiva.collapseNested'));
    assert.ok(menuCommands.includes('foldiva.expandNested'));

    assert.ok(!pkg.activationEvents.includes('onCommand:foldiva.collapseNested'));
    assert.ok(!pkg.activationEvents.includes('onCommand:foldiva.expandNested'));

    const keybindings = new Map(
        pkg.contributes.keybindings.map((binding) => [binding.command, binding])
    );
    assert.equal(keybindings.get('foldiva.collapseNested').key, 'ctrl+alt+shift+f');
    assert.equal(keybindings.get('foldiva.collapseNested').mac, 'cmd+alt+shift+f');
    assert.equal(keybindings.get('foldiva.expandNested').key, 'ctrl+alt+shift+u');
    assert.equal(keybindings.get('foldiva.expandNested').mac, 'cmd+alt+shift+u');
});

test('toolbar contributions target all supported languages with prioritized ordering', () => {
    const supportedLanguages = ['json', 'jsonc', 'javascriptreact', 'typescriptreact'];
    const menu = pkg.contributes.menus['editor/title'];
    const collapse = menu.find((item) => item.command === 'foldiva.collapseNested');
    const expand = menu.find((item) => item.command === 'foldiva.expandNested');

    assert.ok(collapse);
    assert.ok(expand);
    assert.equal(collapse.when, expand.when);

    const languageIds = collapse.when
        .split('||')
        .map((part) => part.trim())
        .filter((part) => part.startsWith('editorLangId == '))
        .map((part) => part.slice('editorLangId == '.length));
    assert.deepEqual(languageIds, supportedLanguages);

    const collapseOrder = Number(collapse.group.replace('navigation@', ''));
    const expandOrder = Number(expand.group.replace('navigation@', ''));
    assert.equal(collapse.group, `navigation@${collapseOrder}`);
    assert.equal(expand.group, `navigation@${expandOrder}`);
    assert.ok(collapseOrder < 0);
    assert.ok(expandOrder < 0);
    assert.ok(collapseOrder < expandOrder);
});

test('package exposes separate collapse all and expand all commands without changing toolbar or keybindings', () => {
    const commands = pkg.contributes.commands;
    const collapseAll = commands.find((command) => command.command === 'foldiva.collapseAll');
    const expandAll = commands.find((command) => command.command === 'foldiva.expandAll');

    assert.ok(collapseAll);
    assert.ok(expandAll);
    assert.equal(collapseAll.title, 'Collapse All Structures');
    assert.equal(collapseAll.category, 'Foldiva');
    assert.equal(expandAll.title, 'Expand All Structures');
    assert.equal(expandAll.category, 'Foldiva');

    const menuCommands = pkg.contributes.menus['editor/title'].map((item) => item.command);
    assert.ok(!menuCommands.includes('foldiva.collapseAll'));
    assert.ok(!menuCommands.includes('foldiva.expandAll'));
    assert.deepEqual(menuCommands, ['foldiva.collapseNested', 'foldiva.expandNested']);

    const keybindingCommands = pkg.contributes.keybindings.map((binding) => binding.command);
    assert.ok(!keybindingCommands.includes('foldiva.collapseAll'));
    assert.ok(!keybindingCommands.includes('foldiva.expandAll'));
    assert.deepEqual(keybindingCommands, ['foldiva.collapseNested', 'foldiva.expandNested']);

    assert.ok(!pkg.activationEvents.includes('onCommand:foldiva.collapseAll'));
    assert.ok(!pkg.activationEvents.includes('onCommand:foldiva.expandAll'));
});

test('unit and VS Code integration tests use separate runners', () => {
    assert.equal(pkg.scripts['test:unit'], 'node --test test/*.unit.test.js');
    assert.equal(pkg.scripts['test:integration'], 'vscode-test');

    const config = fs.readFileSync(path.join(__dirname, '..', '.vscode-test.mjs'), 'utf8');
    assert.ok(config.includes("files: 'test/integration/**/*.test.js'"));
    assert.ok(!config.includes("files: 'test/**/*.test.js'"));
});
