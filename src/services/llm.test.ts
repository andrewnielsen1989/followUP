import { WorkItem, Task, Config } from '../models/types';

const mockCreate = jest.fn();

jest.mock('@anthropic-ai/sdk', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    messages: { create: mockCreate },
  })),
}));

const mockLoadConfig = jest.fn<Config, []>(() => ({ apiKey: 'sk-test', model: 'claude-sonnet-4-6' }));

jest.mock('../config/settings', () => ({
  loadConfig: mockLoadConfig,
  hasApiKey: jest.fn(() => true),
}));

import { generateTasks, getProgressRecommendation, getOverallRecommendations } from './llm';

function makeTextResponse(text: string) {
  return {
    content: [{ type: 'text', text }],
  };
}

const baseWorkItem: WorkItem = {
  id: 1,
  title: 'Build login page',
  description: 'Create a secure login page',
  status: 'active',
  tags: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

const baseTask: Task = {
  id: 10,
  workItemId: 1,
  title: 'Design mockup',
  description: '',
  status: 'done',
  priority: 'medium',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('llm service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
      const tasks = [
        { title: 'Task A', description: 'Do A', priority: 'high' },
        { title: 'Task B', description: 'Do B', priority: 'medium' },
      ];
      mockCreate.mockResolvedValue(makeTextResponse(JSON.stringify(tasks)));

      const result = await generateTasks(baseWorkItem, []);

      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Task A');
      expect(result[1].priority).toBe('medium');
    });

    it('passes model from config to messages.create', async () => {
      mockLoadConfig.mockReturnValue({ apiKey: 'sk-test', model: 'claude-opus-4' });
      mockCreate.mockResolvedValue(makeTextResponse('[{"title":"T","description":"d","priority":"low"}]'));

      await generateTasks(baseWorkItem, []);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ model: 'claude-opus-4' })
      );
    });

    it('includes existing tasks in the prompt when they exist', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('[{"title":"New","description":"d","priority":"low"}]'));

      await generateTasks(baseWorkItem, [baseTask]);

      const callArg = mockCreate.mock.calls[0][0];
      const userContent = callArg.messages[0].content as string;
      expect(userContent).toContain('Design mockup');
      expect(userContent).toContain('done');
    });

    it('does not include existing tasks section when array is empty', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('[{"title":"T","description":"d","priority":"low"}]'));

      await generateTasks(baseWorkItem, []);

      const callArg = mockCreate.mock.calls[0][0];
      const userContent = callArg.messages[0].content as string;
      expect(userContent).not.toContain('Existing tasks');
    });

    it('throws when response has no JSON array', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Sorry, I cannot help with that.'));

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
      mockCreate.mockResolvedValue(makeTextResponse('  Focus on the next step.  '));

      const result = await getProgressRecommendation(baseWorkItem, [baseTask]);

      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(result).toBe('Focus on the next step.');
    });

    it('includes work item title and task details in the prompt', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Recommendation text'));

      await getProgressRecommendation(baseWorkItem, [baseTask]);

      const callArg = mockCreate.mock.calls[0][0];
      const content = callArg.messages[0].content as string;
      expect(content).toContain('Build login page');
      expect(content).toContain('Design mockup');
    });

    it('handles empty task list gracefully', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Add some tasks first.'));

      const result = await getProgressRecommendation(baseWorkItem, []);

      expect(result).toBe('Add some tasks first.');
      const callArg = mockCreate.mock.calls[0][0];
      const content = callArg.messages[0].content as string;
      expect(content).toContain('No tasks defined');
    });

    it('throws when no API key is configured', async () => {
      mockLoadConfig.mockReturnValue({ model: 'claude-sonnet-4-6' });

      await expect(getProgressRecommendation(baseWorkItem, [])).rejects.toThrow(
        'No API key configured'
      );
    });

    it('throws when response type is not text', async () => {
      mockCreate.mockResolvedValue({ content: [{ type: 'tool_use', id: 'x', name: 'fn', input: {} }] });

      await expect(getProgressRecommendation(baseWorkItem, [])).rejects.toThrow(
        'Unexpected response type from API'
      );
    });
  });

  describe('getOverallRecommendations', () => {
    it('calls messages.create and returns trimmed text', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('  1. Do X\n2. Do Y  '));

      const result = await getOverallRecommendations([baseWorkItem], [baseTask]);

      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(result).toBe('1. Do X\n2. Do Y');
    });

    it('includes work item summary in the prompt', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Recommendations here'));

      await getOverallRecommendations([baseWorkItem], [baseTask]);

      const callArg = mockCreate.mock.calls[0][0];
      const content = callArg.messages[0].content as string;
      expect(content).toContain('Build login page');
      expect(content).toContain('active');
    });

    it('includes task counts in the summary', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Focus here'));

      const tasks: Task[] = [
        { ...baseTask, id: 1, status: 'done' },
        { ...baseTask, id: 2, status: 'in_progress' },
        { ...baseTask, id: 3, status: 'blocked' },
      ];

      await getOverallRecommendations([baseWorkItem], tasks);

      const callArg = mockCreate.mock.calls[0][0];
      const content = callArg.messages[0].content as string;
      expect(content).toContain('1 done');
      expect(content).toContain('1 in progress');
      expect(content).toContain('1 blocked');
    });

    it('handles empty work items list', async () => {
      mockCreate.mockResolvedValue(makeTextResponse('Nothing to review yet.'));

      const result = await getOverallRecommendations([], []);

      expect(result).toBe('Nothing to review yet.');
      const callArg = mockCreate.mock.calls[0][0];
      const content = callArg.messages[0].content as string;
      expect(content).toContain('No work items yet');
    });

    it('throws when no API key is configured', async () => {
      mockLoadConfig.mockReturnValue({ model: 'claude-sonnet-4-6' });

      await expect(getOverallRecommendations([], [])).rejects.toThrow(
        'No API key configured'
      );
    });
  });
});
