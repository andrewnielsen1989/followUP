import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import AiPanel from './AiPanel';

global.fetch = jest.fn();

describe('AiPanel', () => {
  beforeEach(() => {
    (global.fetch as jest.Mock).mockReset();
  });

  afterEach(() => jest.restoreAllMocks());

  it('renders the Get Recommendations button', () => {
    render(<AiPanel onClose={jest.fn()} />);
    expect(screen.getByRole('button', { name: /get recommendations/i })).toBeInTheDocument();
  });

  it('renders introductory description text', () => {
    render(<AiPanel onClose={jest.fn()} />);
    expect(screen.getByText(/AI-powered recommendations/i)).toBeInTheDocument();
  });

  it('clicking the button POSTs to /api/ai with action "recommendations"', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ recommendation: '1. Focus on X' }),
    });

    render(<AiPanel onClose={jest.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /get recommendations/i }));
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/ai',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.action).toBe('recommendations');
  });

  it('displays the recommendation text after a successful response', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ recommendation: '1. Focus on the backlog' }),
    });

    render(<AiPanel onClose={jest.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /get recommendations/i }));
    });

    await waitFor(() => {
      expect(screen.getByText('1. Focus on the backlog')).toBeInTheDocument();
    });
  });

  it('displays an error message when the API returns an error', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'No API key configured.' }),
    });

    render(<AiPanel onClose={jest.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /get recommendations/i }));
    });

    await waitFor(() => {
      expect(screen.getByText('No API key configured.')).toBeInTheDocument();
    });
  });

  it('shows Refresh button after result is displayed', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ recommendation: 'Do X first' }),
    });

    render(<AiPanel onClose={jest.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /get recommendations/i }));
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /refresh/i })).toBeInTheDocument();
    });
  });

  it('shows "Analysing..." text while loading', async () => {
    let resolvePromise!: (value: unknown) => void;
    (global.fetch as jest.Mock).mockReturnValue(
      new Promise(resolve => { resolvePromise = resolve; })
    );

    render(<AiPanel onClose={jest.fn()} />);

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /get recommendations/i }));
    });

    expect(screen.getByText(/analysing/i)).toBeInTheDocument();

    // Resolve and cleanup
    resolvePromise({ ok: true, json: async () => ({ recommendation: 'done' }) });
  });

  it('calls onClose when Cancel/Done is clicked', () => {
    const onClose = jest.fn();
    render(<AiPanel onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
