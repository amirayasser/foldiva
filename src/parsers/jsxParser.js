const { parse } = require('@babel/parser');

/** @type {import('@babel/parser').ParserOptions} */
const JSX_PARSER_OPTIONS = {
    sourceType: 'module',
    allowReturnOutsideFunction: true,
    errorRecovery: true,
    ranges: true,
    plugins: [
        'jsx',
        'typescript',
        'classProperties',
        'classPrivateProperties',
        'classPrivateMethods',
        'decorators-legacy',
        'dynamicImport',
        'exportDefaultFrom',
        'exportNamespaceFrom',
        'importMeta',
        'optionalChaining',
        'nullishCoalescingOperator',
        'topLevelAwait',
    ],
};

/**
 * @param {string} text
 */
function parseJsxAst(text) {
    return parse(text, JSX_PARSER_OPTIONS);
}

/**
 * @param {any} node
 * @returns {boolean}
 */
function isJsxContainer(node) {
    return node && (node.type === 'JSXElement' || node.type === 'JSXFragment');
}

/**
 * @param {any} value
 * @param {(node: any) => void} visit
 */
function walk(value, visit) {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
        for (const item of value) walk(item, visit);
        return;
    }

    visit(value);
    for (const key of Object.keys(value)) {
        if (key === 'loc' || key === 'start' || key === 'end' || key === 'leadingComments' || key === 'trailingComments' || key === 'innerComments') {
            continue;
        }
        walk(value[key], visit);
    }
}

/**
 * Collect JSX/Fragment nodes that should be folded.
 * Rule (Option B): keep root JSX expanded, keep its direct children expanded,
 * collapse JSX elements nested deeper than the first child level.
 * Fragments participate in depth calculations. Self-closing elements are ignored.
 *
 * @param {string} text
 * @returns {{ startLine: number, endLine: number }[]}
 */
function getJsxFoldRanges(text) {
    let ast;
    try {
        ast = parseJsxAst(text);
    } catch {
        return [];
    }

    /** @type {Set<any>} */
    const roots = new Set();
    /** @type {Map<any, any>} */
    const parentMap = new Map();

    walk(ast, (node) => {
        if (!isJsxContainer(node)) return;

        // Determine nearest JSX container ancestor by re-walking is expensive; instead
        // detect parent-child relations via explicit child collections below.
        const children = getJsxChildren(node);
        for (const child of children) {
            parentMap.set(child, node);
        }
    });

    // Roots are JSX containers with no JSX container parent.
    walk(ast, (node) => {
        if (!isJsxContainer(node)) return;
        if (!parentMap.has(node)) {
            roots.add(node);
        }
    });

    /** @type {{ startLine: number, endLine: number }[]} */
    const ranges = [];

    /**
     * @param {any} node
     * @param {number} depth
     */
    function collect(node, depth) {
        const children = getJsxChildren(node);
        if (depth >= 2 && node.loc && node.loc.start.line < node.loc.end.line && !isSelfClosingElement(node)) {
            ranges.push({ startLine: node.loc.start.line - 1, endLine: node.loc.end.line - 1 });
        }

        for (const child of children) {
            collect(child, depth + 1);
        }
    }

    for (const root of roots) {
        collect(root, 0);
    }

    // Deduplicate by start line (VS Code folds by line; duplicates are harmless but noisy).
    const seen = new Set();
    return ranges.filter((r) => {
        const key = `${r.startLine}:${r.endLine}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

/**
 * @param {any} node
 * @returns {boolean}
 */
function isSelfClosingElement(node) {
    return node.type === 'JSXElement' && node.openingElement?.selfClosing === true;
}

/**
 * @param {any} node
 * @returns {any[]}
 */
function getJsxChildren(node) {
    /** @type {any[]} */
    const out = [];

    if (node.type === 'JSXElement') {
        if (node.openingElement?.attributes) {
            for (const attribute of node.openingElement.attributes) {
                collectJsxFromExpression(attribute, out);
            }
        }
        for (const child of node.children || []) {
            collectChildNode(child, out);
        }
    } else if (node.type === 'JSXFragment') {
        for (const child of node.children || []) {
            collectChildNode(child, out);
        }
    }

    return out;
}

/**
 * @param {any} child
 * @param {any[]} out
 */
function collectChildNode(child, out) {
    if (!child) return;
    if (isJsxContainer(child)) {
        out.push(child);
        return;
    }
    if (child.type === 'JSXExpressionContainer' || child.type === 'JSXSpreadChild') {
        collectJsxFromExpression(child.expression, out);
    }
}

/**
 * Find JSX containers nested inside arbitrary JS expressions (conditionals, maps, etc.).
 * @param {any} expr
 * @param {any[]} out
 */
function collectJsxFromExpression(expr, out) {
    if (!expr || typeof expr !== 'object') return;

    if (isJsxContainer(expr)) {
        out.push(expr);
        return;
    }

    // Walk the expression subtree but do not descend into nested JSXElement's own children
    // as regular expression children; the JSX container itself is the node we report.
    for (const key of Object.keys(expr)) {
        if (key === 'loc' || key === 'start' || key === 'end' || key === 'leadingComments' || key === 'trailingComments' || key === 'innerComments') {
            continue;
        }
        const value = expr[key];
        if (!value || typeof value !== 'object') continue;
        if (Array.isArray(value)) {
            for (const item of value) collectJsxFromExpression(item, out);
        } else {
            collectJsxFromExpression(value, out);
        }
    }
}

module.exports = { getJsxFoldRanges, parseJsxAst };
