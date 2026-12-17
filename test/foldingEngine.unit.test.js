const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

const calls = [];
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
    if (request === 'vscode') {
        return {
            commands: {
                executeCommand: async (command, args) => {
                    calls.push({ command, args });
                },
            },
        };
    }
    return originalLoad.call(this, request, parent, isMain);
};

const { foldRanges, unfoldRanges, foldAllRanges, unfoldAll, normalizeRanges, nextAction } = require('../src/core/foldingEngine');

Module._load = originalLoad;

function makeEditor(uri, version) {
    return {
        document: {
            uri: { toString: () => uri },
            version,
        },
    };
}

function selectionLinesFor(command) {
    return calls.filter((call) => call.command === command).map((call) => call.args.selectionLines);
}

test('normalizeRanges drops single-line, invalid and duplicate-start ranges', () => {
    const ranges = normalizeRanges([
        { startLine: 3, endLine: 5 },
        { startLine: 3, endLine: 8 },
        { startLine: 4, endLine: 4 },
        { startLine: 6, endLine: 7 },
        { startLine: 8.5, endLine: 9 },
    ]);

    assert.deepEqual(ranges, [
        { startLine: 3, endLine: 5 },
        { startLine: 6, endLine: 7 },
    ]);
});

test('nextAction folds first, then unfolds while the document is unchanged', () => {
    assert.equal(nextAction(undefined, 1), 'fold');
    assert.equal(nextAction({ version: 1 }, 1), 'unfold');
    assert.equal(nextAction({ version: 1 }, 2), 'fold');
});

test('foldRanges always folds and remembers the targeted lines', async () => {
    calls.length = 0;
    const editor = makeEditor('file:///always-fold.json', 1);
    const ranges = [
        { startLine: 2, endLine: 5 },
        { startLine: 6, endLine: 8 },
    ];

    await foldRanges(editor, ranges);
    await foldRanges(editor, ranges);

    assert.deepEqual(selectionLinesFor('editor.fold'), [
        [2, 6],
        [2, 6],
    ]);
    assert.deepEqual(selectionLinesFor('editor.unfold'), []);
});

test('unfoldRanges unfolds the previously targeted lines while the document is unchanged', async () => {
    calls.length = 0;
    const editor = makeEditor('file:///tracked.json', 1);

    await foldRanges(editor, [{ startLine: 2, endLine: 5 }]);
    await unfoldRanges(editor, [{ startLine: 9, endLine: 12 }]);

    assert.deepEqual(selectionLinesFor('editor.unfold'), [[2]]);
});

test('unfoldRanges always unfolds and falls back to current ranges after document changes', async () => {
    calls.length = 0;
    const editor = makeEditor('file:///changed.json', 1);

    await foldRanges(editor, [{ startLine: 2, endLine: 5 }]);
    editor.document.version = 2;
    await unfoldRanges(editor, [{ startLine: 9, endLine: 12 }]);
    await unfoldRanges(editor, [{ startLine: 9, endLine: 12 }]);

    assert.deepEqual(selectionLinesFor('editor.unfold'), [[9], [9]]);
});

test('empty fold results clear tracked state and make expand a no-op', async () => {
    calls.length = 0;
    const editor = makeEditor('file:///empty.json', 1);

    await foldRanges(editor, [{ startLine: 2, endLine: 5 }]);
    calls.length = 0;
    await foldRanges(editor, []);
    await unfoldRanges(editor, []);

    assert.deepEqual(calls, []);
});

test('tracked state is isolated per editor', async () => {
    calls.length = 0;
    const first = makeEditor('file:///first.json', 1);
    const second = makeEditor('file:///second.json', 1);

    await foldRanges(first, [{ startLine: 2, endLine: 4 }]);
    await foldRanges(second, [{ startLine: 8, endLine: 10 }]);
    calls.length = 0;

    await unfoldRanges(first, [{ startLine: 20, endLine: 22 }]);
    await unfoldRanges(second, [{ startLine: 30, endLine: 32 }]);

    assert.deepEqual(selectionLinesFor('editor.unfold'), [[2], [8]]);
});

test('foldAllRanges folds without changing tracked nested state', async () => {
    calls.length = 0;
    const editor = makeEditor('file:///all.json', 1);

    await foldRanges(editor, [{ startLine: 2, endLine: 5 }]);
    calls.length = 0;
    await foldAllRanges(editor, [
        { startLine: 0, endLine: 8 },
        { startLine: 2, endLine: 5 },
    ]);

    assert.deepEqual(selectionLinesFor('editor.fold'), [[0, 2]]);

    calls.length = 0;
    await unfoldRanges(editor, [{ startLine: 9, endLine: 12 }]);
    assert.deepEqual(selectionLinesFor('editor.unfold'), [[2]]);
});

test('foldAllRanges ignores empty and invalid ranges without tracking state', async () => {
    calls.length = 0;
    const editor = makeEditor('file:///all-empty.json', 1);

    await foldRanges(editor, [{ startLine: 2, endLine: 5 }]);
    calls.length = 0;
    await foldAllRanges(editor, [{ startLine: 4, endLine: 4 }]);

    assert.deepEqual(calls, []);

    await unfoldRanges(editor, []);
    assert.deepEqual(selectionLinesFor('editor.unfold'), [[2]]);
});

test('unfoldAll uses the built-in unfold all command', async () => {
    calls.length = 0;

    await unfoldAll();

    assert.deepEqual(calls, [{ command: 'editor.unfoldAll', args: undefined }]);
});
