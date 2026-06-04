import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import WorkItemForm from './WorkItemForm';
import { WorkItem } from '@/lib/types';

global.fetch = jest.fn();

const baseItem: WorkItem = {
  id: 5,
  title: 'Existing Item',
  description: 'Some description',
  status: 'active',
  tags: ['tag1', 'tag2'],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

function mockFetchOk() {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: async () => ({}),
  });
}

describe('WorkItemForm', () => {
  beforeEach(() => {
    (global.fetch as jest.Mock).mockReset();
    mockFetchOk();
  });

  afterEach(() => jest.restoreAllMocks());

  // Inputs in DOM order: [0] title, [1] description (textarea), [2] tags
  function getTitleInput() { return screen.getAllByRole('textbox')[0]; }
  function getDescriptionInput() { return screen.getAllByRole('textbox')[1]; }
  function getTagsInput() { return screen.getAllByRole('textbox')[2]; }

  describe('create mode (no item prop)', () => {
    it('renders empty title input', () => {
      render(<WorkItemForm onSaved={jest.fn()} onCancel={jest.fn()} />);
      expect(getTitleInput()).toHaveValue('');
    });

    it('submit button is disabled when title is empty', () => {
      render(<WorkItemForm onSaved={jest.fn()} onCancel={jest.fn()} />);
      expect(screen.getByRole('button', { name: /create/i })).toBeDisabled();
    });

    it('submit button is enabled after typing a title', async () => {
      render(<WorkItemForm onSaved={jest.fn()} onCancel={jest.fn()} />);
      await act(async () => {
        fireEvent.change(getTitleInput(), { target: { value: 'New Work Item' } });
      });
      expect(screen.getByRole('button', { name: /create/i })).not.toBeDisabled();
    });

    it('POSTs to /api/work-items on submit with title, description, status, and tags', async () => {
      const onSaved = jest.fn();
      render(<WorkItemForm onSaved={onSaved} onCancel={jest.fn()} />);

      await act(async () => {
        fireEvent.change(getTitleInput(), { target: { value: 'New Item' } });
        fireEvent.change(getDescriptionInput(), { target: { value: 'A description' } });
        fireEvent.change(getTagsInput(), { target: { value: 'alpha, beta' } });
      });

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /create/i }));
      });

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          '/api/work-items',
          expect.objectContaining({ method: 'POST', headers: { 'Content-Type': 'application/json' } })
        );
      });

      const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
      expect(body.title).toBe('New Item');
      expect(body.description).toBe('A description');
      expect(body.tags).toEqual(['alpha', 'beta']);
      expect(body.status).toBe('backlog');
    });

    it('calls onSaved after successful POST', async () => {
      const onSaved = jest.fn();
      render(<WorkItemForm onSaved={onSaved} onCancel={jest.fn()} />);

      await act(async () => {
        fireEvent.change(getTitleInput(), { target: { value: 'New Item' } });
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /create/i }));
      });

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    });

    it('calls onCancel when Cancel button is clicked', () => {
      const onCancel = jest.fn();
      render(<WorkItemForm onSaved={jest.fn()} onCancel={onCancel} />);
      fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
      expect(onCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('edit mode (item prop provided)', () => {
    it('pre-fills title from item prop', () => {
      render(<WorkItemForm item={baseItem} onSaved={jest.fn()} onCancel={jest.fn()} />);
      expect(getTitleInput()).toHaveValue('Existing Item');
    });

    it('pre-fills description from item prop', () => {
      render(<WorkItemForm item={baseItem} onSaved={jest.fn()} onCancel={jest.fn()} />);
      expect(getDescriptionInput()).toHaveValue('Some description');
    });

    it('pre-fills tags from item prop as comma-separated string', () => {
      render(<WorkItemForm item={baseItem} onSaved={jest.fn()} onCancel={jest.fn()} />);
      expect(getTagsInput()).toHaveValue('tag1, tag2');
    });

    it('shows "Save Changes" button in edit mode', () => {
      render(<WorkItemForm item={baseItem} onSaved={jest.fn()} onCancel={jest.fn()} />);
      expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
    });

    it('PUTs to /api/work-items/[id] on submit', async () => {
      const onSaved = jest.fn();
      render(<WorkItemForm item={baseItem} onSaved={onSaved} onCancel={jest.fn()} />);

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
      });

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          `/api/work-items/${baseItem.id}`,
          expect.objectContaining({ method: 'PUT' })
        );
      });
    });

    it('calls onSaved after successful PUT', async () => {
      const onSaved = jest.fn();
      render(<WorkItemForm item={baseItem} onSaved={onSaved} onCancel={jest.fn()} />);

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
      });

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    });

    it('submit disabled when title is cleared', async () => {
      render(<WorkItemForm item={baseItem} onSaved={jest.fn()} onCancel={jest.fn()} />);

      await act(async () => {
        fireEvent.change(getTitleInput(), { target: { value: '' } });
      });

      expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    });
  });
});
