import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { preguntas } = JSON.parse(readFileSync('src/data/preguntas-ciencias.json', 'utf8'));
const GROQ = 'https://api.groq.com/**';

const parte = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;

const opciones = (page: Page) => page.locator('#opciones button');

async function preguntaActual(page: Page) {
  const numero = Number((await page.locator('#q-numero').innerText()).match(/\d+/)![0]);
  return preguntas.find((q: { numero: number }) => q.numero === numero);
}

async function comenzar(page: Page, clave = '') {
  await page.goto('simulacro');
  await page.getByLabel('Tu clave de Groq').fill(clave);
  await page.getByRole('button', { name: 'Comenzar simulacro' }).click();
}

async function evidencia(page: Page, info: TestInfo, nombre: string) {
  await page.screenshot({ path: `evidencia/${info.project.name}-${nombre}.png`, fullPage: true });
}

test('sin clave se completa el simulacro y el puntaje es correcto', async ({ page }, info) => {
  const llamadas: string[] = [];
  page.on('request', (r) => r.url().includes('groq.com') && llamadas.push(r.url()));

  await page.goto('simulacro');
  await evidencia(page, info, '1-inicio');
  await comenzar(page);

  const vistas = new Set<number>();
  for (let i = 0; i < 10; i++) {
    const q = await preguntaActual(page);
    vistas.add(q.numero);
    await expect(page.locator('#q-counter')).toHaveText(`Pregunta ${i + 1} de 10`);
    await expect(page.locator('#feedback')).toBeHidden();
    await expect(page.locator('#no-key-msg')).toBeVisible();
    await expect(page.locator('#ai-actions')).toBeHidden();

    const acierta = i < 7;
    await opciones(page).nth(acierta ? q.correcta : (q.correcta + 1) % 4).click();
    await expect(page.locator('#feedback')).toContainText(acierta ? '✓ Correcto' : `La respuesta correcta es ${'ABCD'[q.correcta]}`);
    for (const opcion of await opciones(page).all()) await expect(opcion).toBeDisabled();
    if (i === 0) await evidencia(page, info, '2-pregunta');
    await page.locator('#btn-next').click();
  }

  expect(vistas.size).toBe(10);
  await expect(page.locator('#result-score')).toHaveText('7 de 10 correctas');
  await expect(page.locator('#result-review > div')).toHaveCount(10);
  await expect(page.locator('#ai-recomendacion-wrapper')).toBeHidden();
  await evidencia(page, info, '3-resultados');
  expect(llamadas).toEqual([]);
});

test('con clave propia, la pista no le pasa la respuesta a la IA', async ({ page }, info) => {
  const pedidos: { clave: string | undefined; cuerpo: string }[] = [];
  await page.route(GROQ, async (ruta) => {
    pedidos.push({ clave: ruta.request().headers().authorization, cuerpo: ruta.request().postData() ?? '' });
    await ruta.fulfill({ contentType: 'text/event-stream', body: `${parte('Pensá en ')}${parte('la energía.')}data: [DONE]\n\n` });
  });

  await comenzar(page, 'clave-de-prueba');
  await expect(page.getByRole('button', { name: 'Explicá la respuesta' })).toBeHidden();

  await page.getByRole('button', { name: 'Dame una pista' }).click();
  await expect(page.locator('#ai-text')).toHaveText('Pensá en la energía.');
  await page.getByRole('button', { name: '¿Qué me está preguntando?' }).click();
  await expect.poll(() => pedidos.length).toBe(2);
  const { explicacion } = await preguntaActual(page);
  for (const { clave, cuerpo } of pedidos) {
    expect(clave).toBe('Bearer clave-de-prueba');
    expect(cuerpo).not.toContain('Respuesta correcta');
    expect(cuerpo).not.toContain(JSON.stringify(explicacion).slice(1, -1));
  }
  await evidencia(page, info, '4-pista');

  await opciones(page).first().click();
  await page.getByRole('button', { name: 'Explicá la respuesta' }).click();
  await expect.poll(() => pedidos.at(-1)!.cuerpo).toContain('Respuesta correcta');

  await page.reload();
  await expect(page.getByLabel('Tu clave de Groq')).toHaveValue('clave-de-prueba');
});

test('si Groq rechaza la clave, lo dice', async ({ page }) => {
  await page.route(GROQ, (ruta) => ruta.fulfill({ status: 401, body: '{}' }));
  await comenzar(page, 'clave-vencida');
  await page.getByRole('button', { name: 'Dame una pista' }).click();
  await expect(page.locator('#ai-text')).toHaveText('Groq rechazó tu clave. Corregila en «Mi clave de Groq».');
  await expect(page.locator('#ai-loading')).toBeHidden();
});

test('se olvida la clave compartida que guardaba la versión anterior', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sotavento_groq_key', 'clave-compartida'));
  await page.goto('simulacro');
  await expect(page.getByLabel('Tu clave de Groq')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('sotavento_groq_key'))).toBeNull();
});

test('si se acaba el tiempo, la pregunta cuenta como incorrecta', async ({ page }) => {
  await page.clock.install();
  await comenzar(page);
  await page.clock.runFor(121_000);
  await expect(page.locator('#feedback')).toContainText('✗ Incorrecto');
  await expect(page.locator('#btn-next')).toBeVisible();
});

test('se puede corregir la clave sin perder las respuestas', async ({ page }) => {
  await page.route(GROQ, (ruta) =>
    ruta.request().headers().authorization === 'Bearer clave-buena'
      ? ruta.fulfill({ contentType: 'text/event-stream', body: parte('Ahora sí.') })
      : ruta.fulfill({ status: 401, body: '{}' }),
  );
  await comenzar(page);
  await opciones(page).first().click();
  await page.locator('#btn-next').click();

  await page.getByText('Mi clave de Groq').click();
  await page.getByLabel('Nueva clave').fill('clave-buena');
  await page.getByRole('button', { name: 'Usar esta clave' }).click();
  await page.getByRole('button', { name: 'Dame una pista' }).click();

  await expect(page.locator('#ai-text')).toHaveText('Ahora sí.');
  await expect(page.getByRole('button', { name: 'Explicá la respuesta' })).toBeHidden();
  await expect(page.locator('#q-counter')).toHaveText('Pregunta 2 de 10');
});

test('una pista pendiente no aparece en la pregunta siguiente', async ({ page }) => {
  let responder = () => {};
  const permiso = new Promise<void>((resolve) => (responder = resolve));
  await page.route(GROQ, async (ruta) => {
    await permiso;
    await ruta.fulfill({ contentType: 'text/event-stream', body: parte('Pista vieja') }).catch(() => {});
  });

  await comenzar(page, 'clave-de-prueba');
  await page.getByRole('button', { name: 'Dame una pista' }).click();
  await expect(page.locator('#ai-loading')).toBeVisible();
  await opciones(page).first().click();
  await page.locator('#btn-next').click();

  await expect(page.locator('#ai-loading')).toBeHidden();
  responder();
  await page.waitForTimeout(300);
  await expect(page.locator('#ai-text')).toHaveText('');
});

test('si la respuesta se corta, se conserva lo que llegó', async ({ page }) => {
  const corte = `data: no-es-json\n\ndata: {"choices":[]}\n\n${parte('a explicar.')}data: {"error":{"message":"x"}}\n\n`;
  await page.route(GROQ, (ruta) => ruta.fulfill({ contentType: 'text/event-stream', body: parte('Empecemos ') + corte }));
  await comenzar(page, 'clave-de-prueba');
  await page.getByRole('button', { name: 'Dame una pista' }).click();
  await expect(page.locator('#ai-text')).toHaveText('Empecemos a explicar. [La respuesta se cortó. Intentá de nuevo.]');
  await expect(page.locator('#ai-loading')).toBeHidden();
});
