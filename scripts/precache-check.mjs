/**
 * Vérification d'intégrité offline (M10) : tout fichier de dist/ (sauf le SW
 * et son runtime) doit être dans le précache Workbox du service worker,
 * sinon l'app serait incomplète hors ligne.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const dist = process.argv[2] ?? 'dist'
const sw = readFileSync(join(dist, 'sw.js'), 'utf8')
// sw.js est minifié : les entrées du précache sont de la forme url:"..."
const precacheUrls = [...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1])
if (precacheUrls.length === 0) {
  console.error('✗ liste de précache introuvable dans sw.js')
  process.exit(1)
}
const precacheSet = new Set(precacheUrls)

function walk(dir) {
  let out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out = out.concat(walk(p))
    else out.push(p)
  }
  return out
}

const files = walk(dist).filter((f) => {
  const b = f.split('/').pop()
  const rel = f.slice(dist.length + 1)
  // Exclure le service worker et le RUNTIME Workbox (dist/workbox-<hash>.js),
  // pas le chunk assets/workbox-window.* (partie du bundle applicatif).
  // favicon.svg : volontairement HORS du précache (vite.config.ts —
  // l'icône d'onglet ne doit pas être épinglée sur l'ancienne révision
  // par le SW ; le cache HTTP du navigateur suffit).
  return b !== 'sw.js' && !/^workbox-[0-9a-f]+\.js$/.test(b) && rel !== 'favicon.svg'
})

let fail = 0
for (const f of files) {
  const url = f.slice(dist.length + 1)
  const ok = precacheSet.has(url)
  if (!ok) fail++
  console.log((ok ? '  ✓ ' : '  ✗ ') + url)
}
const dup = precacheUrls.length - precacheSet.size
if (dup > 0) console.log(`  ℹ ${dup} entrée(s) en double dans le précache (harmless, dédupliquées à l'exécution)`)
console.log(
  fail === 0
    ? `✅ precache: ${files.length} fichier(s), 100 % hors ligne`
    : `❌ ${fail} fichier(s) hors du précache — l'app serait incomplète offline`,
)
process.exit(fail === 0 ? 0 : 1)
