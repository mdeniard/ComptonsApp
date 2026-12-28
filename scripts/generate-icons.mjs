/**
 * Génère les icônes PWA de « Comptons » sans dépendance externe.
 *
 * Design (M15-E) : logo « tally » — 4 barres verticales arrondies +
 * 1 diagonale (le 5ᵉ trait de comptage), blancs sur fond dégradé
 * émeraude. Lisible à 60 px (icône d'écran d'accueil iOS).
 *
 * FIX M15-E : `inRoundedSquare` rejetait les **bords plats** des formes
 * arrondies (`Math.max(dx, dy) <= 0`) → entailles en croix sur chaque
 * carré de l'ancienne grille 4×4. La borne exacte est
 * `Math.max(dx, dy) <= radius` (équivalent du SDF de la boîte arrondie) ;
 * `return true` aurait fait déborder les formes au-delà de leurs bords.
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

/** Capsule (segment à extrémités rondes) : distance point-segment ≤ r. */
function inCapsule(x, y, ax, ay, bx, by, r) {
  const abx = bx - ax
  const aby = by - ay
  const t = Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / (abx * abx + aby * aby)))
  const dx = x - (ax + t * abx)
  const dy = y - (ay + t * aby)
  return dx * dx + dy * dy <= r * r
}

// Logo « tally » en espace 64×64 (mêmes coordonnées que public/favicon.svg) :
// 4 barres verticales (le comptage) + 1 diagonale (le 5ᵉ trait), centré.
const BARS_X = [14, 24, 34, 44] // bord gauche de chaque barre
const BAR_W = 6
const BAR_TOP = 16
const BAR_H = 32 // barres de 16 → 48
const BAR_R = 3 // boutons pleins
const DIAG = [11, 48, 53, 16] // diagonale (x1, y1, x2, y2) — bas-gauche → haut-droite
const DIAG_R = 3 // demi-épaisseur de la capsule

/** Le pixel (u, v) — coordonnées design 64×64 — est-il du logo « tally » ? */
function isTally(u, v) {
  for (const x0 of BARS_X) {
    if (inRoundedRect(u, v, x0 + BAR_W / 2, BAR_TOP + BAR_H / 2, BAR_W / 2, BAR_H / 2, BAR_R)) {
      return true
    }
  }
  return inCapsule(u, v, DIAG[0], DIAG[1], DIAG[2], DIAG[3], DIAG_R)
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
      if (isTally(u, v)) {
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
