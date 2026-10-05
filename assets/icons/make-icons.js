/* Generate PWA icons (PNG) without any external library.
   Run once:  node assets/icons/make-icons.js
   Produces: icon-192.png, icon-512.png, icon-512-maskable.png
*/
const zlib = require("zlib");
const fs = require("fs");
const path = require("path");

// ---- colors ----
const BG = [14, 22, 38]; // #0e1626 (theme background)
const ACCENT = [124, 196, 122]; // pixel green
const TEXT = [240, 245, 250]; // near-white text

// 5x5 bitmaps for the letters "F" and "V" (1 = on)
const GLYPHS = {
  F: [
    "11111",
    "10000",
    "11110",
    "10000",
    "10000",
  ],
  V: [
    "10001",
    "10001",
    "10001",
    "01010",
    "00100",
  ],
};

function makePNG(size, maskable) {
  const ch = 4; // RGBA
  const buf = Buffer.alloc(size * size * ch);

  const set = (x, y, [r, g, b], a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * ch;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
  };

  // background
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) set(x, y, BG);

  // safe margin (larger for maskable icons so the frame isn't clipped)
  const margin = maskable ? Math.round(size * 0.18) : Math.round(size * 0.08);
  // accent frame
  const frame = Math.max(2, Math.round(size * 0.02));
  for (let y = margin; y < size - margin; y++) {
    for (let x = margin; x < size - margin; x++) {
      const edge =
        x < margin + frame || x >= size - margin - frame ||
        y < margin + frame || y >= size - margin - frame;
      if (edge) set(x, y, ACCENT);
    }
  }

  // draw "FV" in the center
  const word = ["F", "V"];
  const glyphW = 5, glyphH = 5, gap = 1;
  const totalCols = word.length * glyphW + (word.length - 1) * gap;
  const inner = size - 2 * (margin + frame * 2);
  const px = Math.max(1, Math.floor(inner / (totalCols + 2))); // size of one cell
  const drawW = totalCols * px;
  const drawH = glyphH * px;
  const startX = Math.round((size - drawW) / 2);
  const startY = Math.round((size - drawH) / 2);

  word.forEach((ch2, wi) => {
    const rows = GLYPHS[ch2];
    const offCol = wi * (glyphW + gap);
    for (let r = 0; r < glyphH; r++)
      for (let c = 0; c < glyphW; c++)
        if (rows[r][c] === "1")
          for (let dy = 0; dy < px; dy++)
            for (let dx = 0; dx < px; dx++)
              set(
                startX + (offCol + c) * px + dx,
                startY + r * px + dy,
                TEXT
              );
  });

  return encodePNG(buf, size, size);
}

// ---- minimal PNG encoder (RGBA, no filter compression) ----
function encodePNG(rgba, width, height) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // each row needs a leading filter byte (0)
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])) >>> 0, 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

let CRC_TABLE;
function crc32(buf) {
  if (!CRC_TABLE) {
    CRC_TABLE = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return crc ^ 0xffffffff;
}

// ---- write files ----
const out = (name, data) => {
  const p = path.join(__dirname, name);
  fs.writeFileSync(p, data);
  console.log("✓", name, `(${data.length} bytes)`);
};

out("icon-192.png", makePNG(192, false));
out("icon-512.png", makePNG(512, false));
out("icon-512-maskable.png", makePNG(512, true));
console.log("Done. You can replace these with real icons later.");
