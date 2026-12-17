const CLAVE_GUARDADA = 'sotavento_groq_key_propia';
const CLAVE_COMPARTIDA_RETIRADA = 'sotavento_groq_key';

export function leerClave(): string {
  localStorage.removeItem(CLAVE_COMPARTIDA_RETIRADA);
  return localStorage.getItem(CLAVE_GUARDADA) ?? '';
}

export function guardarClave(clave: string): void {
  if (clave) localStorage.setItem(CLAVE_GUARDADA, clave);
  else localStorage.removeItem(CLAVE_GUARDADA);
}

interface Consulta {
  clave: string;
  sistema: string;
  prompt: string;
  maxTokens: number;
  destino: HTMLElement;
  signal: AbortSignal;
  alEmpezar?: () => void;
}

export async function responderEn(consulta: Consulta): Promise<void> {
  const { destino, signal, alEmpezar } = consulta;
  destino.textContent = '';

  const res = await pedir(consulta).catch(() => null);
  if (signal.aborted) return;
  if (!res?.ok || !res.body) {
    destino.textContent = mensajeDeError(res?.status);
    return;
  }

  try {
    for await (const texto of leerTextos(res.body)) {
      if (signal.aborted) return;
      alEmpezar?.();
      destino.textContent += texto;
    }
  } catch {
    if (!signal.aborted) destino.textContent += ' [La respuesta se cortó. Intentá de nuevo.]';
  }
}

function pedir({ clave, sistema, prompt, maxTokens, signal }: Consulta): Promise<Response> {
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal,
    headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      stream: true,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: sistema },
        { role: 'user', content: prompt },
      ],
    }),
  });
}

function mensajeDeError(status?: number): string {
  if (!status) return 'No se pudo conectar con Groq. Revisá tu conexión e intentá de nuevo.';
  if (status === 401) return 'Groq rechazó tu clave. Corregila en «Mi clave de Groq».';
  if (status === 429) return 'Llegaste al límite de uso de Groq. Esperá un momento e intentá de nuevo.';
  return `Groq no pudo responder (error ${status}). Intentá de nuevo más tarde.`;
}

async function* leerTextos(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pendiente = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    const lineas = (pendiente + decoder.decode(value, { stream: true })).split('\n');
    pendiente = lineas.pop() ?? '';
    for (const linea of lineas) {
      const evento = leerEvento(linea);
      if (evento?.error) throw new Error(evento.error.message);
      const texto = evento?.choices?.[0]?.delta?.content;
      if (texto) yield texto;
    }
  }
}

interface Evento {
  error?: { message?: string };
  choices?: { delta?: { content?: string } }[];
}

function leerEvento(linea: string): Evento | null {
  if (!linea.startsWith('data: ')) return null;
  try {
    return JSON.parse(linea.slice('data: '.length));
  } catch {
    return null;
  }
}
