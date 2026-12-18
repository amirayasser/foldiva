# Foldiva


[![VS Code Marketplace](https://img.shields.io/visual-studio-marketplace/v/amirayasser.foldiva?label=VS%20Code%20Marketplace)](https://marketplace.visualstudio.com/items?itemName=amirayasser.foldiva)

[Install Foldiva](https://marketplace.visualstudio.com/items?itemName=amirayasser.foldiva)


Foldiva is a Visual Studio Code extension for collapsing and expanding nested structures in JSON, JSONC, JSX, and TSX files. It helps you review large configuration files and React components by hiding inner detail while keeping the surrounding structure visible.

## Features

- Collapse and expand nested objects and arrays in JSON and JSONC.
- Fold nested JSX and TSX elements and fragments, including multiline self-closing elements.
- Keep outer JSX structure visible with the nested commands, or fold every multiline structure with the all commands.
- Four explicit commands instead of a single toggle action.
- Editor toolbar actions and keyboard shortcuts for the nested commands, with Command Palette access for all four commands.
- Commands act on the active editor and do not change the document text.

## Supported Languages

Foldiva uses the language ID of the active editor.

| Language | VS Code language ID | Typical file type |
| --- | --- | --- |
| JSON | `json` | `.json` |
| JSON with Comments (JSONC) | `jsonc` | `.jsonc` |
| JSX (JavaScript React) | `javascriptreact` | `.jsx` |
| TSX (TypeScript React) | `typescriptreact` | `.tsx` |

## Commands and Keyboard Shortcuts

| Command | Command Palette | Command ID | Editor toolbar | Windows/Linux | macOS |
| --- | --- | --- | --- | --- | --- |
| Collapse nested structures | Foldiva: Collapse Nested Structures | `foldiva.collapseNested` | Yes | `Ctrl+Alt+Shift+F` | `Cmd+Alt+Shift+F` |
| Expand nested structures | Foldiva: Expand Nested Structures | `foldiva.expandNested` | Yes | `Ctrl+Alt+Shift+U` | `Cmd+Alt+Shift+U` |
| Collapse all structures | Foldiva: Collapse All Structures | `foldiva.collapseAll` | No | — | — |
| Expand all structures | Foldiva: Expand All Structures | `foldiva.expandAll` | No | — | — |

Keyboard shortcuts are active when a text editor has focus and its language ID is supported. They can be changed in VS Code's Keyboard Shortcuts settings.

## Nested vs. All Commands

| | Nested commands | All commands |
| --- | --- | --- |
| JSON and JSONC scope | Fold every nested multiline object and array; keep the outermost object or array expanded. | Fold every multiline object and array, including the outermost object or array. |
| JSX and TSX scope | Fold JSX elements and fragments below the first child level; keep each outermost JSX element and its direct children expanded. | Fold every multiline JSX element and fragment, including the outermost elements. |
| Expand behavior | **Expand Nested Structures** restores the structures Foldiva last targeted while the document is unchanged; after an edit, it recalculates the current targets. | **Expand All Structures** expands every folded region in the active supported editor, including folds created outside Foldiva. |
| State | Tracks its own collapse targets per editor. | Independent of the nested commands and does not change their tracked state. |
| Access | Editor toolbar, keyboard shortcuts, and Command Palette. | Command Palette. |

## Usage

1. Open a JSON, JSONC, JSX, or TSX file in VS Code.
2. Run one of the commands from the table above. The nested commands are also available from the editor toolbar and keyboard shortcuts.

### JSON and JSONC example

```json
{
  "name": "demo",
  "config": {
    "items": [1, 2]
  }
}
```

- **Collapse Nested Structures** folds `"config"` and `"items"` while leaving the root object visible.
- **Collapse All Structures** folds those structures and the outermost object as well.
- **Expand Nested Structures** restores the structures targeted by the last nested collapse while the document is unchanged.
- **Expand All Structures** expands every folded region in the active editor, including folds you created manually.

### JSX and TSX example

```jsx
const Card = () => (
  <article>
    <section>
      <p>
        Hello
      </p>
    </section>
  </article>
);
```

- **Collapse Nested Structures** keeps `<article>` and `<section>` expanded and folds `<p>`.
- **Collapse All Structures** folds `<article>`, `<section>`, and `<p>`.
- **Expand Nested Structures** restores the targets from the last nested collapse.
- **Expand All Structures** expands every folded region in the active editor.

## Installation

Foldiva requires VS Code 1.150 or later.

- **From the Marketplace:** open the Extensions view (`Ctrl+Shift+X` or `Cmd+Shift+X`), search for **Foldiva**, and select **Install**.
- **From a local VSIX:** open the Extensions view, select the **...** menu, and choose **Install from VSIX...**.

To build and install a local VSIX from source:

```bash
npm install
npx @vscode/vsce package
code --install-extension <path-to-vsix>
```

## Known Limitations

- JSX and TSX fold detection is syntax-based. Files with syntax errors may not produce fold targets.
- **Expand All Structures** expands all folded regions in the active supported editor because VS Code's public extension API does not expose individual folded ranges or folding state.
- Commands apply only to the active supported editor. Foldiva does not fold files automatically when they are opened.

## License

Foldiva is licensed under the [MIT License](LICENSE).
