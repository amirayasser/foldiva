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

    assert.ok(pkg.activationEvents.includes('onCommand:foldiva.collapseNested'));
    assert.ok(pkg.activationEvents.includes('onCommand:foldiva.expandNested'));

    const menuCommands = pkg.contributes.menus['editor/title'].map((item) => item.command);
    assert.ok(menuCommands.includes('foldiva.collapseNested'));
    assert.ok(menuCommands.includes('foldiva.expandNested'));

    const keybindings = new Map(
        pkg.contributes.keybindings.map((binding) => [binding.command, binding])
    );
    assert.equal(keybindings.get('foldiva.collapseNested').key, 'ctrl+alt+shift+f');
    assert.equal(keybindings.get('foldiva.collapseNested').mac, 'cmd+alt+shift+f');
    assert.equal(keybindings.get('foldiva.expandNested').key, 'ctrl+alt+shift+u');
    assert.equal(keybindings.get('foldiva.expandNested').mac, 'cmd+alt+shift+u');
});

test('unit and VS Code integration tests use separate runners', () => {
    assert.equal(pkg.scripts['test:unit'], 'node --test test/*.unit.test.js');
    assert.equal(pkg.scripts['test:integration'], 'vscode-test');

    const config = fs.readFileSync(path.join(__dirname, '..', '.vscode-test.mjs'), 'utf8');
    assert.ok(config.includes("files: 'test/integration/**/*.test.js'"));
    assert.ok(!config.includes("files: 'test/**/*.test.js'"));
});
