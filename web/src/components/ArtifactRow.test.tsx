import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ArtifactRow from './ArtifactRow';
import { Artifact } from '@/lib/types';

global.fetch = jest.fn();

function mockFetchOk() {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: async () => ({}),
  });
}

const linkArtifact: Artifact = {
  id: 1,
  workItemId: 10,
  type: 'link',
  title: 'Project Repo',
  content: 'https://github.com/example/repo',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const noteArtifact: Artifact = {
  id: 2,
  workItemId: 10,
  type: 'note',
  title: 'Meeting Notes',
  content: 'Discussed the architecture',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const fileArtifact: Artifact = {
  id: 3,
  workItemId: 10,
  type: 'file',
  title: 'Config File',
  content: '/etc/app/config.yaml',
  createdAt: '2024-01-01T00:00:00.000Z',
};

describe('ArtifactRow', () => {
  beforeEach(() => {
    (global.fetch as jest.Mock).mockReset();
    mockFetchOk();

    // Mock window.confirm
    Object.defineProperty(window, 'confirm', {
      writable: true,
      value: jest.fn(() => true),
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('renders the artifact title', () => {
    render(<ArtifactRow artifact={linkArtifact} workItemId="10" onDeleted={jest.fn()} />);
    expect(screen.getByText('Project Repo')).toBeInTheDocument();
  });

  it('renders the artifact content', () => {
    render(<ArtifactRow artifact={linkArtifact} workItemId="10" onDeleted={jest.fn()} />);
    expect(screen.getByText('https://github.com/example/repo')).toBeInTheDocument();
  });

  it('link-type artifact renders content as an <a> tag', () => {
    render(<ArtifactRow artifact={linkArtifact} workItemId="10" onDeleted={jest.fn()} />);
    const link = screen.getByRole('link', { name: /github/i });
    expect(link).toHaveAttribute('href', 'https://github.com/example/repo');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('note-type artifact renders content as plain text (no anchor)', () => {
    render(<ArtifactRow artifact={noteArtifact} workItemId="10" onDeleted={jest.fn()} />);
    expect(screen.getByText('Discussed the architecture')).toBeInTheDocument();
    // No <a> for the content
    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
  });

  it('file-type artifact renders content as plain text (no anchor)', () => {
    render(<ArtifactRow artifact={fileArtifact} workItemId="10" onDeleted={jest.fn()} />);
    expect(screen.getByText('/etc/app/config.yaml')).toBeInTheDocument();
    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
  });

  it('renders optional description when present', () => {
    const withDesc = { ...noteArtifact, description: 'Follow-up from standup' };
    render(<ArtifactRow artifact={withDesc} workItemId="10" onDeleted={jest.fn()} />);
    expect(screen.getByText('Follow-up from standup')).toBeInTheDocument();
  });

  it('delete button calls DELETE endpoint when confirm returns true', async () => {
    const onDeleted = jest.fn();
    render(<ArtifactRow artifact={noteArtifact} workItemId="10" onDeleted={onDeleted} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /✕/ }));
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/work-items/10/artifacts/2',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('delete button calls onDeleted after successful delete', async () => {
    const onDeleted = jest.fn();
    render(<ArtifactRow artifact={noteArtifact} workItemId="10" onDeleted={onDeleted} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /✕/ }));
    });

    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledTimes(1);
    });
  });

  it('does not call DELETE when confirm returns false', async () => {
    (window.confirm as jest.Mock).mockReturnValue(false);
    const onDeleted = jest.fn();
    render(<ArtifactRow artifact={noteArtifact} workItemId="10" onDeleted={onDeleted} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /✕/ }));
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
