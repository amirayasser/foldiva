const { parseTree } = require('jsonc-parser');

/**
 * @param {string} text
 * @returns {import('jsonc-parser').Node | undefined}
 */
function parseJsonTree(text) {
    try {
        return parseTree(text);
    } catch (error) {
        if (error instanceof RangeError) {
            return undefined;
        }
        throw error;
    }
}

/**
 * @param {import('jsonc-parser').Node} root
 * @param {(node: import('jsonc-parser').Node) => void} visit
 */
function traverse(root, visit) {
    const stack = [root];
    while (stack.length > 0) {
        const node = stack.pop();
        if (!node) continue;
        visit(node);
        const children = node.children;
        if (children) {
            for (let i = children.length - 1; i >= 0; i--) {
                stack.push(children[i]);
            }
        }
    }
}

/**
 * @param {string} text
 * @param {'object' | 'array'} type
 */
function getJsonNodes(text, type) {
    const root = parseJsonTree(text);

    /** @type {import('jsonc-parser').Node[]} */
    const nodes = [];

    if (root) {
        traverse(root, (node) => {
            if (node.type === type && node !== root) {
                nodes.push(node);
            }
        });
    }

    return nodes;
}

/**
 * @param {string} text
 * @param {{ includeRoot?: boolean }} [options]
 * @returns {import('jsonc-parser').Node[]}
 */
function getJsonFoldNodes(text, options = {}) {
    const { includeRoot = false } = options;
    const root = parseJsonTree(text);

    /** @type {import('jsonc-parser').Node[]} */
    const nodes = [];

    if (root) {
        traverse(root, (node) => {
            if ((includeRoot || node !== root) && (node.type === 'object' || node.type === 'array')) {
                nodes.push(node);
            }
        });
    }

    nodes.sort((a, b) => a.offset - b.offset);
    return nodes;
}

/**
 * Preserved for backward compatibility with the original command.
 * @param {string} text
 */
function getJsonObjects(text) {
    return getJsonNodes(text, 'object');
}

module.exports = { getJsonNodes, getJsonFoldNodes, getJsonObjects };
