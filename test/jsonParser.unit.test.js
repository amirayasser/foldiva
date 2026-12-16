const test = require('node:test');
const assert = require('node:assert/strict');
const { getJsonNodes, getJsonObjects } = require('../src/parsers/jsonParser');

test('getJsonNodes finds nested objects excluding root', () => {
    const text = `{
  "a": {
    "b": { "c": 1 }
  }
}`;
    const nodes = getJsonNodes(text, 'object');
    assert.equal(nodes.length, 2);
});

test('getJsonObjects preserves backward-compatible API', () => {
    const text = '{"a": {"b": 1}}';
    const nodes = getJsonObjects(text);
    assert.equal(nodes.length, 1);
    assert.equal(nodes[0].type, 'object');
});

test('getJsonNodes finds arrays containing objects', () => {
    const text = `{
  "items": [
    { "id": 1, "meta": { "deep": true } },
    { "id": 2 }
  ]
}`;
    const arrays = getJsonNodes(text, 'array');
    const objects = getJsonNodes(text, 'object');
    assert.equal(arrays.length, 1);
    // 2 item objects + 1 meta object = 3 nested objects
    assert.equal(objects.length, 3);
});
