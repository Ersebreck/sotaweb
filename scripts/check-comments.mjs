import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const LIMITES = 'scripts/comentarios-pendientes.json';
const COMENTARIO = /<!-{2}|(^|[\s{;])\/\*|^\s*\/\/|[\s;{}),]\/\/\s/;
const PERMITIDO = /@ts-(check|expect-error)|\/\/ https?:\/\/\S+$/;

const archivos = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => /\.(astro|ts|js|mjs|css)$/.test(f) && existsSync(f));

const encontrados = Object.fromEntries(
  archivos
    .map((f) => [
      f,
      readFileSync(f, 'utf8')
        .split('\n')
        .flatMap((linea, i) => (COMENTARIO.test(linea) && !PERMITIDO.test(linea) ? [`${f}:${i + 1}  ${linea.trim()}`] : [])),
    ])
    .filter(([, lineas]) => lineas.length),
);
const actuales = Object.fromEntries(Object.entries(encontrados).map(([f, lineas]) => [f, lineas.length]));

if (process.argv.includes('--actualizar')) {
  writeFileSync(LIMITES, `${JSON.stringify(actuales, null, 2)}\n`);
  process.exit(0);
}

const limites = JSON.parse(readFileSync(LIMITES, 'utf8'));
const excedidos = Object.keys(actuales).filter((f) => actuales[f] > (limites[f] ?? 0));
const mejorados = Object.keys(limites).filter((f) => (actuales[f] ?? 0) < limites[f]);

for (const f of excedidos) {
  console.error(`${f}: ${actuales[f]} comentarios, máximo ${limites[f] ?? 0}`);
  console.error(encontrados[f].map((l) => `  ${l}`).join('\n'));
}
if (excedidos.length) {
  console.error('\nEl código no lleva comentarios. Usá un nombre más claro, una función más chica o un test.');
  console.error('Si el comentario guarda una regla real, escribila en INVARIANTS.md y probala.');
  process.exit(1);
}
if (mejorados.length) {
  console.error(`Hay menos comentarios que antes en: ${mejorados.join(', ')}`);
  console.error('Bajá el límite con: npm run check:comments -- --actualizar');
  process.exit(1);
}
