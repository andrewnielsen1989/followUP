import Anthropic from '@anthropic-ai/sdk';
import { WorkItem, Task, TaskPriority } from '../models/types';
import { loadConfig } from '../config/settings';

function getClient(): Anthropic {
  const config = loadConfig();
  if (!config.apiKey) {
    throw new Error('No API key configured. Go to Settings to add your Anthropic API key.');
  }
  return new Anthropic({ apiKey: config.apiKey });
}

const SYSTEM_PROMPT = `You are a focused productivity assistant helping users manage work items and tasks.
You break down complex ideas into concrete, actionable tasks and give practical, prioritised recommendations.
Be direct and concise. When generating tasks, make each one specific and completable.`;

export async function generateTasks(
  workItem: WorkItem,
  existingTasks: Task[]
): Promise<Array<{ title: string; description: string; priority: TaskPriority }>> {
  const client = getClient();
  const { model } = loadConfig();

  const existingSection = existingTasks.length > 0
    ? `\n\nExisting tasks (avoid duplicating these):\n${existingTasks.map(t => `- ${t.title} [${t.status}]`).join('\n')}`
    : '';

  const response = await client.messages.create({
    model,
    max_tokens: 1024,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{
      role: 'user',
      content: `Break this work item into 3-7 specific, actionable tasks:

Title: ${workItem.title}
Description: ${workItem.description || 'No description provided'}
Status: ${workItem.status}${existingSection}

Reply with a JSON array only — no markdown, no other text:
[{"title":"...","description":"...","priority":"low|medium|high|urgent"}]`,
    }],
  });

  const text = response.content[0];
  if (text.type !== 'text') throw new Error('Unexpected response type from API');

  const match = text.text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('Could not parse task list from API response');

  return JSON.parse(match[0]);
}

export async function getProgressRecommendation(workItem: WorkItem, tasks: Task[]): Promise<string> {
  const client = getClient();
  const { model } = loadConfig();

  const done = tasks.filter(t => t.status === 'done').length;
  const taskLines = tasks.length > 0
    ? tasks.map(t => `- [${t.status}] ${t.title} (${t.priority})`).join('\n')
    : 'No tasks defined.';

  const response = await client.messages.create({
    model,
    max_tokens: 512,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{
      role: 'user',
      content: `Give a brief (2-3 sentence) recommendation on what to do next for this work item:

Work item: ${workItem.title}
Description: ${workItem.description || 'None'}
Status: ${workItem.status}
Progress: ${done}/${tasks.length} tasks done

Tasks:
${taskLines}`,
    }],
  });

  const text = response.content[0];
  if (text.type !== 'text') throw new Error('Unexpected response type from API');
  return text.text.trim();
}

export async function getOverallRecommendations(workItems: WorkItem[], allTasks: Task[]): Promise<string> {
  const client = getClient();
  const { model } = loadConfig();

  const summary = workItems.length > 0
    ? workItems.map(wi => {
        const wt = allTasks.filter(t => t.workItemId === wi.id);
        const done = wt.filter(t => t.status === 'done').length;
        const inProgress = wt.filter(t => t.status === 'in_progress').length;
        const blocked = wt.filter(t => t.status === 'blocked').length;
        return `- "${wi.title}" [${wi.status}] — ${wt.length} tasks (${done} done, ${inProgress} in progress, ${blocked} blocked)`;
      }).join('\n')
    : 'No work items yet.';

  const response = await client.messages.create({
    model,
    max_tokens: 768,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{
      role: 'user',
      content: `Review my work items and give me 3-5 numbered, actionable recommendations on what to focus on:

${summary}`,
    }],
  });

  const text = response.content[0];
  if (text.type !== 'text') throw new Error('Unexpected response type from API');
  return text.text.trim();
}
