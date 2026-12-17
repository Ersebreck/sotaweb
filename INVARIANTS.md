# Lo que siempre tiene que ser cierto

Reglas de Sotavento que ningún cambio puede romper. Si una tarea obliga a cambiar una, primero se conversa y se edita este archivo.

## Las comprueba `npm run verify`

| Regla | Dónde se prueba |
|---|---|
| Cada pregunta tiene 4 opciones distintas y una sola marcada como correcta | `tests/preguntas.test.mjs` |
| Cada pregunta se entiende sola, porque salen al azar | `tests/preguntas.test.mjs` |
| Un simulacro tiene 10 preguntas sin repetir | `tests/simulacro.spec.ts` |
| El puntaje es la cantidad de respuestas correctas, y quedarse sin tiempo cuenta como incorrecta | `tests/simulacro.spec.ts` |
| El simulacro funciona completo sin clave de IA y sin llamar a Groq | `tests/simulacro.spec.ts` |
| Antes de responder, la IA no recibe la respuesta correcta | `tests/simulacro.spec.ts` |
| Ninguna clave llega al repositorio ni al sitio publicado | `tests/sitio.test.mjs` |
| Los enlaces internos llevan a una página o un archivo que existe | `tests/sitio.test.mjs` |

## Las revisa una persona o un agente que no escribió el cambio

- La opción marcada como correcta es verdadera, y la explicación la justifica.
- Una pregunta conserva el sentido de la fuente original.
- Los textos hablan a estudiantes con claridad, calidez y sin condescendencia.
- El material de estudio sigue siendo gratuito y no pide datos personales.
