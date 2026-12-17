# Qué tiene el sitio y cómo sabemos que funciona

Se actualiza en el mismo PR que cambia la función. Una prueba vacía es lo próximo por probar.

| Función | Cómo se llega | Qué prueba que funciona |
|---|---|---|
| Hacer un simulacro y ver el puntaje | Estudiantes → Simulacros → Comenzar simulacro | `tests/simulacro.spec.ts` |
| Tiempo límite por pregunta | Durante el simulacro | `tests/simulacro.spec.ts` |
| Pistas y explicaciones con IA | Simulacro, con clave de Groq propia | `tests/simulacro.spec.ts`, con Groq simulado |
| Plan de estudio con IA | Resultados del simulacro, con clave propia | |
| Desempeño por competencia | Resultados del simulacro | |
| Intentar de nuevo | Resultados del simulacro | |
| Páginas informativas y sus enlaces | Menú principal | `tests/sitio.test.mjs` |
| Menú en celular | Botón de menú | |
| Pestañas de Estudiantes | Estudiantes | |
