const { parseTree } = require('jsonc-parser');

/**
 * @param {string} text
 * @param {'object' | 'array'} type
 */
function getJsonNodes(text, type) {
    const root = parseTree(text);

    /** @type {import('jsonc-parser').Node[]} */
    const nodes = [];

    /**
     * @param {import('jsonc-parser').Node} node
     */
    function traverse(node) {
        if (node.type === type && node !== root) {
            nodes.push(node);
        }

        node.children?.forEach(traverse);
    }

    if (root) {
        traverse(root);
    }

    return nodes;
}

/**
 * Preserved for backward compatibility with the original command.
 * @param {string} text
 */
function getJsonObjects(text) {
    return getJsonNodes(text, 'object');
}

module.exports = { getJsonNodes, getJsonObjects };
