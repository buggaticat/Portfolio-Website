# Keystatic image paths and ProjectFigure (Keystatic 0.6.10, checked 2026-12-04)

- **Keystatic saves a collection entry's image in a folder named after the entry.** For the project `figure` field (`directory: 'src/assets/projects'`, `publicPath: '../../assets/projects/'`), an upload lands at `src/assets/projects/<slug>/figure.<ext>` and the YAML gets `figure: ../../assets/projects/<slug>/figure.<ext>` (`getSrcPrefix` in `@keystatic/core`).
- **`ProjectFigure.astro` globs `/src/assets/projects/**/*` and matches on the path after `assets/projects/`**, so it finds editor uploads, and two projects that both upload `figure.png` don't collide.
- **Put a hand-added figure where Keystatic would**: `src/assets/projects/<slug>/figure.<ext>`. A file anywhere else still builds, but the editor shows the field empty, and saving the entry there drops `figure` from the YAML.
