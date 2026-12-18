# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-12-17

### Added

- JSON and JSONC nested folding, including nested objects and arrays.
- JSX and TSX folding, including multiline self-closing elements, nested JSX in attributes and props, spread attributes, fragments, conditional rendering, expressions, map callbacks, multiple roots, and TypeScript syntax.
- Collapse Nested Structures and Expand Nested Structures commands, available from the Command Palette, editor toolbar, and keyboard shortcuts, with editor-specific tracking of fold targets.
- Collapse All Structures and Expand All Structures commands in the Command Palette, with Collapse All including outermost structures and Expand All using VS Code's built-in unfold-all behavior.
- Unit and integration test coverage for the folding commands, parsers, and package contributions.
