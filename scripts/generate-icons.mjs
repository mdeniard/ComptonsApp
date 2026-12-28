/**
 * Génère les icônes PWA de « Comptons » sans dépendance externe.
 *
 * Design (M16-A) : grille 4×4 « heatmap » d'origine — carrés arrondis
 * blancs d'opacités variables (matrice INTENSITY) sur fond dégradé
 * émeraude. Identique au logo de la v1, mais sans le bug de rendu.
 *
 * FIX M15-E (conservé) : `inRoundedRect` rejetait les **bords plats**
 * des formes arrondies (`Math.max(dx, dy) <= 0`) → entailles en croix
 * sur chaque carré. La borne exacte est `Math.max(dx, dy) <= radius`
 * (équivalent du SDF de la boîte arrondie) ; `return true` aurait fait
 * déborder les formes au-delà de leurs bords.
 *
 * Sorties (public/icons/) :
 *  - icon-192.png            (icône standard 192×192)
 *  - icon-512.png            (icône standard 512×512)
 *  - icon-512-maskable.png   (maskable : contenu dans la safe-zone centrale 80 %)
 *  - apple-touch-icon.png    (180×180, iOS)
 *
 * Usage : node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'icons')

/* ------------------------------------------------------------------ */
/* Encodage PNG minimal (RGBA 8 bits, sans filtrage)                   */
/* ------------------------------------------------------------------ */

let crcTable
function crc32(buf) {
  if (!crcTable) {
    crcTable = new Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTable[n] = c >>> 0
    }
  }
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crc])
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // profondeur de bits
  ihdr[9] = 6 // type de couleur : RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0 // filtre « none »
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4)
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/* ------------------------------------------------------------------ */
/* Dessin de l'icône                                                   */
/* ------------------------------------------------------------------ */

const BG_TOP = [16, 185, 129] // #10b981 (émeraude, accent de l'app)
const BG_BOTTOM = [4, 120, 87] // #047857

/**
 * Appartenance à un rectangle arrondi (coin = quart de cercle).
 * FIX M15-E : la zone de **bord plat** (dx ≤ 0 OU dy ≤ 0) est à
 * l'intérieur sur l'épaisseur du rayon — seule la zone d'angle
 * (dx > 0 ET dy > 0) teste le quart de cercle. L'ancienne borne
 * (`<= 0`) rejetait toute la bande de bord → entailles en croix.
 */
function inRoundedRect(x, y, cx, cy, halfX, halfY, radius) {
  const dx = Math.abs(x - cx) - (halfX - radius)
  const dy = Math.abs(y - cy) - (halfY - radius)
  if (dx <= 0 || dy <= 0) return Math.max(dx, dy) <= radius
  return dx * dx + dy * dy <= radius * radius
}

/**
 * Matrice d'intensités 4×4 (1 = faible … 3 = maximale) — évoque une
 * heatmap. Mêmes carrés (positions/opacités) que public/favicon.svg.
 */
const INTENSITY = [
  [1, 2, 1, 2],
  [2, 3, 2, 3],
  [1, 2, 3, 2],
  [2, 3, 2, 3],
]
const ALPHA = [0, 0.38, 0.68, 1.0]

/**
 * Rend l'icône pixel par pixel.
 * @param {number} size      taille (carrée)
 * @param {number} contentFraction fraction de la taille occupée par la grille
 *                                 (plus petite pour les icônes maskables)
 */
function renderIcon(size, contentFraction) {
  const px = Buffer.alloc(size * size * 4)
  const grid = 4
  const area = size * contentFraction
  const cell = area / grid
  const gap = cell * 0.22
  const sq = cell - gap
  const radius = sq * 0.24
  const origin = (size - area) / 2
  for (let y = 0; y < size; y++) {
    const t = y / (size - 1)
    const bg = [
      Math.round(BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * t),
      Math.round(BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * t),
      Math.round(BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * t),
    ]
    for (let x = 0; x < size; x++) {
      let [r, g, b] = bg
      const gx = Math.floor((x - origin) / cell)
      const gy = Math.floor((y - origin) / cell)
      if (gx >= 0 && gx < grid && gy >= 0 && gy < grid) {
        const cx = origin + gx * cell + cell / 2
        const cy = origin + gy * cell + cell / 2
        if (inRoundedRect(x + 0.5, y + 0.5, cx, cy, sq / 2, sq / 2, radius)) {
          const a = ALPHA[INTENSITY[gy][gx]]
          r = Math.round(r + (255 - r) * a)
          g = Math.round(g + (255 - g) * a)
          b = Math.round(b + (255 - b) * a)
        }
      }
      px.set([r, g, b, 255], (y * size + x) * 4)
    }
  }
  return px
}

/* ------------------------------------------------------------------ */

mkdirSync(outDir, { recursive: true })

const targets = [
  ['icon-192.png', 192, 0.72],
  ['icon-512.png', 512, 0.72],
  ['icon-512-maskable.png', 512, 0.56], // safe-zone maskable (contenu ≤ 80 %)
  ['apple-touch-icon.png', 180, 0.72],
]

for (const [name, size, fraction] of targets) {
  const png = encodePNG(size, size, renderIcon(size, fraction))
  writeFileSync(join(outDir, name), png)
  console.log(`✓ ${name} (${size}×${size}, ${png.length} octets)`)
}
console.log('Icônes générées dans public/icons/')
