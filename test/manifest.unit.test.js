const test = require('node:test');
const assert = require('node:assert/strict');

test('package exposes unified command and keybinding', async () => {
    const pkg = require('../package.json');
    const commands = pkg.contributes.commands.map((c) => c.command);
    assert.ok(commands.includes('foldiva.collapseNested'));
    assert.ok(!commands.includes('foldiva.collapseObjects'));

    const keybinding = pkg.contributes.keybindings[0];
    assert.equal(keybinding.command, 'foldiva.collapseNested');
    assert.equal(keybinding.key, 'ctrl+alt+shift+f');
    assert.equal(keybinding.mac, 'cmd+alt+shift+f');
});
