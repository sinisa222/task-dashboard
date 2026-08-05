const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';

export async function sendScenarioToClaude({ apiKey, model, scenario }) {
  if (!apiKey) {
    throw new Error('Claude API-Key fehlt');
  }

  const startedAt = performance.now();
  const response = await fetch(CLAUDE_API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: scenario }]
    })
  });
  const latencyMs = Math.round(performance.now() - startedAt);

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  const text = (data.content || [])
    .map((block) => block.text)
    .filter(Boolean)
    .join('\n');

  return { text, latencyMs };
}
