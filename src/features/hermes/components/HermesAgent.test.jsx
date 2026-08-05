import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import HermesAgent from './HermesAgent';
import { HermesAgentProvider } from '../context/HermesAgentContext';

function renderWithProvider() {
  return render(
    <HermesAgentProvider>
      <HermesAgent />
    </HermesAgentProvider>
  );
}

describe('HermesAgent Component', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('renders settings, warning and scenario form', () => {
    renderWithProvider();

    expect(screen.getByTestId('hermes-agent')).toBeInTheDocument();
    expect(screen.getByTestId('api-key-warning')).toBeInTheDocument();
    expect(screen.getByTestId('claude-api-key-input')).toBeInTheDocument();
    expect(screen.getByTestId('claude-model-input')).toBeInTheDocument();
    expect(screen.getByTestId('ollama-base-url-input')).toBeInTheDocument();
    expect(screen.getByTestId('ollama-model-input')).toBeInTheDocument();
    expect(screen.getByTestId('scenario-input')).toBeInTheDocument();
    expect(screen.getByTestId('run-scenario-button')).toBeDisabled();
  });

  test('enables the run button once a scenario is entered', () => {
    renderWithProvider();

    const scenarioInput = screen.getByTestId('scenario-input');
    fireEvent.change(scenarioInput, { target: { value: 'Test scenario' } });

    expect(screen.getByTestId('run-scenario-button')).not.toBeDisabled();
  });

  test('runs a scenario against Claude and Ollama and records the experience', async () => {
    global.fetch = vi.fn((url) => {
      if (String(url).includes('anthropic.com')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ content: [{ type: 'text', text: 'Claude response' }] })
        });
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ response: 'Ollama response' })
      });
    });

    renderWithProvider();

    fireEvent.change(screen.getByTestId('claude-api-key-input'), { target: { value: 'sk-ant-test' } });
    fireEvent.change(screen.getByTestId('scenario-input'), { target: { value: 'Test scenario' } });
    fireEvent.click(screen.getByTestId('run-scenario-button'));

    await waitFor(() => {
      expect(screen.getByTestId('claude-result')).toHaveTextContent('Claude response');
    });
    expect(screen.getByTestId('ollama-result')).toHaveTextContent('Ollama response');
    expect(screen.getByTestId('experience-log')).toBeInTheDocument();
    expect(screen.getByText('Test scenario')).toBeInTheDocument();

    // Scenario input is cleared after submission
    expect(screen.getByTestId('scenario-input').value).toBe('');
  });

  test('shows an error state when a request fails', async () => {
    global.fetch = vi.fn(() =>
      Promise.resolve({ ok: false, status: 500, text: () => Promise.resolve('Server error') })
    );

    renderWithProvider();

    fireEvent.change(screen.getByTestId('claude-api-key-input'), { target: { value: 'sk-ant-test' } });
    fireEvent.change(screen.getByTestId('scenario-input'), { target: { value: 'Failing scenario' } });
    fireEvent.click(screen.getByTestId('run-scenario-button'));

    await waitFor(() => {
      expect(screen.getByTestId('claude-result')).toHaveTextContent(/error/i);
    });
    expect(screen.getByTestId('ollama-result')).toHaveTextContent(/error/i);
  });

  test('clears experience history', async () => {
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ content: [{ type: 'text', text: 'ok' }], response: 'ok' })
      })
    );

    renderWithProvider();

    fireEvent.change(screen.getByTestId('scenario-input'), { target: { value: 'Scenario' } });
    fireEvent.click(screen.getByTestId('run-scenario-button'));

    await waitFor(() => expect(screen.getByTestId('experience-log')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('clear-experiences-button'));

    expect(screen.queryByTestId('experience-log')).not.toBeInTheDocument();
  });
});
