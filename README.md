# Jotter

A Jupyter-style notebook for writing documents and notes. Same feel as Jupyter (file browser, cells, command/edit modes), but no kernels and no code execution. No runtime dependencies; needs Node 18+. The bundled Excalidraw editor adds a development-only build step.

Everything runs locally and offline: the editors, Mermaid renderer, fonts, themes, syntax highlighting and PNG/SVG export are all served from this folder with no CDN or internet access needed. Only external content you explicitly add (web links, embedded pages, YouTube/Vimeo media) and Excalidraw's optional online library catalog need internet; imported Excalidraw libraries are stored in the browser and keep working offline.

## Install and run

    cd jotter
    npm link            # once; gives you the `jotter` command everywhere
    cd ~/any/folder
    jotter              # serves the current folder and opens your browser

Without linking: `node /path/to/jotter/bin/jotter.js` from the folder you want to serve.
Options: `jotter [folder] [-p 8888] [--no-browser] [--no-token] [--host 127.0.0.1]`

The terminal prints a link with an access token (like Jupyter). Only that link can read or edit your files.

## Blocks

Markdown, Rich text (basic formatting with pasted images), Code (highlighted, never run), Mermaid diagram, Excalidraw diagram, Image, Video (file, YouTube, Vimeo), Audio, Callout, To-do list, Table, HTML (sandboxed, no scripts), Embed (web page or PDF), Contents (auto table of contents), Divider.

Rich text supports bold, italic, underline, strikethrough, lists, links and images. Paste a screenshot or drag an image into the block and it is uploaded for you.

Mermaid diagrams are rendered locally by the bundled `public/mermaid.min.js` (Mermaid 12.3.0, MIT licence in `public/mermaid.LICENSE`); no network access is needed. Diagrams show a rendered preview by default, like Markdown: double-click a diagram (or press Enter on it) to edit the source, then press Shift+Enter, Ctrl+Enter or click **Run** to render it; Shift+click a rendered diagram to render it again. Diagrams are cached as SVG so HTML export and print work offline, and Markdown export writes a readable fenced `mermaid` code block.

Excalidraw diagrams open a full freeform canvas: double-click an empty or existing diagram (or press Enter / use the pencil button) to draw, then **Save diagram**. The scene is stored in the notebook and a cached SVG is used for previews, HTML export, print and Markdown export (which writes the SVG into `<notebook>_assets/`). The Excalidraw editor is bundled locally in `public/excalidraw-assets`, so drawing works fully offline; imported Excalidraw libraries are saved in the browser and persist across sessions. Maintainers can rebuild the editor bundle with `npm install` and `npm run build:excalidraw` after upgrading the dev dependencies.

Diagrams can also stand on their own: choose **New → Diagram** in the file browser. A standalone diagram is saved as a native `<name>.excalidraw` file next to your notebooks, opens in a full-window Excalidraw editor, autosaves every 15 seconds, and saves with Ctrl+S or the Save button. Standalone diagrams can be renamed, duplicated, downloaded and moved to the trash like any other file.

Mermaid diagrams can be standalone files too: choose **New → Mermaid Diagram** to create a `<name>.mermaid` file with its own pannable, zoomable infinite canvas. The code panel stays collapsed on the left by default; open it with **Code**, edit the Mermaid source, and render automatically, with Ctrl+Enter, or with **Render**. Diagrams autosave and can be exported as **PNG** or **SVG** images from the top bar. Rendering and image export run entirely in the browser using the local Mermaid bundle and system fonts, with no network requests. Standalone Mermaid files can be renamed, duplicated, downloaded and moved to the trash like any other file.

Uploaded or pasted media is stored in `<notebook>_assets/` next to the notebook and follows it on rename, duplicate and delete.

## Appearance

Open **Appearance** from the settings icon in the top bar, the View menu, or Ctrl+, to tune how Jotter looks. The choice is saved in the browser and applies to every folder and notebook; the sun/moon button switches between your last light and dark themes.

- **Themes** — 22 light and 22 dark palettes, including One Light, GitHub Light, Solarized Light, Catppuccin Latte, Bluloco Light, One Dark Pro, Tokyo Night, Monokai, Dracula, Nord, Gruvbox, Catppuccin Mocha, GitHub Dark, Bluloco Dark and Solo Leveling (light and dark, styled after the System interface). Scroll the panel for the full set.
- **Colors** — override individual colors for the current theme: page and document backgrounds, body and muted text, headings **H1 through H6 individually**, bold text, links, blockquotes, code and inline-code backgrounds, table headers, borders, highlights, selection and the accent colors. Every theme keeps its own overrides; the undo button beside a color restores the theme value.
- **Fonts** — pick separate font stacks for text, headings, code and the interface, and set the text size, heading scale and code size independently. Choose a preset, **scan for the font families installed on your system** (Chrome/Edge ask for permission once), or type any family name under “Custom font family…”. Fonts and sizes apply to every theme, need no download, and "Reset fonts & sizes" restores the defaults.

Mermaid diagrams keep Mermaid's own light/dark styling rather than the Jotter palette, so diagrams look the same as before regardless of the selected theme. Excalidraw previews use a light canvas and are inverted automatically in dark themes.

## Keys

Esc = command mode, Enter = edit. A/B insert above/below, DD delete, C/X/V copy/cut/paste, Z undo, M/Y Markdown/code, 1-6 heading level, Shift+Enter next block, Alt+Up/Down move, Ctrl+S save, Ctrl+K command palette, Ctrl+, appearance settings, H all shortcuts.

## Files and export

- Notebooks are plain JSON `.jot` files; standalone Excalidraw diagrams are native `.excalidraw` JSON files; standalone Mermaid diagrams are plain text `.mermaid` files (legacy `.mmd` files are also recognized). Notebooks and diagram files autosave.
- Export: self-contained HTML (images and diagrams inlined), Markdown (saved beside the notebook, with Excalidraw SVGs written to `<notebook>_assets/`), or Print / Save as PDF.
- Deleting moves items to a hidden `.jotter-trash/` folder in the served directory.
