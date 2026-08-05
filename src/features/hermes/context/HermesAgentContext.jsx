import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { sendScenarioToClaude } from '../services/claudeService';
import { sendScenarioToOllama } from '../services/ollamaService';

const HermesAgentContext = createContext();

export const useHermesAgentContext = () => useContext(HermesAgentContext);

const EXPERIENCES_STORAGE_KEY = 'hermes-agent-experiences';

const makeExperienceId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const toOutcome = (settledResult) =>
  settledResult.status === 'fulfilled'
    ? { status: 'success', text: settledResult.value.text, latencyMs: settledResult.value.latencyMs }
    : { status: 'error', error: settledResult.reason?.message || 'Unbekannter Fehler' };

export const HermesAgentProvider = ({ children }) => {
  const [claudeApiKey, setClaudeApiKey] = useState('');
  const [claudeModel, setClaudeModel] = useState('claude-3-5-sonnet-20241022');
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('llama3');
  const [isRunning, setIsRunning] = useState(false);
  const [experiences, setExperiences] = useState(() => {
    try {
      const stored = window.localStorage.getItem(EXPERIENCES_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(EXPERIENCES_STORAGE_KEY, JSON.stringify(experiences));
    } catch {
      // localStorage kann z.B. im privaten Modus nicht verfügbar sein; der Verlauf ist unkritisch
    }
  }, [experiences]);

  const runScenario = useCallback(
    async (scenarioText) => {
      const scenario = scenarioText.trim();
      if (!scenario) return null;

      setIsRunning(true);
      try {
        const [claudeResult, ollamaResult] = await Promise.allSettled([
          sendScenarioToClaude({ apiKey: claudeApiKey, model: claudeModel, scenario }),
          sendScenarioToOllama({ baseUrl: ollamaBaseUrl, model: ollamaModel, scenario })
        ]);

        const experience = {
          id: makeExperienceId(),
          scenario,
          timestamp: new Date().toISOString(),
          claude: toOutcome(claudeResult),
          ollama: toOutcome(ollamaResult)
        };

        setExperiences((prev) => [experience, ...prev]);
        return experience;
      } finally {
        setIsRunning(false);
      }
    },
    [claudeApiKey, claudeModel, ollamaBaseUrl, ollamaModel]
  );

  const clearExperiences = useCallback(() => setExperiences([]), []);

  return (
    <HermesAgentContext.Provider
      value={{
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
      }}
    >
      {children}
    </HermesAgentContext.Provider>
  );
};
