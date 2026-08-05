export async function sendScenarioToOllama({ baseUrl, model, scenario }) {
  if (!baseUrl) {
    throw new Error('Ollama-URL fehlt');
  }

  const startedAt = performance.now();
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/generate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt: scenario, stream: false })
  });
  const latencyMs = Math.round(performance.now() - startedAt);

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Ollama error (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  return { text: data.response || '', latencyMs };
}
