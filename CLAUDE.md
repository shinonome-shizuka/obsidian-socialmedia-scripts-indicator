# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

This is an Obsidian plugin that displays a time ruler at the end of each line, showing estimated spoken video duration based on CJK (Chinese/Japanese/Korean) character count. The plugin uses CodeMirror 6 decorations to render inline time markers like `[00:05]` that update in real-time as you edit.

## Build commands

```bash
npm install              # Install dependencies
npm run dev             # Watch mode - compiles src/main.ts → main.js on changes
npm run build           # Production build (type check + bundle)
npm run lint            # Run ESLint
```

**Important**: After making changes, reload the plugin in Obsidian (Settings → Community plugins → reload) or use the hot-reload plugin.

## Architecture

### Module structure

```
src/
├── main.ts                 # Plugin lifecycle (onload, settings, commands)
├── settings.ts             # Settings UI with Obsidian Setting API
├── timeCalculator.ts       # Time calculation logic (CJK counting, pauses)
└── timeRulerExtension.ts   # CodeMirror 6 ViewPlugin for rendering markers
```

### Data flow

1. **Settings propagation**: When settings change, `main.ts:saveSettings()` calls `updateGlobalSettings()`, which updates a module-level variable in `timeRulerExtension.ts` (no Facet/StateField - simpler pattern for this plugin).

2. **Tag filtering**: `main.ts:updateCurrentFileTags()` reads file metadata from `app.metadataCache.getFileCache()` and updates tags via `updateCurrentFileTags()`. The plugin only shows time markers on files with matching tags (if `requiredTag` is set).

3. **Decoration pipeline**: `timeRulerPlugin.buildDecorations()`:
   - Detects YAML frontmatter (lines between `---` markers) and skips them
   - Calculates cumulative times using `calculateCumulativeTimes()`
   - Creates `TimeMarkerWidget` for each line
   - Returns `DecorationSet` applied by CodeMirror

### Time calculation algorithm

Located in `timeCalculator.ts`:

- **CJK characters**: Count as 1 unit each (Unicode ranges include Chinese, Japanese Hiragana/Katakana, Korean Hangul)
- **Latin characters/numbers**: Count as 0.4 units (spoken faster)
- **Spaces**: Not counted at all
- **Pauses**: Added every N lines (configurable via `pauseInterval`)
- **Formula**: `(effectiveChars / speakingRate) × 60` seconds

Index conversion is critical: CodeMirror uses 1-based line numbers, arrays use 0-based. When `yamlEndLine = 0` (no YAML), use `i - 1` for content index.

### Display interval implementation

The `showInterval` setting controls how often markers appear. Important: interval is based on **actual displayed content lines**, not array positions. A `displayCounter` only increments for non-empty lines that pass all filters, so empty lines don't count toward the interval.

## CodeMirror 6 patterns

- **ViewPlugin.fromClass**: Used for stateful decorations that update on doc/viewport changes
- **WidgetType**: Base class for inline DOM elements (time markers)
- **Decoration.widget()**: Creates widget decorations, `side: 1` places at line end
- **Decoration.set(ranges)**: Creates decoration set from range array
- **Line iteration**: Use `for (let i = 1; i <= doc.lines; i++)` and `doc.line(i)` - viewport.from/to are byte positions, not line numbers

## Known issues & workarounds

1. **CSS not loading**: Obsidian sometimes fails to load `styles.css`. The `TimeMarkerWidget.toDOM()` method includes inline styles as fallback.

2. **Type conflicts**: `Range<Decoration>` conflicts with DOM `Range`. Use inferred types (`const ranges = []`) instead of explicit annotations.

3. **Settings not updating**: ViewPlugin instances don't auto-rebuild on settings change. The plugin uses a global settings variable pattern for simplicity.

## esbuild externals

The bundler excludes Obsidian and CodeMirror packages (they're provided by the app). When adding new CodeMirror imports, add to externals in `esbuild.config.mjs`:

```js
external: [
  "obsidian",
  "@codemirror/state",
  "@codemirror/view",
  // ... other codemirror packages
]
```

## Testing time calculation

To verify time estimates manually:
1. Open a script document in Obsidian
2. Check console for "TimeRuler: Displayed X time markers"
3. Final marker shows total estimated duration
