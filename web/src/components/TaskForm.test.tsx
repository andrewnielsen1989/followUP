import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import TaskForm from './TaskForm';

global.fetch = jest.fn();

function mockFetchOk() {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: async () => ({}),
  });
}

describe('TaskForm', () => {
  beforeEach(() => {
    (global.fetch as jest.Mock).mockReset();
    mockFetchOk();
  });

  afterEach(() => jest.restoreAllMocks());

  // DOM order: [0] title, [1] description (both type=text; date input is type=date, not textbox role)
  function getTitleInput() { return screen.getAllByRole('textbox')[0]; }
  function getDescriptionInput() { return screen.getAllByRole('textbox')[1]; }
  function getPrioritySelect() { return screen.getByRole('combobox'); }

  it('renders the title input', () => {
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect(getTitleInput()).toBeInTheDocument();
  });

  it('renders the description input', () => {
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect(getDescriptionInput()).toBeInTheDocument();
  });

  it('renders the priority selector', () => {
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect(getPrioritySelect()).toBeInTheDocument();
  });

  it('renders the due date input', () => {
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    const dueDateLabel = screen.getByText(/due date/i);
    expect(dueDateLabel).toBeInTheDocument();
  });

  it('submit button is disabled when title is empty', () => {
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.getByRole('button', { name: /add task/i })).toBeDisabled();
  });

  it('submit button is enabled after entering a title', async () => {
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);

    await act(async () => {
      fireEvent.change(getTitleInput(), { target: { value: 'My New Task' } });
    });

    expect(screen.getByRole('button', { name: /add task/i })).not.toBeDisabled();
  });

  it('POSTs to /api/work-items/[workItemId]/tasks with correct body', async () => {
    const onSaved = jest.fn();
    render(<TaskForm workItemId="42" onSaved={onSaved} onCancel={jest.fn()} />);

    await act(async () => {
      fireEvent.change(getTitleInput(), { target: { value: 'My Task' } });
      fireEvent.change(getDescriptionInput(), { target: { value: 'Task description' } });
      fireEvent.change(getPrioritySelect(), { target: { value: 'high' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /add task/i }));
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/work-items/42/tasks',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.title).toBe('My Task');
    expect(body.description).toBe('Task description');
    expect(body.priority).toBe('high');
  });

  it('calls onSaved after successful POST', async () => {
    const onSaved = jest.fn();
    render(<TaskForm workItemId="1" onSaved={onSaved} onCancel={jest.fn()} />);

    await act(async () => {
      fireEvent.change(getTitleInput(), { target: { value: 'Some Task' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /add task/i }));
    });

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
  });

  it('calls onCancel when Cancel button is clicked', () => {
    const onCancel = jest.fn();
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('default priority is medium', () => {
    render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    expect((getPrioritySelect() as HTMLSelectElement).value).toBe('medium');
  });

  it('includes dueDate in POST body when set', async () => {
    const { container } = render(<TaskForm workItemId="1" onSaved={jest.fn()} onCancel={jest.fn()} />);
    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;

    await act(async () => {
      fireEvent.change(getTitleInput(), { target: { value: 'Dated Task' } });
      fireEvent.change(dateInput, { target: { value: '2024-12-25' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /add task/i }));
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalled());

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.dueDate).toBe('2024-12-25');
  });
});
