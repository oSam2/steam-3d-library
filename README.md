# Steam 3D Library

A [Millennium](https://steambrew.app/) plugin inspired by classic physical PC game cases, turning the Steam Library grid into 3D cases you can grab and rotate.

It uses pure CSS 3D transforms instead of WebGL to stay light on memory and CPU, and generates a matching spine and back cover for each game using its Steam Store data (synopsis in your language, screenshots, tags, and minimum requirements).

### Fullscreen View
![Fullscreen View](images/image.jpg)

### Left
![Left](images/image-1.jpg)

### Right
![Right](images/image-2.jpg)

### Medium Size
![Medium Size](images/image-3.jpg)

## What it does

- Replaces flat covers in the library grid with 3D cases (works with Small, Medium, and Large grid sizes).
- Drag any cover on the grid to rotate it in 360°, or quick-click to open the game normally.
- Click `⤢ 3D` on hover to inspect the case in a larger modal (scroll to zoom, double-click to reset, `Esc` to close).
- Optional auto-spin on hover in the plugin settings.

## Install

Requires [Millennium](https://docs.steambrew.app/) and [Node.js](https://nodejs.org/).

```bash
git clone https://github.com/osam2/steam-3d-library.git
cd steam-3d-library
npm install
npm run build
```

This builds `com.steam3d.library.star` and copies it straight into your Steam Millennium plugins folder. Open Steam, go to Millennium Settings → Plugins, and enable **Steam 3D Library**.
