# Foldiva

Foldiva is a Visual Studio Code extension for folding and expanding nested code structures. It reduces visual clutter in deeply nested JSON and React files, making it easier to review outer structure and then return to the full details.

## Features

- Smart nested folding for JSON and JSONC, including nested objects and arrays.
- Nested JSX folding for `.jsx` files.
- Nested TSX folding for `.tsx` files, including TypeScript syntax.
- Multiline self-closing JSX elements are folded; the root JSX element and its direct children remain expanded.
- Separate **Collapse** and **Expand** commands instead of a single toggle action.
- **Collapse All Structures** and **Expand All Structures** commands for folding or expanding all detected structures, available from the Command Palette.
- Editor toolbar actions for supported languages.
- Keyboard shortcuts for both Collapse and Expand.
- Commands are available from the Command Palette.

## Supported Languages

Foldiva checks the VS Code language ID of the active editor.

| Language | VS Code language ID | Typical file type |
| --- | --- | --- |
| JSON | `json` | `.json` |
| JSON with Comments (JSONC) | `jsonc` | `.jsonc` |
| JSX (JavaScript React) | `javascriptreact` | `.jsx` |
| TSX (TypeScript React) | `typescriptreact` | `.tsx` |

## Commands and Keyboard Shortcuts

| Action | Command Palette | Command ID | Windows/Linux | macOS |
| --- | --- | --- | --- | --- |
| Collapse nested structures | Foldiva: Collapse Nested Structures | `foldiva.collapseNested` | `Ctrl+Alt+Shift+F` | `Cmd+Alt+Shift+F` |
| Expand nested structures | Foldiva: Expand Nested Structures | `foldiva.expandNested` | `Ctrl+Alt+Shift+U` | `Cmd+Alt+Shift+U` |
| Collapse all structures | Foldiva: Collapse All Structures | `foldiva.collapseAll` | — | — |
| Expand all structures | Foldiva: Expand All Structures | `foldiva.expandAll` | — | — |

Shortcuts are active when a text editor has focus and its language ID is supported. They can be changed in VS Code's Keyboard Shortcuts settings.

## Usage

1. Open a JSON, JSONC, JSX, or TSX file in VS Code.
2. To collapse nested structures:
   - Click the **Collapse Nested Structures** action in the editor toolbar, or
   - Run **Foldiva: Collapse Nested Structures** from the Command Palette, or
   - Press `Ctrl+Alt+Shift+F` (`Cmd+Alt+Shift+F` on macOS).
3. To expand the structures targeted by Foldiva:
   - Click the **Expand Nested Structures** action in the editor toolbar, or
   - Run **Foldiva: Expand Nested Structures** from the Command Palette, or
   - Press `Ctrl+Alt+Shift+U` (`Cmd+Alt+Shift+U` on macOS).

**Collapse** always folds the detected nested structures. **Expand** always unfolds the structures previously targeted by Foldiva while the document is unchanged; after an edit, it recalculates the current fold targets. Invoking either command repeatedly does not toggle between the two actions.

**Collapse All Structures** and **Expand All Structures** are independent of the nested commands and do not change their tracked state. They are available from the Command Palette and do not have default toolbar actions or keyboard shortcuts. **Role of public VS Code APIs:** **Expand All Structures** uses VS Code's built-in unfold-all command because the public extension API does not expose individual folded ranges or folding state.

## Installation

Foldiva requires VS Code 1.150 or later.

To install a local VSIX package:

1. If you do not already have a packaged `.vsix` file, build one from the extension source:

   ```bash
   npm install
   npx @vscode/vsce package
   ```

2. Install the generated `.vsix` file using one of these options:
   - In VS Code, open the Extensions view, select the **...** menu, and choose **Install from VSIX...**.
   - From a terminal, run:

     ```bash
     code --install-extension foldiva-0.0.1.vsix
     ```

## Screenshots

No screenshots or GIFs are currently included in the repository.

Useful additions to capture later:

- A before-and-after screenshot of collapsing a deeply nested JSON or JSONC file, with the editor toolbar visible.
- A short GIF showing the Collapse and Expand toolbar actions on a nested JSX or TSX file.
- A screenshot of both Foldiva commands in the Command Palette.

## License

Foldiva is licensed under the [MIT License](LICENSE).
