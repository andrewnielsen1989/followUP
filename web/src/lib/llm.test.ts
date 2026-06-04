import { WorkItem, Task } from './types';

jest.mock('@anthropic-ai/sdk', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('./settings', () => ({
  loadConfig: jest.fn(),
  hasApiKey: jest.fn(),
}));

import { generateTasks, getProgressRecommendation, getOverallRecommendations } from './llm';
import Anthropic from '@anthropic-ai/sdk';
import { loadConfig } from './settings';

const MockAnthropic = Anthropic as jest.MockedClass<typeof Anthropic>;
const mockLoadConfig = loadConfig as jest.Mock;

function makeTextResponse(text: string) {
  return {
    content: [{ type: 'text', text }],
  };
}

const baseWorkItem: WorkItem = {
  id: 1,
  title: 'Build API layer',
  description: 'REST endpoints for the app',
  status: 'active',
  tags: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

const baseTask: Task = {
  id: 10,
  workItemId: 1,
  title: 'Write route handlers',
  description: '',
  status: 'done',
  priority: 'high',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('web/lib/llm', () => {
  let mockCreate: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCreate = jest.fn();
    MockAnthropic.mockImplementation(() => ({ messages: { create: mockCreate } } as any));
    mockLoadConfig.mockReturnValue({ apiKey: 'sk-test', model: 'claude-sonnet-4-6' });
  });

  afterEach(() => jest.restoreAllMocks());

  describe('generateTasks', () => {
    it('throws when no API key is configured', async () => {
      mockLoadConfig.mockReturnValue({ model: 'claude-sonnet-4-6' });

      await expect(generateTasks(baseWorkItem, [])).rejects.toThrow(
        'No API key configured'
      );
    });

    it('calls messages.create and parses JSON array from response', async () => {
      const expected = [
        { title: 'Define schema', description: 'Schema design', priority: 'high' },
        { title: 'Write tests', description: 'Unit tests', priority: 'medium' },
      ];
      mockCreate.mockResolvedValue(makeTextResponse(JSON.stringify(expected)));

      const result = await generateTasks(baseWorkItem, []);

      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Define schema');
    });

    it('passes model from config to messages.create', async () => {
      mockLoadConfig.mockReturnValue({ apiKey: 'sk-test', model: 'claude-haiku-4' });
      mockCreate.mockResolvedValue(makeTextResponse('[{"title":"T","description":"d","priority":"low"}]'));

      await generateTasks(baseWorkItem, []);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ model: 'claude-haiku-4' })
      );
    });

    it('includes existing tasks in the prompt', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('[{"title":"New","description":"d","priority":"low"}]'));

      await generateTasks(baseWorkItem, [baseTask]);

      const callArg = mockCreate.mock.calls[0][0];
      const content = callArg.messages[0].content as string;
      expect(content).toContain('Write route handlers');
    });

    it('throws when response has no JSON array', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Sorry, cannot do that.'));

      await expect(generateTasks(baseWorkItem, [])).rejects.toThrow(
        'Could not parse task list from API response'
      );
    });

    it('throws when response content type is not text', async () => {
      mockCreate.mockResolvedValue({ content: [{ type: 'tool_use', id: 'x', name: 'fn', input: {} }] });

      await expect(generateTasks(baseWorkItem, [])).rejects.toThrow(
        'Unexpected response type from API'
      );
    });
  });

  describe('getProgressRecommendation', () => {
    it('calls messages.create and returns trimmed text', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('  Focus on authentication next.  '));

      const result = await getProgressRecommendation(baseWorkItem, [baseTask]);

      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(result).toBe('Focus on authentication next.');
    });

    it('includes work item title in prompt', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Focus here'));

      await getProgressRecommendation(baseWorkItem, [baseTask]);

      const callArg = mockCreate.mock.calls[0][0];
      const content = callArg.messages[0].content as string;
      expect(content).toContain('Build API layer');
    });

    it('handles empty task list', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Add tasks first.'));

      const result = await getProgressRecommendation(baseWorkItem, []);

      expect(result).toBe('Add tasks first.');
      const content = mockCreate.mock.calls[0][0].messages[0].content as string;
      expect(content).toContain('No tasks defined');
    });

    it('throws when no API key', async () => {
      mockLoadConfig.mockReturnValue({ model: 'claude-sonnet-4-6' });

      await expect(getProgressRecommendation(baseWorkItem, [])).rejects.toThrow(
        'No API key configured'
      );
    });
  });

  describe('getOverallRecommendations', () => {
    it('calls messages.create and returns trimmed text', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('  1. Focus on X\n2. Tackle Y  '));

      const result = await getOverallRecommendations([baseWorkItem], [baseTask]);

      expect(result).toBe('1. Focus on X\n2. Tackle Y');
    });

    it('includes work item title and status in prompt', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Recommendations'));

      await getOverallRecommendations([baseWorkItem], [baseTask]);

      const content = mockCreate.mock.calls[0][0].messages[0].content as string;
      expect(content).toContain('Build API layer');
      expect(content).toContain('active');
    });

    it('includes done/in_progress/blocked task counts', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Focus here'));

      const tasks: Task[] = [
        { ...baseTask, id: 1, status: 'done' },
        { ...baseTask, id: 2, status: 'in_progress' },
        { ...baseTask, id: 3, status: 'blocked' },
      ];

      await getOverallRecommendations([baseWorkItem], tasks);

      const content = mockCreate.mock.calls[0][0].messages[0].content as string;
      expect(content).toContain('1 done');
      expect(content).toContain('1 in progress');
      expect(content).toContain('1 blocked');
    });

    it('handles empty work items', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Nothing yet.'));

      const result = await getOverallRecommendations([], []);

      expect(result).toBe('Nothing yet.');
      const content = mockCreate.mock.calls[0][0].messages[0].content as string;
      expect(content).toContain('No work items yet');
    });

    it('throws when no API key', async () => {
      mockLoadConfig.mockReturnValue({ model: 'claude-sonnet-4-6' });

      await expect(getOverallRecommendations([], [])).rejects.toThrow(
        'No API key configured'
      );
    });
  });
});
