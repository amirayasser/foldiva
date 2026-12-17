const test = require('node:test');
const assert = require('node:assert/strict');
const { getJsonNodes, getJsonFoldNodes, getJsonObjects } = require('../src/parsers/jsonParser');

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

test('getJsonNodes finds nested arrays excluding root', () => {
    const text = `{
  "a": [
    [
      1,
      2
    ]
  ]
}`;
    const arrays = getJsonNodes(text, 'array');
    assert.equal(arrays.length, 2);
});

test('getJsonFoldNodes excludes root array but includes nested arrays', () => {
    const text = `[
  [
    1
  ],
  [
    2
  ]
]`;
    const nodes = getJsonFoldNodes(text);
    assert.equal(nodes.length, 2);
    assert.ok(nodes.every((node) => node.type === 'array'));
});

test('getJsonFoldNodes includes the root object and all nested structures when requested', () => {
    const text = `{
  "config": {
    "items": [
      1,
      2
    ]
  }
}`;
    const nodes = getJsonFoldNodes(text, { includeRoot: true });
    assert.deepEqual(nodes.map((node) => node.type), ['object', 'object', 'array']);
    assert.equal(nodes[0].offset, 0);
});

test('getJsonFoldNodes includes the root array when requested', () => {
    const text = `[
  [
    1
  ],
  [
    2
  ]
]`;
    const nodes = getJsonFoldNodes(text, { includeRoot: true });
    assert.deepEqual(nodes.map((node) => node.type), ['array', 'array', 'array']);
    assert.equal(nodes[0].offset, 0);
});

test('getJsonNodes finds objects containing arrays', () => {
    const text = `{
  "config": {
    "list": [
      1,
      2
    ]
  }
}`;
    const objects = getJsonNodes(text, 'object');
    const arrays = getJsonNodes(text, 'array');
    assert.equal(objects.length, 1);
    assert.equal(arrays.length, 1);
});

test('getJsonFoldNodes merges objects and arrays sorted by offset', () => {
    const text = `{
  "items": [
    {
      "meta": {
        "deep": true
      }
    },
    {
      "id": 2
    }
  ]
}`;
    const nodes = getJsonFoldNodes(text);
    assert.deepEqual(nodes.map((node) => node.type), ['array', 'object', 'object', 'object']);
    for (let i = 1; i < nodes.length; i++) {
        assert.ok(nodes[i - 1].offset <= nodes[i].offset);
    }
});

test('iterative traversal handles deeply nested arrays', () => {
    const depth = 4000;
    const text = '['.repeat(depth) + '1' + ']'.repeat(depth);
    assert.equal(getJsonNodes(text, 'array').length, depth - 1);
    assert.equal(getJsonFoldNodes(text).length, depth - 1);
});

test('handles approximately 8000 nested levels without an uncaught RangeError', () => {
    const depth = 8000;
    const text = '['.repeat(depth) + '1' + ']'.repeat(depth);
    assert.doesNotThrow(() => {
        assert.deepEqual(getJsonNodes(text, 'array'), []);
        assert.deepEqual(getJsonFoldNodes(text), []);
    });
});
