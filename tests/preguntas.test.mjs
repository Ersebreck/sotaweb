import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const leer = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));
const { preguntas } = leer('src/data/preguntas-ciencias.json');
const competencias = leer('src/data/competencias.json');

const textosVisibles = (q) => [q.enunciado, ...q.opciones, q.explicacion, q.contexto?.texto ?? ''];

test('los id y los números no se repiten', () => {
  assert.equal(new Set(preguntas.map((q) => q.id)).size, preguntas.length);
  assert.equal(new Set(preguntas.map((q) => `${q.fuente}-${q.numero}`)).size, preguntas.length);
});

for (const q of preguntas) {
  test(`${q.id}: tiene 4 opciones distintas y una sola correcta`, () => {
    const opciones = q.opciones.map((o) => o.trim().toLowerCase());
    assert.equal(opciones.length, 4);
    assert.equal(new Set(opciones).size, 4, 'hay opciones repetidas');
    assert.ok(opciones.every(Boolean), 'hay una opción vacía');
    assert.ok([0, 1, 2, 3].includes(q.correcta), `"correcta" debe ser 0, 1, 2 o 3, no ${q.correcta}`);
  });

  test(`${q.id}: tiene enunciado, explicación y una competencia que existe`, () => {
    assert.ok(q.enunciado.trim());
    assert.ok(q.explicacion.trim());
    const validas = competencias[q.materia].competencias.map((c) => c.id);
    assert.ok(validas.includes(q.competencia), `"${q.competencia}" no está en competencias.json`);
  });

  test(`${q.id}: se entiende sin ver otra pregunta`, () => {
    for (const texto of textosVisibles(q)) {
      assert.doesNotMatch(
        texto,
        /preguntas? (anterior|siguiente|\d+)/i,
        'las preguntas salen al azar: copiá el contexto completo en vez de remitir a otra pregunta',
      );
    }
  });

  test(`${q.id}: sus textos no rompen el HTML`, () => {
    for (const texto of textosVisibles(q)) {
      assert.doesNotMatch(texto, /</, 'el simulacro inserta este texto como HTML: escribí "menor que" en vez de "<"');
    }
  });

  test(`${q.id}: si usa una imagen, existe y tiene descripción`, () => {
    if (!q.contexto?.imagen) return;
    assert.ok(existsSync(q.contexto.imagen.replace('/sotaweb/', 'public/')), `falta ${q.contexto.imagen}`);
    assert.ok(q.contexto.imagenAlt?.trim(), 'falta imagenAlt');
  });
}

test('las preguntas que comparten contexto muestran el mismo', () => {
  const porId = new Map();
  for (const { id, contexto } of preguntas.filter((q) => q.contexto)) {
    const previo = porId.get(contexto.id) ?? contexto;
    assert.deepEqual(contexto, previo, `${id} tiene un contexto distinto con el mismo id`);
    porId.set(contexto.id, previo);
  }
});
