import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ArtifactForm from './ArtifactForm';

global.fetch = jest.fn();

function mockFetchOk(data: object = {}) {
  (global.fetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => data });
}

describe('ArtifactForm', () => {
  beforeEach(() => {
    (global.fetch as jest.Mock).mockReset();
    mockFetchOk({ id: 1 });
  });

  afterEach(() => jest.restoreAllMocks());

  it('renders type selector, title input, and content input', () => {
    render(<ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    // At least 2 text inputs (title + content) and 1 select (type)
    const inputs = screen.getAllByRole('textbox');
    expect(inputs.length).toBeGreaterThanOrEqual(2);
  });

  it('shows "Note text" label by default (type=note)', () => {
    render(<ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.getByText(/Note text/i)).toBeInTheDocument();
  });

  it('shows "URL" label when type is changed to link', () => {
    render(<ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'link' } });
    expect(screen.getByText('URL *')).toBeInTheDocument();
  });

  it('shows "File path" label when type is changed to file', () => {
    render(<ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'file' } });
    expect(screen.getByText('File path *')).toBeInTheDocument();
  });

  it('renders a textarea for note content', () => {
    const { container } = render(
      <ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />
    );
    expect(container.querySelector('textarea')).toBeInTheDocument();
  });

  it('renders an input (not textarea) for link content', () => {
    const { container } = render(
      <ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />
    );
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'link' } });
    expect(container.querySelector('textarea')).not.toBeInTheDocument();
  });

  it('submit is disabled when title is empty', () => {
    render(<ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.getByRole('button', { name: /add artifact/i })).toBeDisabled();
  });

  it('submit is disabled when content is empty', () => {
    render(<ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    const inputs = screen.getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: 'My title' } });
    expect(screen.getByRole('button', { name: /add artifact/i })).toBeDisabled();
  });

  it('calls POST to correct URL with title, type, and content', async () => {
    const onSaved = jest.fn();
    const { container } = render(
      <ArtifactForm workItemId="99" onSaved={onSaved} onCancel={jest.fn()} />
    );

    // For type=note (default): inputs are [title-input, description-input] and textarea is the content
    const allInputs = container.querySelectorAll('input, textarea');
    // allInputs[0] = title input, allInputs[1] = note textarea (content)
    fireEvent.change(allInputs[0], { target: { value: 'Sprint notes' } });
    fireEvent.change(allInputs[1], { target: { value: 'We shipped the feature.' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /add artifact/i }));
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/work-items/99/artifacts',
        expect.objectContaining({ method: 'POST' })
      );
    });

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.type).toBe('note');
    expect(body.title).toBe('Sprint notes');
    expect(body.content).toBe('We shipped the feature.');
  });

  it('calls onSaved after successful submit', async () => {
    const onSaved = jest.fn();
    const { container } = render(
      <ArtifactForm workItemId="1" onSaved={onSaved} onCancel={jest.fn()} />
    );

    const allInputs = container.querySelectorAll('input, textarea');
    fireEvent.change(allInputs[0], { target: { value: 'Title' } });
    fireEvent.change(allInputs[1], { target: { value: 'Content' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /add artifact/i }));
    });

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  });

  it('calls onCancel when Cancel is clicked', () => {
    const onCancel = jest.fn();
    render(<ArtifactForm workItemId="1" onSaved={jest.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
