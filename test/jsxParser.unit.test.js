const test = require('node:test');
const assert = require('node:assert/strict');
const { getJsxFoldRanges } = require('../src/parsers/jsxParser');

function foldable(text) {
    return getJsxFoldRanges(text).sort((a, b) => a.startLine - b.startLine || a.endLine - b.endLine);
}

test('collapses deeper nested JSX but keeps root and first-level children expanded', () => {
    const src = [
        'const el = (',         // 0
        '  <div>',               // 1 root
        '    <section>',         // 2 first-level child (expanded)
        '      <p>',             // 3 deeper (should fold)
        '        <span>',        // 4 deeper (should fold)
        '          text',        // 5
        '        </span>',       // 6
        '      </p>',            // 7
        '    </section>',        // 8
        '  </div>',              // 9
        ');',                    // 10
    ].join('\n');

    const ranges = foldable(src);
    const starts = ranges.map((r) => r.startLine);
    assert.deepEqual(starts, [3, 4]);
});

test('handles JSX fragments in nesting depth', () => {
    const src = [
        'const el = (',
        '<>',                    // 1 root fragment
        '  <div>',               // 2 first-level
        '    <>',                // 3 deeper fragment (should fold)
        '      <span>',          // 4 deeper (should fold)
        '        hi',            // 5
        '      </span>',         // 6
        '    </>',               // 7
        '  </div>',              // 8
        '</>',                   // 9
        ');',
    ].join('\n');

    const ranges = foldable(src);
    const starts = ranges.map((r) => r.startLine);
    assert.deepEqual(starts, [3, 4]);
});

test('does not emit ranges for self-closing elements', () => {
    const src = [
        'const el = (',
        '<div>',
        '  <section>',
        '    <Icon />',
        '    <Badge />',
        '  </section>',
        '</div>',
        ');',
    ].join('\n');

    const ranges = foldable(src);
    assert.deepEqual(ranges, []);
});

test('supports conditional rendering and expressions', () => {
    const src = [
        'const el = (',
        '<div>',                         // 1 root
        '  <section>',                   // 2 first-level
        '    {show && (',                // 3
        '      <article>',               // 4 deeper nested in expression (should fold)
        '        <p>',                   // 5 deeper (should fold)
        '          hi',                  // 6
        '        </p>',                  // 7
        '      </article>',              // 8
        '    )}',                        // 9
        '  </section>',                  // 10
        '</div>',                        // 11
        ');',
    ].join('\n');

    const ranges = foldable(src);
    const starts = ranges.map((r) => r.startLine);
    assert.deepEqual(starts, [4, 5]);
});

test('supports JSX inside map callbacks (mapped element is a direct child)', () => {
    const src = [
        'const el = (',
        '<ul>',                           // 1 root
        '  {items.map(item => (',         // 2
        '    <li key={item.id}>',         // 3 first-level child (expression child) - expanded
        '      <span>',                   // 4 deeper (should fold)
        '        {item.name}',            // 5
        '      </span>',                  // 6
        '    </li>',                      // 7
        '  ))}',                          // 8
        '</ul>',                          // 9
        ');',
    ].join('\n');

    const ranges = foldable(src);
    const starts = ranges.map((r) => r.startLine);
    assert.deepEqual(starts, [4]);
});

test('handles multiple JSX roots in the same file', () => {
    const src = [
        'const a = (',
        '<div>',
        '  <section>',
        '    <p>',
        '      x',
        '    </p>',
        '  </section>',
        '</div>',
        ');',
        'const b = (',
        '<main>',
        '  <article>',
        '    <span>',
        '      y',
        '    </span>',
        '  </article>',
        '</main>',
        ');',
    ].join('\n');

    const ranges = foldable(src);
    const starts = ranges.map((r) => r.startLine);
    assert.deepEqual(starts, [3, 12]);
});

test('supports TSX syntax', () => {
    const src = [
        'type Props = { name: string };',
        'const C = (props: Props): JSX.Element => (',
        '<div>',                     // 2
        '  <section>',               // 3
        '    <p>',                   // 4
        '      {props.name as string}',
        '    </p>',
        '  </section>',
        '</div>',
        ');',
    ].join('\n');

    const ranges = foldable(src);
    const starts = ranges.map((r) => r.startLine);
    assert.deepEqual(starts, [4]);
});

test('returns empty for invalid JSX instead of throwing', () => {
    const ranges = getJsxFoldRanges('const x = <div><span></div>;');
    assert.ok(Array.isArray(ranges));
});

test('handles JSX elements nested inside expressions (ternary)', () => {
    const src = [
        'const el = (',
        '<div>',                        // 1
        '  {ok ? (',                    // 2
        '    <a>',                      // 3 first-level expression child
        '      <b>',                    // 4 deeper
        '        t',
        '      </b>',
        '    </a>',
        '  ) : (',
        '    <c>',                      // 8 first-level expression child
        '      <d />',                  // 9 self-closing
        '    </c>',
        '  )}',
        '</div>',
        ');',
    ].join('\n');

    const ranges = foldable(src);
    const starts = ranges.map((r) => r.startLine);
    assert.deepEqual(starts, [4]);
});

test('does not emit ranges for multiline self-closing components', () => {
    const src = [
        'const el = (',
        '<div>',
        '  <section>',
        '    <Comp',
        '      a={1}',
        '      b={2}',
        '    />',
        '  </section>',
        '</div>',
        ');',
    ].join('\n');

    assert.deepEqual(foldable(src), []);
});

test('handles JSX nested inside component props', () => {
    const src = [
        'const el = (',
        '<div>',
        '  <Comp',
        '    render={',
        '      <section>',
        '        <p>',
        '          Hello',
        '        </p>',
        '      </section>',
        '    }',
        '  />',
        '</div>',
        ');',
    ].join('\n');

    const starts = foldable(src).map((r) => r.startLine);
    assert.deepEqual(starts, [4, 5]);
});

test('keeps JSX prop children at depth 1 when the prop owner is the root', () => {
    const src = [
        'const el = (',
        '<Comp',
        '  render={',
        '    <section>',
        '      <p>',
        '        Hello',
        '      </p>',
        '    </section>',
        '  }',
        '/>',
        ');',
    ].join('\n');

    const starts = foldable(src).map((r) => r.startLine);
    assert.deepEqual(starts, [4]);
});

test('handles JSX inside spread attributes as nested children', () => {
    const src = [
        'const el = (',
        '<div>',
        '  <Comp',
        '    {...{ content: (',
        '      <section>',
        '        <p>',
        '          Hi',
        '        </p>',
        '      </section>',
        '    ) }}',
        '  />',
        '</div>',
        ');',
    ].join('\n');

    const starts = foldable(src).map((r) => r.startLine);
    assert.deepEqual(starts, [4, 5]);
});
