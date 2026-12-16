const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
    if (request === 'vscode') {
        return { commands: { executeCommand: async () => {} } };
    }
    return originalLoad.call(this, request, parent, isMain);
};

const { normalizeRanges, nextAction } = require('../src/core/foldingEngine');

Module._load = originalLoad;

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
