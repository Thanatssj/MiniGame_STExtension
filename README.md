# MiniGame Extension

A lightweight SillyTavern UI extension that adds a MiniGame entry to the native Extensions menu. The first included game is 2048.

## Current MVP

- Native `MiniGame` entry inside SillyTavern’s `#extensionsMenu` (no floating launcher in ST).
- Standalone preview keeps a floating launcher for browser testing.
- A small game library with category tabs.
- 2048 with keyboard, on-screen controls, and touch/stylus swipe gestures.
- Local best-score saving in the browser.
- A launcher highlight and toast notification when SillyTavern finishes a generation.
- A standalone `preview.html` for testing the UI without SillyTavern.

## Preview

Run the folder through a local web server (for example, VS Code Live Server or `python -m http.server 8000` from this folder), then open `http://localhost:8000/preview.html`. The floating preview launcher appears at the bottom-right corner. A local server is recommended because the preview imports JavaScript modules.

## SillyTavern installation

For a self-managed SillyTavern installation, place this whole folder in the user's extensions directory:

`SillyTavern/data/<user-handle>/extensions/MiniGame_Extension/`

Alternatively, an administrator can install it for all users under the third-party extensions directory. The exact installation method depends on how the SillyTavern instance is hosted and configured.

After installation, enable **MiniGame Extension** from the Extensions panel and reload the page if needed. Open the native Extensions quick menu and select **MiniGame** to launch the game library.

## Add another game

1. Create a new module inside `games/`, for example `games/myGame.js`.
2. Export a mount function that accepts a DOM container and returns a cleanup function.
3. Import that function in `index.js`.
4. Add an entry to the `games` array with an `id`, `title`, `category`, `description`, `icon`, and `mount` function.

Keep game-specific styles prefixed with the game's name to avoid clashes with SillyTavern and other extensions.
