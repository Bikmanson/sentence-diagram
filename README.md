# Sentence Diagram

A cross-platform desktop app for creating **Reed–Kellogg style syntactic
(sentence) diagrams**. Type a sentence in Ukrainian, Russian, or English, mark
its grammatical structure with a few symbols, and a live diagram is rendered
next to the text. There is no auto-parsing — you supply the structure
explicitly, so you stay in full control.

![two-panel editor: annotated text on the left, live diagram on the right]

## Requirements

- **Node.js 18+** and **npm** (Node 20 LTS recommended)
- A desktop OS: macOS, Windows, or Linux

Check your versions:

```bash
node -v
npm -v
```

## Run the app (development)

```bash
# 1. install dependencies (first time only)
npm install

# 2. launch the app with hot-reloading
npm run dev
```

`npm run dev` starts three things together and opens the Electron window
automatically:

- the Vite dev server for the React UI (with hot reload),
- a TypeScript watcher that compiles the Electron main/preload process,
- the Electron app itself, pointed at the dev server.

> The full desktop app needs a real graphical session. On a **headless machine,
> GitHub Codespace, or remote container** there is no display (and Electron's
> native GUI libraries are usually missing — e.g. `libatk-1.0.so.0`), so
> `npm run dev` cannot open a window. Use the browser mode below instead.

To stop the app, close the window or press `Ctrl+C` in the terminal.

## Run in a browser (GitHub Codespaces / no display)

The editor, parser, layout, live diagram, undo/redo, and commits are all plain
web code — only file persistence and export use Electron. So you can run **just
the UI in a browser** with no desktop window:

```bash
npm install      # first time only
npm run dev:web   # starts Vite on http://localhost:5173 (bound to 0.0.0.0)
```

In a Codespace, open the **Ports** tab and click the forwarded URL for port
**5173** (or accept the "Open in Browser" toast). The app loads in your browser.

What works in browser mode:

- ✅ Typing/annotating, the live diagram, zoom/pan, toolbar, undo/redo, commits
- ✅ Autosave + reload — persisted to the browser's `localStorage`
- ✅ **Export as JSON / JPG** — downloaded as normal browser files

What's different from the desktop build:

- "Open JSON…" (the native open-file picker) is desktop-only and is a no-op in
  the browser.
- Persistence is per-browser `localStorage` instead of a file in your user-data
  folder.

> Want the *actual* Electron window in a Codespace anyway? You'd have to
> `apt-get install` Electron's GUI libraries, run it under `xvfb`, and view it
> through a VNC/noVNC bridge. The browser mode above is far simpler and shows
> the same UI.

## Using the app

The window has two panels:

- **Left — Text editor + toolbar + history.** Type your annotated sentence
  here. Toolbar buttons insert symbols at the caret. Below the editor are
  Reset / Undo / Redo / Commit / Export and your commit list.
- **Right — Diagram canvas.** A read-only, live diagram. Scroll to **zoom**
  and click-drag to **pan** (it grows as your sentence gets deeper).

### Symbols

| Type this | Means                          | Example                         |
| --------- | ------------------------------ | ------------------------------- |
| `\|`      | subject / verb boundary        | `Я\|кажу`                       |
| `/`       | verb / direct object           | `кажу/вам`                      |
| `\`       | indirect object                | `дав\книгу`                     |
| `!…!`     | modifier (adjective/adverb)    | `Ісус\|!швидко! говорить`       |
| `!!…!!`   | subordinate clause (recursive) | `кажу !!що Ісус\|говорить!!`    |
| `\\…\\`   | prepositional phrase           | `говорить \\в храмі\\`          |
| `&…&`     | conjunction                    | `кіт &і& пес`                   |

Paired symbols can nest to any depth. Try this full example in the editor:

```
Я|кажу/вам !!що Ісус|говорить!! \\в храмі\\
```

While you are mid-typing, unbalanced symbols are fine — a small ⚠ warning
appears and the diagram keeps rendering a best-effort version instead of
crashing.

### Keyboard shortcuts

- **Undo:** `Ctrl/Cmd + Z`
- **Redo:** `Ctrl/Cmd + Shift + Z` (or `Ctrl + Y`)

### History & saving

- Everything (current text, undo/redo history, and commits) is **autosaved
  continuously** and reloaded the next time you open the app — there is no
  manual save.
- **Commit** names a snapshot of the current text; you can rename (✎) or delete
  (🗑) commits, and click a commit to load it back.
- **Reset** reverts the editor to the text you started this session with.
- **Export** writes the full document as **JSON** or a snapshot of the diagram
  as **JPG**, and can re-open a previously exported JSON file.

## Build a distributable installer

```bash
npm run package:mac      # .dmg (macOS)
npm run package:win      # .nsis installer (Windows)
npm run package:linux    # AppImage + .deb (Linux)
npm run package:all      # all three (needs a suitable host/CI)
```

Build each target on (or for) its own platform. Output is written to the
`release/` directory.

## Other useful commands

```bash
npm run build       # compile renderer (dist/) and main process (dist-electron/)
npm run typecheck   # type-check both the renderer and the main process
npm test            # run the parser + layout unit tests (Vitest)
```

## Project layout

```
src/
  main/        Electron main process (window, IPC handlers, autosave)
  preload/     contextBridge API exposed to the renderer
  renderer/    React UI
    config/    symbolMap.json — edit to change the symbol grammar
    parser/    text → token stream → recursive grammar tree (pure, tested)
    layout/    grammar tree → positioned diagram graph (pure, tested)
    render/    Konva canvas + shape components
    editor/    text editor + toolbar
    history/   Zustand store + commit list
    export/    JSON / JPG export
  shared/      document schema shared across processes
```

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for a deeper tour of how the pieces
fit together.
