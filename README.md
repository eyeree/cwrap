# Comment Wrapper (CWrap)

A VS Code extension that wraps comments at a specified column as you type or on-demand. Supports doc comments (`/** ... */`) and allows adding new languages via configuration.

## Features

- **Auto-wrap** — comments wrap automatically as you type past the configured column
- **On-demand wrap** — wrap the comment block at your cursor with `Alt+Q` or the command palette
- **Wrap entire file** — re-wrap all comments in the current file at once
- **Doc comment support** — properly handles `/** ... */` blocks, preserving the opening and closing lines
- **Configurable languages** — ships with defaults for JS, TS, Python, Ruby, Shell, C, C++, Java, Rust, Go, CSS, HTML, and Lua; add more via settings

## Commands

| Command | Keybinding | Description |
|---------|------------|-------------|
| `CWrap: Wrap Comment` | `Alt+Q` | Wrap the comment block at the cursor |
| `CWrap: Wrap All Comments in File` | | Wrap every comment block in the file |

## Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `cwrap.column` | `80` | Column at which to wrap comments |
| `cwrap.autoWrap` | `true` | Wrap comments automatically as you type |
| `cwrap.languages` | *(see below)* | Language comment syntax definitions |

### Adding a language

Add entries to `cwrap.languages` in your `settings.json`. Each language key is a VS Code language identifier. Provide any combination of `lineComment`, `blockCommentStart`, and `blockCommentEnd`:

```json
{
  "cwrap.languages": {
    "haskell": {
      "lineComment": "--",
      "blockCommentStart": "{-",
      "blockCommentEnd": "-}"
    }
  }
}
```

## Build and install locally

### Prerequisites

- Node.js (v18+)
- npm
- VS Code

### Build

```sh
npm install
npm run compile
```

### Run in development (F5)

Open this folder in VS Code and press **F5**. This launches an Extension Development Host with the extension loaded. Changes are picked up after recompiling (`npm run compile` or the default `Ctrl+Shift+B` watch task).

### Package and install as a VSIX

1. Package the extension:

   ```sh
   npm run package
   ```

   This produces a file like `cwrap-0.0.1.vsix`.

2. Install the VSIX into VS Code:

   ```sh
   code --install-extension cwrap-0.0.1.vsix
   ```

3. Reload VS Code. The extension is now active.

To uninstall later:

```sh
code --uninstall-extension cwrap.cwrap
```

## Running tests

```sh
npm run compile
npm test
```
