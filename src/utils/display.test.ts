import { statusColor, taskStatusColor, priorityColor } from './display';
import { WorkItemStatus, TaskStatus, TaskPriority } from '../models/types';

const stripAnsi = (s: string) => s.replace(/\x1B\[[0-9;]*m/g, '');

describe('display utils', () => {
  afterEach(() => jest.restoreAllMocks());

  describe('statusColor', () => {
    const statuses: WorkItemStatus[] = ['backlog', 'active', 'paused', 'completed', 'archived'];

    it.each(statuses)('output for "%s" contains the status text', (status) => {
      const result = statusColor(status);
      expect(stripAnsi(result)).toContain(status);
    });

    it('returns a string for every valid status', () => {
      statuses.forEach(status => {
        expect(typeof statusColor(status)).toBe('string');
        expect(statusColor(status).length).toBeGreaterThan(0);
      });
    });

    it('backlog is gray-colored (different from active)', () => {
      const backlog = statusColor('backlog');
      const active = statusColor('active');
      // ANSI codes will differ
      expect(backlog).not.toBe(active);
    });

    it('active contains the word "active"', () => {
      expect(stripAnsi(statusColor('active'))).toBe('active');
    });

    it('completed contains the word "completed"', () => {
      expect(stripAnsi(statusColor('completed'))).toBe('completed');
    });

    it('archived contains the word "archived"', () => {
      expect(stripAnsi(statusColor('archived'))).toBe('archived');
    });

    it('paused contains the word "paused"', () => {
      expect(stripAnsi(statusColor('paused'))).toBe('paused');
    });
  });

  describe('taskStatusColor', () => {
    it('todo contains "todo"', () => {
      expect(stripAnsi(taskStatusColor('todo'))).toBe('todo');
    });

    it('in_progress renders as "in progress" (underscore replaced by space)', () => {
      expect(stripAnsi(taskStatusColor('in_progress'))).toBe('in progress');
    });

    it('done contains "done"', () => {
      expect(stripAnsi(taskStatusColor('done'))).toBe('done');
    });

    it('blocked contains "blocked"', () => {
      expect(stripAnsi(taskStatusColor('blocked'))).toBe('blocked');
    });

    it('returns a non-empty string for every valid status', () => {
      const statuses: TaskStatus[] = ['todo', 'in_progress', 'done', 'blocked'];
      statuses.forEach(s => {
        expect(taskStatusColor(s).length).toBeGreaterThan(0);
      });
    });

    it('each status produces a different output string', () => {
      const statuses: TaskStatus[] = ['todo', 'in_progress', 'done', 'blocked'];
      const outputs = statuses.map(taskStatusColor);
      const unique = new Set(outputs);
      expect(unique.size).toBe(statuses.length);
    });
  });

  describe('priorityColor', () => {
    it('low contains "low"', () => {
      expect(stripAnsi(priorityColor('low'))).toBe('low');
    });

    it('medium contains "medium"', () => {
      expect(stripAnsi(priorityColor('medium'))).toBe('medium');
    });

    it('high contains "high"', () => {
      expect(stripAnsi(priorityColor('high'))).toBe('high');
    });

    it('urgent contains "urgent"', () => {
      expect(stripAnsi(priorityColor('urgent'))).toBe('urgent');
    });

    it('returns a non-empty string for every valid priority', () => {
      const priorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
      priorities.forEach(p => {
        expect(priorityColor(p).length).toBeGreaterThan(0);
      });
    });

    it('each priority produces a different output string', () => {
      const priorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
      const outputs = priorities.map(priorityColor);
      const unique = new Set(outputs);
      expect(unique.size).toBe(priorities.length);
    });
  });
});
