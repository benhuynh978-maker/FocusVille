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

Run everything with:

```
npm test
```

`tests/test-*.js` are standalone Node scripts (each can also be run alone, e.g. `node tests/test-walk.js`). Most check the game logic in `Game chính - Copy/js/`; `test-chat-proxy.js` checks the Groq proxy (`netlify/functions/chat.js`) against a mocked `fetch` — it never calls Groq.

## AI Buddy proxy & deployment (Netlify)

The AI Buddy widget (`AI/`) calls `POST /api/chat` → `netlify/functions/chat.js` → Groq. The key never reaches the browser.

| Env var (Netlify → Site settings → Environment variables) | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | yes | Groq API key used by the proxy |
| `ALLOWED_ORIGIN` | no | Extra allowed origins, comma-separated. The production site and its deploy previews (`poetic-jelly-3924ef.netlify.app`) are allowed by default |

The proxy rejects requests with a missing/foreign `Origin`, oversized or malformed `messages`, and more than 20 requests/minute per IP. That rate limit is **best-effort only** (per warm function instance). For a hard limit use Netlify's built-in rate limiting (declared in a function's exported `config`; requires the function's v2 API).

On `localhost` / `127.0.0.1` / `file:` the widget skips the proxy and calls Groq directly with `BuddyConfig.cloudKey` in `AI/buddy.js` (a placeholder in git — do not commit a real key there).

### Not shipped yet: Gemini AI Chat page + voice calls

The "AI Chat" page, text chat and voice-call code (`src/js/gemini-chat.js`) call Gemini **directly from the browser** with a key from the gitignored `src/js/gemini-key.local.js`. That file is not deployed, so the feature does nothing on the live site, and it must not be exposed publicly as is: before enabling it, route Gemini through a Netlify Function the same way as Groq. The self-hosted Piper voice files (`assets/vendor/`, `assets/voices/`) are gitignored for the same "not published yet" reason.

## Notes

- `index.html`, `service-worker.js`, and `manifest.webmanifest` stay at the project root — the service worker's cache scope covers the whole site and must be registered from root.
- `Game chính - Copy/` is the active pixel-farm game module loaded by the dashboard (`src/js/dashboard.js` → `GAME_URL`) and by the `tests/` and `src/views/preview-*.html` scripts — it is not a stale backup.
