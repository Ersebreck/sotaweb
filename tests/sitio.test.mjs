import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/sotaweb/';
const SECRETO = /gsk[_](?!\.\.\.)|\bsk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}/;

const publicados = readdirSync('dist', { recursive: true })
  .map((f) => join('dist', f))
  .filter((f) => statSync(f).isFile());
const versionados = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && existsSync(f));

function tieneClave(archivo) {
  const contenido = readFileSync(archivo);
  return !contenido.includes(0) && SECRETO.test(contenido.toString('utf8'));
}

test('no hay claves en el código ni en el sitio publicado', () => {
  const conClave = [...versionados, ...publicados].filter(tieneClave);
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
