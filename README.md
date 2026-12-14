# OrtresWeb

**English** · [Tiếng Việt](README.vi.md)

The landing page for **Ortres**: an introduction and a place to download the app.

For now it is only a static website, nothing more. It opens with a short water-drop intro. The first section shows a
glowing jellyfish among a school of fish, with install commands and download buttons for Windows, macOS and Linux.
A short section explains how it works and lists the supported agents. The footer is a cliff scene at sunset. Everything is drawn with WebGL2 as halftone dots.

No backend, no accounts, no data collection.

## Run it

Requires Node 20 or later.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # outputs dist/, deploy it to any static host
npm run preview   # preview the build
npm test          # run the tests
```

## Before going live

Edit `src/config.js`:

- `INSTALL`: the install commands shown in the hero (curl, PowerShell, npx), taken from Ortres's install guide.
- `DOWNLOADS`: the download link for each OS. These are `#` for now, so the download button does not go anywhere yet.
- `JELLY_VIDEO`: the jellyfish clip streams straight from Pexels. Save a copy under `public/assets/` and point `src`
  at it.

## Documentation (in Vietnamese)

- [docs/structure.md](docs/structure.md): folder layout, how the page runs, and where to change what
- [docs/rules.md](docs/rules.md): coding rules for the project
