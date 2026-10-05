# PROMPT — "Pastel Valley": Game nông trại pixel cozy trên web

**Cách dùng:** Copy toàn bộ nội dung bên dưới đường kẻ vào AI coding tool của bạn (Claude, ChatGPT, Cursor, Bolt, v0…). Prompt viết bằng tiếng Anh để mọi tool hiểu chính xác nhất; chữ hiển thị **trong game** đã được yêu cầu là tiếng Việt.

---

You are a senior HTML5 game developer specializing in 2D pixel-art games rendered on Canvas. Build a complete, polished, cozy farming game inspired by Stardew Valley, delivered as **ONE self-contained `index.html` file** (HTML + CSS + vanilla JavaScript, Canvas 2D). Zero external assets, zero libraries, zero fonts, zero network requests. The game must run by simply double-clicking the file. If anything is ambiguous, pick the simplest cozy option — do not ask questions; output the full working file. If your response gets cut off, continue from the exact cut point when the user says "continue".

## 1. Concept

A relaxing top-down pixel farm. The player walks around a soft green meadow, tills soil, grows crops, builds pastel cottages / barns / windmills, and raises pets. No combat, no fail states, no death — pure cozy vibes. Exactly **THREE core features**: (1) Building, (2) Gardening, (3) Pets — plus the minimal shop/inventory/economy glue they require. Nothing more.

## 2. Art direction — CRITICAL, match exactly

Visual target: a soft, dreamy, **desaturated pastel** pixel-art farm — pale teal sky mood, cream clouds, sage-green grass, cream cottages with terracotta or teal roofs, a dusty-red barn, a white windmill. Storybook-calm, slightly faded, like a lo-fi illustration.

Hard rules:

- **NO pure black, NO saturated colors anywhere.** Outlines (if used) are soft warm brown `#6b5d52` or a darker shade of the fill color — never `#000`.
- Soft rounded pixel shapes; gentle 1-px highlights/shadows; light dithering for texture on clouds and roofs.
- Everything low-saturation. If a color looks vivid, desaturate it.

**Exact palette — use only these values or very close neighbors:**

```
SKY_LIGHT   #c6dbd5    GRASS_BASE  #a9c694    CREAM_WALL  #f1e8d4
SKY_DEEP    #b4cec7    GRASS_DARK  #97b683    ROOF_RED    #c97f70
CLOUD       #f4efdf    GRASS_LIGHT #b8d2a4    ROOF_RED_DK #b06a5e
CLOUD_HI    #fbf8ec    SOIL_TILLED #b59a7d    ROOF_TEAL   #84ada0
CLOUD_SHDW  #e3decb    SOIL_WET    #9c8268    ROOF_TEALDK #6f988c
WOOD        #9b8268    PATH        #d9c9a8    BARN_RED    #c4756b
WOOD_DARK   #7a6450    WHEAT_GOLD  #e3cc8f    WINDMILL    #efe9d8
TREE        #8db483    FLOWER_PINK #e8b9b3    SILO_GREY   #cfd2c8
TREE_DARK   #79a071    FLOWER_WHT  #f7f3e6    OUTLINE     #6b5d52
UI_PANEL    #f4efdf    UI_BORDER   #9b8268    UI_TEXT     #5f5346
WATER_PALE  #a8cbc7    HEART_PINK  #d98f86    COIN_GOLD   #d9b86a
CARROT_ORG  #d99a6e    PLAYER_SKIN #f0dcc3    PLAYER_HAIR #8a6f57
```

- The reference mood is a side-view illustration; **translate it into a top-down ¾ view (Stardew-style)**: buildings show their front facade plus a hint of roof depth, using the exact same colors and proportions.
- Building designs to reproduce faithfully: small cream cottage with terracotta roof + chimney; cream cottage with teal roof; dusty-red barn with teal gambrel roof and an X-pattern door; white windmill with brown cap and 4 slowly rotating blades; grey silo with teal dome; simple wooden post fences; round fluffy trees; golden wheat strips.
- Ambience polish: tiny 2–4 px pink/white flowers scattered randomly on grass tiles; 2–3 grass-tuft tile variants; slow-drifting translucent cloud shadows across the map; an occasional butterfly particle; chimney smoke puffs from cottages.

## 3. Tech requirements

- Internal resolution **480×270**, scaled to fill the window (prefer integer scaling, center with letterbox). `ctx.imageSmoothingEnabled = false` and CSS `image-rendering: pixelated` — pixels must stay crisp.
- Tile size **16×16 px**. World size **64×40 tiles**. Camera follows the player, clamped to world bounds, with slight smoothing (lerp).
- All sprites defined **in code** as small 2D arrays of palette indices (or compact strings), pre-baked to offscreen canvases at boot. No image files, no base64 images.
- `requestAnimationFrame` game loop with delta time, stable 60 fps.
- Render layers in order: ground → tilled soil & crops → buildings/trees and player/pets **y-sorted together** (player can walk behind buildings) → particles → cloud shadows → UI. UI may be DOM overlay or canvas.
- Save/load via `localStorage` key `pastel_valley_save`: autosave every 20 s and on tab hide; load on boot; "New game" button resets. If localStorage is unavailable, fall back to in-memory silently.
- Optional but nice: tiny WebAudio blips (plant, harvest, coin, heart) generated in code, with a mute toggle.
- Optional mobile support: if touch detected, show a simple virtual joystick + one action button.

## 4. World, player & controls

- World: open sage-green meadow with the ambience above. **Pre-placed at start** so it instantly looks like the reference: the player's starter cottage (red roof, cannot be demolished), 3–4 trees, a short fence segment, scattered flowers. Everything else is buildable space.
- Player: small pixel villager ~10–14 px tall (cream skin `PLAYER_SKIN`, soft brown hair), 2-frame walk animation, 4 directions, speed ~80 px/s.
- Controls (keyboard): **WASD / Arrows** move · **E or Space** use selected hotbar item on the faced tile (highlight the faced tile subtly) · **mouse click on an adjacent tile** does the same · **1–9** select hotbar slot · **Q** toggle Build mode · **B** open Shop · **Esc** close menus / pause panel.
- Starting state: **100 coins**, hotbar contains Hoe, Watering can, 5× Turnip seeds. Empty hand (no item selected) is used for harvesting and petting.

## 5. Feature 1 — Gardening ("Làm vườn")

Loop: till grass with the **Hoe** → tile becomes `SOIL_TILLED` → select **seeds** and plant → **water** with the Watering can (tile darkens to `SOIL_WET`) → crop advances through **4 growth stages**, each stage advancing only after its timer elapses **and** the tile was watered during that stage (watering resets each new stage; unwatered crops pause, never die) → final stage gently bobs 1 px and sparkles → harvest with empty hand → crop goes to inventory → sell at the Shop.

| Crop (in-game VN name) | Seed cost | Time per stage (watered) | Sell price | Sprite notes |
|---|---|---|---|---|
| Củ cải (Turnip) | 10 | 8 s | 18 | round white-pink root, small green leaves |
| Lúa mì (Wheat) | 15 | 10 s | 28 | `WHEAT_GOLD` stalks, sways 1 px |
| Cà rốt (Carrot) | 18 | 12 s | 35 | `CARROT_ORG` top peeking from soil |
| Hoa hồng phấn (Pink flower) | 30 | 16 s | 62 | `FLOWER_PINK` bloom, prettiest sprite |

Each stage must have a visually distinct sprite (sprout → small → mature → harvestable). Watering can has infinite water (cozy). Show small droplet particles when watering and a sparkle + floating "+N xu" text when selling.

## 6. Feature 2 — Building ("Xây nhà")

- Press **Q** or the "Xây" button → a side palette panel lists buildables with pixel icon, name, price.
- Selecting one shows a **grid-snapped ghost preview** following the mouse (or the player's faced tiles when using keyboard): translucent **green tint if valid** (all covered tiles are empty grass AND player can afford it), **red tint if invalid**. Click / E to place; coins deducted; soft "thump" scale-pop animation.
- **Demolish tool** in the same panel: click an owned building → refund 50 % (starter cottage cannot be demolished).
- Buildings block movement (except Path). Fences auto-connect to adjacent fences.

| Buildable | Cost | Footprint | Notes |
|---|---|---|---|
| Hàng rào gỗ (Fence) | 5 | 1×1 | auto-connects, `WOOD` posts |
| Đường đất (Path) | 2 | 1×1 | walkable, `PATH` color |
| Luống hoa (Flower bed) | 12 | 1×1 | decor |
| Cây xanh (Tree) | 15 | 1×1 (2×2 canopy visual) | decor |
| Nhà mái đỏ (Red-roof cottage) | 250 | 4×3 | reference design, chimney smoke |
| Nhà mái xanh (Teal-roof cottage) | 250 | 4×3 | reference design |
| Si-lô (Silo) | 300 | 2×3 | grey body, teal dome |
| Chuồng (Barn) | 400 | 5×4 | **required to adopt pets**; X-door, teal gambrel roof |
| Cối xay gió (Windmill) | 600 | 3×4 | blades rotate continuously; passive +2 coins / 30 s |

## 7. Feature 3 — Pets ("Nuôi pet")

- Adopt in the Shop's **Pets tab**, unlocked only after a Barn exists (locked rows show "Cần có Chuồng"). New pets spawn beside the Barn with a cute auto-generated Vietnamese name (e.g., "Mochi", "Bông", "Susu").
- Stats per pet: **Hunger 0–100** (decays ~1 point / 5 s) and **Happiness 0–100**.
- **Feed**: buy "Thức ăn pet" (5 coins) in the Shop, select it in the hotbar, press E on a pet → hunger = 100, +10 happiness, heart burst particles.
- **Pet/stroke**: empty hand + E on a pet → +8 happiness (per-pet 20 s cooldown), hearts.
- Hunger < 30 → "!" bubble above the pet and happiness slowly drains; otherwise happiness drifts down very slowly (pets want daily attention).
- Clicking a pet opens a small popup: name, **hearts = happiness/20 (0–5 ♥)**, hunger bar.
- AI state machine: idle ↔ wander (random nearby walkable tile, gentle pathing) ↔ sleep (Zzz particle after long idle; the cat naps often) ↔ follow (dog only, when happiness ≥ 80, stays within ~6 tiles of player). 2-frame walk anim, 1-frame sleep pose. Pets never die and never run away.

| Pet | Price | Special |
|---|---|---|
| Gà (Chicken) | 80 | lays an egg every 45 s while happiness ≥ 60; egg auto-added to inventory, sells for 12 |
| Thỏ (Bunny) | 120 | occasionally finds a flower (sells for 8) |
| Mèo (Cat) | 150 | naps adorably on paths/porches — pure flavor |
| Chó (Dog) | 200 | follows the player at high happiness, happy tail-wag frames |

## 8. Shop & economy (supporting glue only)

- Open with **B** or the "Cửa hàng" button. Tabs: **Mua** (seeds, pet food, pets) · **Bán** (lists harvested crops/eggs/flowers with a "Bán hết" sell-all button).
- Floating "+N / −N xu" texts on every transaction. Coin counter animates briefly when it changes.
- Gentle ambient **day/night tint cycle** (~3 real minutes per day, subtle warm dawn → none → cool dusk overlay, never dark); "Ngày N" counter increments each cycle. Purely cosmetic.

## 9. UI / UX

- HUD: top-left coin icon + amount; top-right "Ngày N"; bottom-center 9-slot hotbar (pixel icons + counts, selected slot highlighted with a `WOOD` glow border); bottom-right two small buttons "Xây" (Q) and "Cửa hàng" (B); Esc opens a tiny pause panel with mute + "Trò chơi mới".
- All panels: `UI_PANEL` background, 2-px `UI_BORDER` border with notched pixel corners, `UI_TEXT` text. Font: system monospace styled chunky (e.g., bold 'Courier New', slight letter-spacing) — must render Vietnamese diacritics correctly.
- **All user-facing strings live in one `STRINGS` object at the top of the file, in Vietnamese by default**, so the language is trivially swappable.
- First-run tutorial as queued toast messages, e.g.: "Dùng cuốc (phím 1) xới đất" → "Gieo hạt củ cải (phím 3)" → "Tưới nước (phím 2) mỗi giai đoạn" → "Thu hoạch bằng tay không (E)" → "Nhấn B mở Cửa hàng để bán" → "Nhấn Q để xây dựng" → "Xây Chuồng để nhận nuôi pet!".
- Juice: harvest sparkles, watering droplets, petting hearts, placement pop, coin floaties, soft optional blips.

## 10. Code quality

Single file, clearly sectioned with comments in this order: PALETTE → STRINGS → SPRITE DATA → sprite-baking helpers → INPUT → WORLD generation → ENTITIES (Player, Pet, Crop, Building) → UPDATE systems → RENDER (layered, y-sorted) → UI → SAVE/LOAD → BOOT. Clean readable code, no TODOs, no placeholders, no dead code — the file must be complete and immediately playable.

## 11. Acceptance checklist (verify all before finishing)

1. Opens by double-click; zero console errors; zero network requests.
2. Visuals match the palette: soft pastel, no black, no saturated colors, crisp pixels at any window size.
3. Full garden loop works for all 4 crops: till → plant → water-per-stage → 4 visible stages → harvest → sell.
4. Build mode: ghost preview with valid/invalid tinting; all 9 buildables place and demolish correctly; windmill blades animate; passive windmill income works; Barn gates pet adoption.
5. All 4 pets: adopt, feed, pet, hearts/hunger update, chicken lays sellable eggs, dog follows at high happiness.
6. Refreshing the page restores everything (buildings, crops mid-growth, pets, coins, day).
7. Smooth 60 fps; camera clamped; player correctly walks behind buildings (y-sorting).

## 12. Out of scope — do NOT add

Combat, fishing, mining, NPCs/dialogue, quests beyond tutorial toasts, seasons/weather beyond the tint cycle, energy/stamina, sleeping mechanic, hunger for the player, multiplayer, inventory screens beyond the hotbar + shop sell list.

---
*— hết prompt —*
