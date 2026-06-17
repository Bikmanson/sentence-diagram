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

> On Linux you need a graphical session. If you are on a headless machine you
> can run it under a virtual display with `xvfb-run -a npm run dev`.

To stop the app, close the window or press `Ctrl+C` in the terminal.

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
