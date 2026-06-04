import '@testing-library/jest-dom';
import React from 'react';
import { render, screen } from '@testing-library/react';
import WorkItemCard from './WorkItemCard';
import { WorkItem } from '@/lib/types';

type CardItem = WorkItem & { taskCount: number; doneCount: number };

function makeItem(overrides: Partial<CardItem> = {}): CardItem {
  return {
    id: 1,
    title: 'My Work Item',
    description: '',
    status: 'active',
    tags: [],
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    taskCount: 0,
    doneCount: 0,
    ...overrides,
  };
}

describe('WorkItemCard', () => {
  afterEach(() => jest.restoreAllMocks());

  it('renders the work item title', () => {
    render(<WorkItemCard item={makeItem({ title: 'Deploy service' })} onUpdated={jest.fn()} />);
    expect(screen.getByText('Deploy service')).toBeInTheDocument();
  });

  it('renders the status badge', () => {
    render(<WorkItemCard item={makeItem({ status: 'paused' })} onUpdated={jest.fn()} />);
    expect(screen.getByText('paused')).toBeInTheDocument();
  });

  it('shows tag chips when tags are present', () => {
    render(
      <WorkItemCard
        item={makeItem({ tags: ['frontend', 'urgent'] })}
        onUpdated={jest.fn()}
      />
    );
    expect(screen.getByText('frontend')).toBeInTheDocument();
    expect(screen.getByText('urgent')).toBeInTheDocument();
  });

  it('does not render tag chips when tags array is empty', () => {
    const { container } = render(<WorkItemCard item={makeItem({ tags: [] })} onUpdated={jest.fn()} />);
    // The tag container div with gap-1 should not be present
    expect(container.querySelector('.flex.flex-wrap.gap-1')).toBeNull();
  });

  it('shows "No tasks" when taskCount is 0', () => {
    render(<WorkItemCard item={makeItem({ taskCount: 0, doneCount: 0 })} onUpdated={jest.fn()} />);
    expect(screen.getByText('No tasks')).toBeInTheDocument();
  });

  it('shows progress fraction when taskCount > 0', () => {
    render(<WorkItemCard item={makeItem({ taskCount: 5, doneCount: 3 })} onUpdated={jest.fn()} />);
    expect(screen.getByText('3/5 tasks done')).toBeInTheDocument();
  });

  it('shows percentage when taskCount > 0', () => {
    render(<WorkItemCard item={makeItem({ taskCount: 4, doneCount: 2 })} onUpdated={jest.fn()} />);
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('renders a progress bar element when taskCount > 0', () => {
    const { container } = render(
      <WorkItemCard item={makeItem({ taskCount: 4, doneCount: 1 })} onUpdated={jest.fn()} />
    );
    // The progress bar is a h-1 div inside the track div
    const bar = container.querySelector('.h-full.bg-blue-500');
    expect(bar).not.toBeNull();
  });

  it('the entire card is a link to /work-items/[id]', () => {
    render(<WorkItemCard item={makeItem({ id: 7 })} onUpdated={jest.fn()} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/work-items/7');
  });

  it('renders description when present', () => {
    render(
      <WorkItemCard item={makeItem({ description: 'Some description text' })} onUpdated={jest.fn()} />
    );
    expect(screen.getByText('Some description text')).toBeInTheDocument();
  });
});
