# FocusVille

A gamified study-tracking web app ("study sessions → cozy pixel-village adventure") with an AI study-buddy widget and offline/PWA support.

## Tech Stack

- Vanilla HTML / CSS / JavaScript (no framework, no bundler for the main site)
- Service Worker + Web App Manifest for offline/PWA support
- Node.js for the test/build-utility scripts (`tests/`, `assets/icons/make-icons.js`)
- Netlify Functions (`netlify/functions/`) for server-side AI chat proxying
- `@mlc-ai/web-llm` for in-browser LLM inference (AI buddy widget)

## Project Structure

```
.
├── index.html              # Landing page (entry point)
├── service-worker.js       # PWA offline cache (root scope required)
├── manifest.webmanifest    # PWA manifest
├── package.json
├── netlify.toml            # Netlify build/redirect config
│
├── assets/
│   ├── images/              # Hero.png, 2building.png, avatar-default.svg
│   └── icons/                # PWA icons + make-icons.js generator
│
├── src/
│   ├── css/                  # style.css, dashboard.css, offline-ready.css
│   ├── js/                   # main.js, dashboard.js, maze-gen.js, offline-ready.js
│   └── views/                # dashboard.html, preview-decor.html, preview-flowers.html
│
├── tests/                  # Node-based sanity checks for game logic
│   └── test-*.js
│
├── AI/                      # AI study-buddy widget (chat UI, web-llm integration)
├── netlify/functions/       # Serverless chat API proxy
└── Game chính - Copy/       # Pixel-farm game module, embedded via iframe in the dashboard
```

## Running Locally

Serve the project root with any static file server (a service worker requires `https://` or `localhost`), e.g.:

```
npx serve .
```

Then open `index.html`.

## Tests

The scripts in `tests/` are standalone Node checks against the game logic in `Game chính - Copy/js/`:

```
node tests/test-walk.js
node tests/test-buildings.js
# etc.
```

## Notes

- `index.html`, `service-worker.js`, and `manifest.webmanifest` stay at the project root — the service worker's cache scope covers the whole site and must be registered from root.
- `Game chính - Copy/` is the active pixel-farm game module loaded by the dashboard (`src/js/dashboard.js` → `GAME_URL`) and by the `tests/` and `src/views/preview-*.html` scripts — it is not a stale backup.
