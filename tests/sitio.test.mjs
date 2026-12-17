import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/sotaweb/';
const TEXTO = /\.(html|js|mjs|ts|css|json|astro|md|yml)$/;
const SECRETO = /gsk_[A-Za-z0-9]{4,}|sk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}/;

const publicados = readdirSync('dist', { recursive: true }).map((f) => join('dist', f));
const versionados = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && existsSync(f));

test('no hay claves en el código ni en el sitio publicado', () => {
  const conClave = [...versionados, ...publicados]
    .filter((f) => TEXTO.test(f) && SECRETO.test(readFileSync(f, 'utf8')));
  assert.deepEqual(conClave, [], 'todo lo que llega al navegador es público: revocá la clave y sacala del archivo');
});

function existeEnDist(ruta) {
  const archivo = join('dist', decodeURIComponent(ruta.slice(BASE.length).split(/[?#]/)[0]));
  return existsSync(archivo) && (statSync(archivo).isFile() || existsSync(join(archivo, 'index.html')));
}

for (const pagina of publicados.filter((f) => f.endsWith('.html'))) {
  test(`${pagina}: sus enlaces internos llevan a algo que existe`, () => {
    const rutas = [...readFileSync(pagina, 'utf8').matchAll(/(?:href|src)="(\/[^"/][^"]*|\/)"/g)].map((m) => m[1]);
    const rotas = rutas.filter((r) => r !== '/sotaweb' && !(r.startsWith(BASE) && existeEnDist(r)));
    assert.deepEqual(rotas, [], `las rutas internas empiezan con ${BASE} y apuntan a un archivo publicado`);
  });
}
