import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import TaskRow from './TaskRow';
import { Task } from '@/lib/types';

global.fetch = jest.fn();

const baseTask: Task = {
  id: 3,
  workItemId: 1,
  title: 'Write unit tests',
  description: 'Cover all edge cases',
  status: 'todo',
  priority: 'high',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

function mockFetchOk() {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: async () => ({}),
  });
}

describe('TaskRow', () => {
  beforeEach(() => {
    (global.fetch as jest.Mock).mockReset();
    mockFetchOk();
  });

  afterEach(() => jest.restoreAllMocks());

  it('renders the task title', () => {
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={jest.fn()} />);
    expect(screen.getByText('Write unit tests')).toBeInTheDocument();
  });

  it('renders the task priority', () => {
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={jest.fn()} />);
    expect(screen.getByText('high')).toBeInTheDocument();
  });

  it('renders a status button with the current status text', () => {
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={jest.fn()} />);
    expect(screen.getByRole('button', { name: /todo/i })).toBeInTheDocument();
  });

  it('renders in_progress status as "in progress" on the button', () => {
    const inProgressTask = { ...baseTask, status: 'in_progress' as const };
    render(<TaskRow task={inProgressTask} workItemId="1" onUpdated={jest.fn()} />);
    expect(screen.getByRole('button', { name: /in progress/i })).toBeInTheDocument();
  });

  it('checkbox is unchecked when status is todo', () => {
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={jest.fn()} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();
  });

  it('checkbox is checked when status is done', () => {
    const doneTask = { ...baseTask, status: 'done' as const };
    render(<TaskRow task={doneTask} workItemId="1" onUpdated={jest.fn()} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeChecked();
  });

  it('checking the checkbox calls PUT with { status: "done" }', async () => {
    const onUpdated = jest.fn();
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={onUpdated} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('checkbox'));
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/work-items/1/tasks/3',
        expect.objectContaining({
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.status).toBe('done');
  });

  it('checking checkbox calls onUpdated', async () => {
    const onUpdated = jest.fn();
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={onUpdated} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('checkbox'));
    });

    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalledTimes(1);
    });
  });

  it('unchecking a done task calls PUT with { status: "todo" }', async () => {
    const doneTask = { ...baseTask, status: 'done' as const };
    const onUpdated = jest.fn();
    render(<TaskRow task={doneTask} workItemId="1" onUpdated={onUpdated} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('checkbox'));
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/work-items/1/tasks/3',
        expect.objectContaining({ method: 'PUT' })
      );
    });

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.status).toBe('todo');
  });

  it('clicking delete button calls DELETE and onUpdated', async () => {
    const onUpdated = jest.fn();
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={onUpdated} />);

    // The delete button renders ✕
    const deleteBtn = screen.getByRole('button', { name: /✕/ });

    await act(async () => {
      fireEvent.click(deleteBtn);
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/work-items/1/tasks/3',
        expect.objectContaining({ method: 'DELETE' })
      );
      expect(onUpdated).toHaveBeenCalledTimes(1);
    });
  });

  it('renders description when present', () => {
    render(<TaskRow task={baseTask} workItemId="1" onUpdated={jest.fn()} />);
    expect(screen.getByText('Cover all edge cases')).toBeInTheDocument();
  });

  it('renders due date when present', () => {
    const taskWithDue = { ...baseTask, dueDate: '2024-12-31' };
    render(<TaskRow task={taskWithDue} workItemId="1" onUpdated={jest.fn()} />);
    expect(screen.getByText('due 2024-12-31')).toBeInTheDocument();
  });
});
