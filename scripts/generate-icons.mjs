/**
 * Génère les icônes PWA de « Comptons » sans dépendance externe.
 *
 * Design : logo final — **3 barres d'histogramme blanches**
 * (rectangles arrondis, alignées en bas) sur fond dégradé **orange**,
 * dessinées **manuellement par l'utilisateur** (source :
 * `logo-source/logofinal.png`, 1000×1000, gitignoré). La géométrie est
 * mesurée à partir de ce fichier et reproduite ici en espace design 64×64
 * (mêmes coordonnées que public/favicon.svg).
 *
 * Historique du logo : grille 4×4 « heatmap » (v1, bug de rendu → entailles
 * en croix, fix M15-E) → « tally » (M15-E, refusé en revue v1.4) → grille 4×4
 * corrigée (M16-A, refusée en revue v1.5) → 3 barres d'histogramme sur émeraude
 * (M17-C, revues post-v1.6 : arrangement puis version compacte E2) →
 * **logo orange dessiné par l'utilisateur (revue v1.6+)** : arrangement
 * petite → GRANDE → moyenne, fond dégradé orange `#F77C34 → #BE571B`.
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

// Dégradé orange mesuré sur logofinal.png (haut → bas).
const BG_TOP = [247, 124, 52] // #F77C34
const BG_BOTTOM = [190, 87, 27] // #BE571B

/**
 * Appartenance à un rectangle arrondi (coin = quart de cercle).
 * Borne exacte `Math.max(dx, dy) <= radius` pour la zone de bord plat
 * (fix M15-E conservé — sans elle, entailles en croix sur les bords).
 */
function inRoundedRect(x, y, cx, cy, halfX, halfY, radius) {
  const dx = Math.abs(x - cx) - (halfX - radius)
  const dy = Math.abs(y - cy) - (halfY - radius)
  if (dx <= 0 || dy <= 0) return Math.max(dx, dy) <= radius
  return dx * dx + dy * dy <= radius * radius
}

// Logo final (dessin utilisateur) en espace design 64×64, mesuré sur
// logofinal.png (÷15.625). 3 barres blanches, alignées en bas :
// petite → GRANDE → moyenne.
const BAR_W = 12.54 // largeur des barres
const CORNER_R = 4.64 // rayon des 4 coins de chaque barre
const BARS_X = [9.7, 25.7, 41.7] // bords gauches (gap = 3.46, marge = 9.7)
const BARS_H = [18.94, 41.34, 31.74] // hauteurs — petite → GRANDE → moyenne
const BASE = 54.24 // base commune (alignement « histogramme »)

/** Le pixel (u, v) — coordonnées design 64×64 — est-il du logo ? */
function isLogo(u, v) {
  const halfW = BAR_W / 2
  for (let i = 0; i < 3; i++) {
    const yTop = BASE - BARS_H[i]
    const cx = BARS_X[i] + halfW
    const cy = yTop + BARS_H[i] / 2
    if (inRoundedRect(u, v, cx, cy, halfW, BARS_H[i] / 2, CORNER_R)) return true
  }
  return false
}

/**
 * Rend l'icône pixel par pixel.
 * @param {number} size      taille (carrée)
 * @param {number} contentFraction fraction de la taille occupée par le design
 *   (1 = le design remplit l'icône, comme logofinal.png ; plus petit pour
 *   les icônes maskables → contenu dans la safe-zone centrale 80 %).
 */
function renderIcon(size, contentFraction) {
  const px = Buffer.alloc(size * size * 4)
  const scale = (size * contentFraction) / 64
  const origin = (size * (1 - contentFraction)) / 2
  for (let y = 0; y < size; y++) {
    const t = y / (size - 1)
    const bg = [
      Math.round(BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * t),
      Math.round(BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * t),
      Math.round(BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * t),
    ]
    for (let x = 0; x < size; x++) {
      let [r, g, b] = bg
      const u = (x + 0.5 - origin) / scale
      const v = (y + 0.5 - origin) / scale
      if (isLogo(u, v)) {
        r = 255
        g = 255
        b = 255
      }
      px.set([r, g, b, 255], (y * size + x) * 4)
    }
  }
  return px
}

/* ------------------------------------------------------------------ */

mkdirSync(outDir, { recursive: true })

// Standards : le design remplit l'icône (contentFraction 1.0) — c'est
// exactement le rendu de logofinal.png. Maskable : 0.80 pour tenir dans
// la safe-zone centrale 80 % (coins inférieurs des barres extérieures).
const targets = [
  ['icon-192.png', 192, 1.0],
  ['icon-512.png', 512, 1.0],
  ['icon-512-maskable.png', 512, 0.8], // safe-zone maskable (contenu ≤ 80 %)
  ['apple-touch-icon.png', 180, 1.0],
]

for (const [name, size, fraction] of targets) {
  const png = encodePNG(size, size, renderIcon(size, fraction))
  writeFileSync(join(outDir, name), png)
  console.log(`✓ ${name} (${size}×${size}, ${png.length} octets)`)
}
console.log('Icônes générées dans public/icons/')
