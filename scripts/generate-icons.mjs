/**
 * Génère les icônes PWA de « Comptons » sans dépendance externe.
 *
 * Design (M17-C) : logo v3 — **3 barres d'histogramme blanches**
 * (capsules, alignées en bas) sur fond dégradé émeraude. Variantes
 * finales : petite → GRANDE → moyenne, **version compacte E2**
 * (barres 14 / gaps 6 / hauteurs 20·48·34), validées par
 * l'utilisateur sur mockup (revues post-v1.6 — l'arrangement
 * « ascendantes » initial puis la version 18/42/30 ont été
 * remplacés au fil des revues).
 *
 * Historique du logo : grille 4×4 « heatmap » (v1, bug de rendu
 * `inRoundedSquare` → entailles en croix, fix M15-E) → « tally »
 * (M15-E, refusé en revue v1.4) → grille 4×4 corrigée (M16-A,
 * refusée en revue v1.5) → **3 barres d'histogramme (M17-C)**,
 * arrangement finalisé + version compacte en revues post-v1.6.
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
 * Capsule verticale (segment à extrémités rondes) : distance
 * point-segment ≤ r. Segment (cx, y1) → (cx, y2), épaisseur 2r.
 */
function inCapsule(x, y, cx, y1, y2, r) {
  const t = Math.max(y1, Math.min(y2, y))
  const dx = x - cx
  const dy = y - t
  return dx * dx + dy * dy <= r * r
}

// Logo v3 (M17-C) en espace design 64×64 (mêmes coordonnées que
// public/favicon.svg) : 3 barres blanches, alignées en bas, version
// compacte E2 (revue post-v1.6 — « un peu moins d'espaces vides »).
const BAR_W = 14 // largeur des barres (capsule : rayon = 7)
const BARS_X = [5, 25, 45] // bords gauches (gap = 6, marge = 5)
const BARS_H = [20, 48, 34] // hauteurs — petite → GRANDE → moyenne
const BASE = 58 // base commune (alignement « histogramme »)

/** Le pixel (u, v) — coordonnées design 64×64 — est-il du logo ? */
function isLogo(u, v) {
  const r = BAR_W / 2
  for (let i = 0; i < 3; i++) {
    const yTop = BASE - BARS_H[i]
    if (inCapsule(u, v, BARS_X[i] + r, yTop + r, BASE - r, r)) return true
  }
  return false
}

/**
 * Rend l'icône pixel par pixel.
 * @param {number} size      taille (carrée)
 * @param {number} contentFraction fraction de la taille occupée par le design
 *                                 (plus petite pour les icônes maskables)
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
