import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { PlayIcon, TrashIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useHermesAgentContext } from '../context/HermesAgentContext';

function ResultCard({ title, result }) {
  const testId = `${title.toLowerCase()}-result`;

  if (!result) {
    return (
      <div className="rounded-xl border border-neutral-200 p-4 bg-neutral-50 text-sm text-neutral-400" data-testid={testId}>
        {title}: noch keine Ausführung
      </div>
    );
  }

  const isError = result.status === 'error';

  return (
    <div
      className={`rounded-xl border p-4 ${isError ? 'border-rose-200 bg-rose-50' : 'border-primary-200 bg-primary-50'}`}
      data-testid={testId}
    >
      <div className="flex justify-between items-center mb-2">
        <h4 className="font-medium text-neutral-800">{title}</h4>
        {!isError && <span className="text-xs text-neutral-500">{result.latencyMs} ms</span>}
      </div>
      {isError ? (
        <p className="text-sm text-rose-600">{result.error}</p>
      ) : (
        <p className="text-sm text-neutral-700 whitespace-pre-wrap">{result.text}</p>
      )}
    </div>
  );
}

function HermesAgent() {
  const {
    claudeApiKey,
    setClaudeApiKey,
    claudeModel,
    setClaudeModel,
    ollamaBaseUrl,
    setOllamaBaseUrl,
    ollamaModel,
    setOllamaModel,
    isRunning,
    experiences,
    runScenario,
    clearExperiences
  } = useHermesAgentContext();

  const [scenario, setScenario] = useState('');
  const latestExperience = experiences[0] || null;

  const handleRun = async () => {
    const submittedScenario = scenario;
    setScenario('');
    await runScenario(submittedScenario);
  };

  return (
    <div className="hermes-agent" data-testid="hermes-agent">
      <div className="mb-6 bg-white rounded-2xl shadow-soft p-6">
        <h2 className="text-2xl font-bold text-neutral-800 mb-1">Hermes Agent</h2>
        <p className="text-sm text-neutral-500 mb-4">
          Szenario an Claude.ai und Ollama senden, Erfahrungen sammeln und vergleichen.
        </p>

        <div
          className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4"
          data-testid="api-key-warning"
        >
          <ExclamationTriangleIcon className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Der Claude API-Key wird ausschließlich lokal in diesem Tab gehalten und direkt von hier
            an die Anthropic API gesendet (kein Backend). Er ist in den Netzwerk-Requests sichtbar
            und wird beim Neuladen der Seite nicht gespeichert.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-1">Claude API-Key</label>
            <input
              type="password"
              className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              value={claudeApiKey}
              onChange={(e) => setClaudeApiKey(e.target.value)}
              placeholder="sk-ant-..."
              data-testid="claude-api-key-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-1">Claude Modell</label>
            <input
              type="text"
              className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              value={claudeModel}
              onChange={(e) => setClaudeModel(e.target.value)}
              data-testid="claude-model-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-1">Ollama URL</label>
            <input
              type="text"
              className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              value={ollamaBaseUrl}
              onChange={(e) => setOllamaBaseUrl(e.target.value)}
              data-testid="ollama-base-url-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-1">Ollama Modell</label>
            <input
              type="text"
              className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              data-testid="ollama-model-input"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-xs font-medium text-neutral-600 mb-1">Szenario</label>
          <textarea
            className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
            rows={3}
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            placeholder="Beschreibe das Szenario, das Hermes Agent durchspielen soll..."
            data-testid="scenario-input"
          />
        </div>

        <motion.button
          type="button"
          className="flex items-center justify-center py-2 px-4 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50"
          onClick={handleRun}
          disabled={isRunning || !scenario.trim()}
          whileTap={{ scale: 0.97 }}
          data-testid="run-scenario-button"
        >
          <PlayIcon className="h-4 w-4 mr-2" />
          {isRunning ? 'Szenario läuft...' : 'Szenario durchspielen'}
        </motion.button>
      </div>

      <div className="mb-6 bg-white rounded-2xl shadow-soft p-6">
        <h3 className="font-semibold text-lg text-neutral-700 mb-3">Letztes Ergebnis</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ResultCard title="Claude" result={latestExperience?.claude} />
          <ResultCard title="Ollama" result={latestExperience?.ollama} />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-soft p-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-lg text-neutral-700">Gesammelte Erfahrung ({experiences.length})</h3>
          {experiences.length > 0 && (
            <button
              type="button"
              className="flex items-center text-xs font-medium text-rose-500 hover:text-rose-700 px-2 py-1 hover:bg-rose-50 rounded-lg"
              onClick={clearExperiences}
              data-testid="clear-experiences-button"
            >
              <TrashIcon className="h-3 w-3 mr-1" />
              Verlauf löschen
            </button>
          )}
        </div>

        {experiences.length === 0 ? (
          <p className="text-sm text-neutral-400">Noch keine Szenarien durchgespielt.</p>
        ) : (
          <ul className="space-y-2" data-testid="experience-log">
            {experiences.map((exp) => (
              <li
                key={exp.id}
                className="border border-neutral-100 rounded-lg p-3 text-sm"
                data-testid={`experience-${exp.id}`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="font-medium text-neutral-700">{exp.scenario}</span>
                  <span className="text-xs text-neutral-400 whitespace-nowrap">
                    {new Date(exp.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="mt-1 flex gap-3 text-xs">
                  <span className={exp.claude.status === 'success' ? 'text-primary-600' : 'text-rose-500'}>
                    Claude: {exp.claude.status === 'success' ? `${exp.claude.latencyMs} ms` : 'Fehler'}
                  </span>
                  <span className={exp.ollama.status === 'success' ? 'text-primary-600' : 'text-rose-500'}>
                    Ollama: {exp.ollama.status === 'success' ? `${exp.ollama.latencyMs} ms` : 'Fehler'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default HermesAgent;
