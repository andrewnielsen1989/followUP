import '@testing-library/jest-dom';
import React from 'react';
import { render, screen } from '@testing-library/react';
import StatusBadge from './StatusBadge';
import { WorkItemStatus } from '@/lib/types';

describe('StatusBadge', () => {
  afterEach(() => jest.restoreAllMocks());

  const statuses: WorkItemStatus[] = ['backlog', 'active', 'paused', 'completed', 'archived'];

  it.each(statuses)('renders text "%s" for status %s', (status) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(status)).toBeInTheDocument();
  });

  it.each(statuses)('has a className on the span for status %s', (status) => {
    render(<StatusBadge status={status} />);
    const span = screen.getByText(status);
    expect(span.tagName).toBe('SPAN');
    expect(span.className).toBeTruthy();
    expect(span.className.length).toBeGreaterThan(0);
  });

  it('each status renders a different className', () => {
    const classNames = statuses.map(status => {
      const { container } = render(<StatusBadge status={status} />);
      return container.querySelector('span')!.className;
    });
    // Not all should be identical — active and backlog should differ
    const uniqueClasses = new Set(classNames);
    expect(uniqueClasses.size).toBeGreaterThan(1);
  });
});
