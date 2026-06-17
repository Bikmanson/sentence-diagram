# Architecture

Sentence Diagram is an Electron desktop app for authoring Reed–Kellogg
syntactic diagrams. The user types a sentence (Ukrainian / Russian / English)
annotated with a small set of structural symbols; the app parses those symbols
and renders a live, recursive diagram. There is **no NLP** — grammatical
structure is supplied explicitly by the user.

## Process model

```
┌────────────── Electron main (Node) ──────────────┐
│ main/main.ts        app lifecycle, BrowserWindow  │
│ main/ipc/*          load/save/open/export handlers│
│ main/storage.ts     debounced autosave to userData│
└───────────────▲───────────────────────────────────┘
                │ contextBridge (preload/preload.ts)
                │  → window.electronApi : ElectronBridgeApi
┌───────────────┴───────────────────────────────────┐
│ Renderer (React + TS, Vite)                        │
│  editor/   TextEditor, Toolbar                     │
│  history/  Zustand store, CommitList               │
│  parser/   tokenizer → buildTree   (pure data)     │
│  layout/   layoutEngine            (pure data)     │
│  render/   DiagramCanvas + Konva shapes            │
│  export/   exportJson, exportJpg                   │
└────────────────────────────────────────────────────┘
```

`contextIsolation: true`, `nodeIntegration: false`. The renderer never touches
Node directly; all filesystem / dialog access flows through the typed
`ElectronBridgeApi` exposed by the preload script.

## Core pipeline (runs on every debounced text change)

1. **tokenizer** (`parser/tokenizer.ts`) — raw annotated text → flat token
   stream. Paired symbols share open/close markers, so open vs. close is
   resolved by a toggle stack; imbalance is reported via `isValid`, never
   thrown.
2. **buildTree** (`parser/buildTree.ts`) — token stream → recursive
   `GrammarNode` tree. Point symbols change the role on the current baseline;
   paired open markers recurse into child branches anchored to the preceding
   word. Unclosed spans extend to end-of-input (best-effort partial tree).
3. **layoutEngine** (`layout/layoutEngine.ts`) — `GrammarNode` tree → flat
   `DiagramNode` / `DiagramEdge` graph with absolute coordinates. Children are
   measured first so parent baselines reserve width for nested content; deep,
   wide nesting expands the canvas rather than clipping.
4. **DiagramCanvas** (`render/DiagramCanvas.tsx`) — renders the positioned
   graph with Konva shapes; supports wheel-zoom and click-drag pan.

The `parser/` and `layout/` layers import no React or Konva and are unit-tested
with plain data (`src/renderer/parser/parser.test.ts`).

## Symbol grammar

Defined in `src/renderer/config/symbolMap.json` and consumed through
`config/symbolMap.ts` by both the parser (matchers) and the toolbar (insertable
items). Editing the JSON changes parsing and toolbar behavior together.

| Symbol      | Type   | Meaning                                  |
| ----------- | ------ | ---------------------------------------- |
| `\|`        | point  | subject / verb boundary (vertical)       |
| `/`         | point  | verb / direct object (left diagonal)     |
| `\`         | point  | indirect object (branch below verb)      |
| `!…!`       | paired | modifier (drops on a stem)               |
| `!!…!!`     | paired | subordinate clause (recursive, vertical) |
| `\\…\\`     | paired | prepositional phrase (recursive, diag.)  |
| `&…&`       | paired | conjunction (dashed connector)           |

## Persistence

The full `DiagramDocument` (current text, undo/redo stacks, commits) is
autosaved to `userData/autosave.json` via a debounced write (~500ms renderer +
~500ms main) and reloaded on launch. The schema lives in
`src/shared/documentSchema.ts` and is authoritative.

## Build & run

- `npm run dev` — Vite renderer (HMR) + `tsc -w` for main/preload + Electron.
- `npm run build` — `vite build` (→ `dist/`) and `tsc` (→ `dist-electron/`).
- `npm run package:{mac,win,linux,all}` — electron-builder
  (dmg / nsis / AppImage+deb).
- `npm test` — Vitest over the pure parser/layout layers.
