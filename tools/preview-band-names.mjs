/**
 * The places with a content band name (T-331), each stamp drawn twice: as it
 * printed before (cut) and with its short name. Drawn by `stampElements`, i.e.
 * by what ships. Writes tools/out/band-names.html.
 *
 *     node tools/preview-band-names.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.removeAllListeners('warning');
const { designFor } = await import('../app/src/passport/stampArt.ts');
const { stampSvgWithDesign } = await import('./lib/svg-render.mjs');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pack = JSON.parse(await readFile(path.join(root, 'content', 'pois.json'), 'utf8'));
const places = pack.places.filter((p) => p.bandName !== undefined);

const cell = (id, design, name) => `<div class="s">${stampSvgWithDesign(id, design, name, true)}</div>`;
const rows = places.map((p) => `
  <div class="row"><div class="n">${p.name}<br><b>${p.bandName}</b></div>
    ${cell(`b-${p.id}`, designFor(p.id, p.category, p.motif), p.name)}
    ${cell(`a-${p.id}`, designFor(p.id, p.category, p.motif, p.bandName), p.name)}
  </div>`).join('');

await writeFile(path.join(root, 'tools', 'out', 'band-names.html'), `<!doctype html><meta charset="utf-8">
<style>body{font:14px sans-serif;background:#f4f1ea;margin:12px}.row{display:flex;align-items:center;gap:12px;margin:4px 0}
.n{width:230px}.s svg{width:120px;height:120px}</style>
<p>${places.length} places. Left: before. Right: with the short name.</p>${rows}`);
console.log(`tools/out/band-names.html: ${places.length} places`);
