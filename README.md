# daat-locus-site

Source for [daat-locus.shadow3.work](https://daat-locus.shadow3.work), the website of
[Daat Locus](https://github.com/shadow3aaa/DaatLocus) (`dl-next`).

Plain HTML, CSS, and JavaScript built with Vite. Bun is the package manager and script runner.

```sh
bun install --frozen-lockfile
bun run dev      # local dev server
bun run build    # static output in dist/
bun run preview  # serve dist/
```

The main `DaatLocus` repository's GitHub Pages workflow builds this site into `/` and bundles the WebAssembly + `v86` Linux web client into `/app/`.

- `index.html` — page structure, inlined SVG icons, and English copy
- `src/i18n.js` — Simplified Chinese copy and interactive workbench strings
- `src/main.js` — theme/language toggles, copy controls, and workbench interactions
- `src/style.css` — styles and light/dark tokens
- `DESIGN.md` — architecture and visual notes

Apache-2.0.
