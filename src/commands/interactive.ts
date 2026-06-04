import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import * as store from '../db/store';
import { loadConfig, saveConfig, hasApiKey } from '../config/settings';
import * as llm from '../services/llm';
import * as display from '../utils/display';
import { WorkItem, Task, Artifact, WorkItemStatus, TaskStatus, TaskPriority, ArtifactType } from '../models/types';

function now(): string {
  return new Date().toISOString();
}

// ─── Main Menu ────────────────────────────────────────────────────────────────

export async function mainMenu(): Promise<void> {
  while (true) {
    display.printHeader('AgentClinic');

    const allItems = store.workItems.getAll();
    const allTasks = store.tasks.getAll();
    const activeCount = allItems.filter(w => w.status === 'active').length;
    const pendingCount = allTasks.filter(t => t.status === 'todo' || t.status === 'in_progress').length;

    if (allItems.length > 0) {
      console.log(chalk.dim(`  ${allItems.length} work items  •  ${activeCount} active  •  ${pendingCount} pending tasks\n`));
    }

    const apiStatus = hasApiKey() ? chalk.green('✓ API key set') : chalk.dim('no API key');
    console.log(chalk.dim(`  Model: ${loadConfig().model}  •  ${apiStatus}\n`));

    const { action } = await inquirer.prompt<{ action: string }>([{
      type: 'list',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { name: '📋  View / Manage Work Items', value: 'view_items' },
        { name: '✨  Add New Work Item', value: 'add_item' },
        new inquirer.Separator(),
        {
          name: hasApiKey()
            ? '🤖  AI: Generate Tasks for a Work Item'
            : '🤖  AI: Generate Tasks                (requires API key)',
          value: 'ai_generate_tasks',
        },
        {
          name: hasApiKey()
            ? '🤖  AI: Overall Recommendations'
            : '🤖  AI: Overall Recommendations       (requires API key)',
          value: 'ai_recommendations',
        },
        new inquirer.Separator(),
        { name: '⚙️   Configure Settings', value: 'config' },
        { name: '❌  Exit', value: 'exit' },
      ] as any[],
    }]);

    switch (action) {
      case 'view_items':        await viewWorkItems(); break;
      case 'add_item':          await addWorkItem(); break;
      case 'ai_generate_tasks': await aiGenerateTasks(); break;
      case 'ai_recommendations':await aiOverallRecommendations(); break;
      case 'config':            await configureSettings(); break;
      case 'exit':
        console.log(chalk.dim('\nGoodbye!\n'));
        process.exit(0);
    }
  }
}

// ─── Work Items List ──────────────────────────────────────────────────────────

async function viewWorkItems(): Promise<void> {
  const allItems = store.workItems.getAll();
  const allTasks = store.tasks.getAll();

  display.printHeader('Work Items');
  display.printWorkItemsTable(allItems, allTasks);
  console.log();

  if (allItems.length === 0) {
    await pressEnter();
    return;
  }

  const choices: any[] = allItems.map(wi => ({
    name: `${wi.title}  ${display.statusColor(wi.status)}`,
    value: wi.id,
  }));
  choices.push(new inquirer.Separator(), { name: '← Back', value: -1 });

  const { itemId } = await inquirer.prompt<{ itemId: number }>([{
    type: 'list',
    name: 'itemId',
    message: 'Select a work item to manage:',
    choices,
  }]);

  if (itemId !== -1) await manageWorkItem(itemId);
}

// ─── Add Work Item ────────────────────────────────────────────────────────────

async function addWorkItem(): Promise<void> {
  display.printHeader('Add Work Item');

  const answers = await inquirer.prompt<{
    title: string;
    description: string;
    status: WorkItemStatus;
    tags: string;
  }>([
    {
      type: 'input',
      name: 'title',
      message: 'Title:',
      validate: (v: string) => v.trim().length > 0 || 'Title is required',
    },
    {
      type: 'input',
      name: 'description',
      message: 'Description (optional):',
    },
    {
      type: 'list',
      name: 'status',
      message: 'Initial status:',
      choices: [
        { name: 'Backlog  — idea not yet started', value: 'backlog' },
        { name: 'Active   — currently working on it', value: 'active' },
      ],
      default: 'backlog',
    },
    {
      type: 'input',
      name: 'tags',
      message: 'Tags (comma-separated, optional):',
    },
  ]);

  const tags = answers.tags
    ? answers.tags.split(',').map(t => t.trim()).filter(t => t.length > 0)
    : [];

  const item: WorkItem = {
    id: store.nextId(),
    title: answers.title.trim(),
    description: answers.description.trim(),
    status: answers.status,
    tags,
    createdAt: now(),
    updatedAt: now(),
  };

  store.workItems.create(item);
  console.log(chalk.green('\n✓ Work item created!\n'));

  const { next } = await inquirer.prompt<{ next: string }>([{
    type: 'list',
    name: 'next',
    message: 'What next?',
    choices: [
      ...(hasApiKey() ? [{ name: '🤖 Let AI suggest tasks', value: 'ai_tasks' }] : []),
      { name: '➕ Add tasks manually', value: 'add_task' },
      { name: 'Manage this work item', value: 'manage' },
      { name: '← Back to main menu', value: 'back' },
    ],
  }]);

  if (next === 'ai_tasks') await aiGenerateTasksForItem(item);
  else if (next === 'add_task') await addTask(item.id);
  else if (next === 'manage') await manageWorkItem(item.id);
}

// ─── Manage Work Item ─────────────────────────────────────────────────────────

async function manageWorkItem(id: number): Promise<void> {
  while (true) {
    const item = store.workItems.getById(id);
    if (!item) { console.log(chalk.red('Work item not found.')); return; }

    const itemTasks = store.tasks.getByWorkItem(id);
    const itemArtifacts = store.artifacts.getByWorkItem(id);

    display.printHeader(`Work Item: ${item.title}`);
    display.printWorkItemDetail(item, itemTasks, itemArtifacts);

    const { action } = await inquirer.prompt<{ action: string }>([{
      type: 'list',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { name: '➕  Add Task', value: 'add_task' },
        ...(itemTasks.length > 0 ? [{ name: '✏️   Edit / Update Task', value: 'edit_task' }] : []),
        { name: '📎  Add Artifact  (file · link · note)', value: 'add_artifact' },
        ...(itemArtifacts.length > 0 ? [{ name: '🗑️   Remove Artifact', value: 'remove_artifact' }] : []),
        new inquirer.Separator(),
        ...(hasApiKey() ? [
          { name: '🤖  AI: Suggest Tasks', value: 'ai_tasks' },
          { name: '🤖  AI: Progress Recommendation', value: 'ai_progress' },
        ] : []),
        new inquirer.Separator(),
        { name: '✏️   Edit Work Item', value: 'edit' },
        { name: '🔄  Change Status', value: 'status' },
        { name: '🗑️   Delete Work Item', value: 'delete' },
        new inquirer.Separator(),
        { name: '← Back', value: 'back' },
      ] as any[],
    }]);

    switch (action) {
      case 'add_task':        await addTask(id); break;
      case 'edit_task':       await editTask(id); break;
      case 'add_artifact':    await addArtifact(id); break;
      case 'remove_artifact': await removeArtifact(id); break;
      case 'ai_tasks':        await aiGenerateTasksForItem(item); break;
      case 'ai_progress':     await aiProgressRecommendation(item); break;
      case 'edit':            await editWorkItem(id); break;
      case 'status':          await changeWorkItemStatus(id); break;
      case 'delete':
        if (await confirmDelete('work item and all its tasks/artifacts')) {
          store.workItems.delete(id);
          console.log(chalk.green('\n✓ Deleted.\n'));
          return;
        }
        break;
      case 'back': return;
    }
  }
}

async function editWorkItem(id: number): Promise<void> {
  const item = store.workItems.getById(id);
  if (!item) return;

  const answers = await inquirer.prompt<{ title: string; description: string; tags: string }>([
    { type: 'input', name: 'title', message: 'Title:', default: item.title },
    { type: 'input', name: 'description', message: 'Description:', default: item.description },
    { type: 'input', name: 'tags', message: 'Tags (comma-separated):', default: item.tags.join(', ') },
  ]);

  store.workItems.update(id, {
    title: answers.title.trim(),
    description: answers.description.trim(),
    tags: answers.tags.split(',').map(t => t.trim()).filter(t => t.length > 0),
  });
  console.log(chalk.green('\n✓ Updated!\n'));
}

async function changeWorkItemStatus(id: number): Promise<void> {
  const item = store.workItems.getById(id);
  if (!item) return;

  const { status } = await inquirer.prompt<{ status: WorkItemStatus }>([{
    type: 'list',
    name: 'status',
    message: 'New status:',
    choices: [
      { name: 'Backlog', value: 'backlog' },
      { name: 'Active', value: 'active' },
      { name: 'Paused', value: 'paused' },
      { name: 'Completed', value: 'completed' },
      { name: 'Archived', value: 'archived' },
    ],
    default: item.status,
  }]);

  store.workItems.update(id, { status });
  console.log(chalk.green(`\n✓ Status → ${status}.\n`));
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

async function addTask(workItemId: number): Promise<void> {
  const answers = await inquirer.prompt<{
    title: string; description: string; priority: TaskPriority; dueDate: string;
  }>([
    {
      type: 'input',
      name: 'title',
      message: 'Task title:',
      validate: (v: string) => v.trim().length > 0 || 'Title is required',
    },
    { type: 'input', name: 'description', message: 'Description (optional):' },
    {
      type: 'list',
      name: 'priority',
      message: 'Priority:',
      choices: [
        { name: 'Low', value: 'low' },
        { name: 'Medium', value: 'medium' },
        { name: 'High', value: 'high' },
        { name: 'Urgent', value: 'urgent' },
      ],
      default: 'medium',
    },
    { type: 'input', name: 'dueDate', message: 'Due date (YYYY-MM-DD, optional):' },
  ]);

  store.tasks.create({
    id: store.nextId(),
    workItemId,
    title: answers.title.trim(),
    description: answers.description.trim(),
    status: 'todo',
    priority: answers.priority,
    dueDate: answers.dueDate.trim() || undefined,
    createdAt: now(),
    updatedAt: now(),
  });

  console.log(chalk.green('\n✓ Task added!\n'));
}

async function editTask(workItemId: number): Promise<void> {
  const taskList = store.tasks.getByWorkItem(workItemId);

  const { taskId } = await inquirer.prompt<{ taskId: number }>([{
    type: 'list',
    name: 'taskId',
    message: 'Select task:',
    choices: taskList.map(t => ({
      name: `${display.taskStatusColor(t.status)}  ${t.title}  ${display.priorityColor(t.priority)}`,
      value: t.id,
    })),
  }]);

  const task = store.tasks.getById(taskId);
  if (!task) return;

  const { action } = await inquirer.prompt<{ action: string }>([{
    type: 'list',
    name: 'action',
    message: `"${task.title}"`,
    choices: [
      { name: '🔄 Change Status', value: 'status' },
      { name: '✏️  Edit Details', value: 'edit' },
      { name: '🗑️  Delete', value: 'delete' },
      { name: '← Cancel', value: 'cancel' },
    ],
  }]);

  if (action === 'status') {
    const { status } = await inquirer.prompt<{ status: TaskStatus }>([{
      type: 'list',
      name: 'status',
      message: 'New status:',
      choices: [
        { name: 'To Do', value: 'todo' },
        { name: 'In Progress', value: 'in_progress' },
        { name: 'Done', value: 'done' },
        { name: 'Blocked', value: 'blocked' },
      ],
      default: task.status,
    }]);
    store.tasks.update(taskId, { status });
    console.log(chalk.green(`\n✓ Status → ${status}.\n`));

  } else if (action === 'edit') {
    const answers = await inquirer.prompt<{
      title: string; description: string; priority: TaskPriority; dueDate: string;
    }>([
      { type: 'input', name: 'title', message: 'Title:', default: task.title },
      { type: 'input', name: 'description', message: 'Description:', default: task.description },
      {
        type: 'list', name: 'priority', message: 'Priority:',
        choices: ['low', 'medium', 'high', 'urgent'],
        default: task.priority,
      },
      { type: 'input', name: 'dueDate', message: 'Due date (YYYY-MM-DD):', default: task.dueDate || '' },
    ]);
    store.tasks.update(taskId, {
      title: answers.title.trim(),
      description: answers.description.trim(),
      priority: answers.priority,
      dueDate: answers.dueDate.trim() || undefined,
    });
    console.log(chalk.green('\n✓ Updated!\n'));

  } else if (action === 'delete') {
    if (await confirmDelete('task')) {
      store.tasks.delete(taskId);
      console.log(chalk.green('\n✓ Deleted.\n'));
    }
  }
}

// ─── Artifacts ────────────────────────────────────────────────────────────────

async function addArtifact(workItemId: number): Promise<void> {
  const answers = await inquirer.prompt<{
    type: ArtifactType; title: string; content: string; description: string;
  }>([
    {
      type: 'list',
      name: 'type',
      message: 'Artifact type:',
      choices: [
        { name: '📁  File    — path to a local file', value: 'file' },
        { name: '🔗  Link    — a URL', value: 'link' },
        { name: '📝  Note    — free-form text', value: 'note' },
      ],
    },
    {
      type: 'input',
      name: 'title',
      message: 'Label / Title:',
      validate: (v: string) => v.trim().length > 0 || 'Required',
    },
    {
      type: 'input',
      name: 'content',
      message: (ans: any) =>
        ans.type === 'file' ? 'File path:' : ans.type === 'link' ? 'URL:' : 'Note:',
      validate: (v: string) => v.trim().length > 0 || 'Required',
    },
    { type: 'input', name: 'description', message: 'Description (optional):' },
  ]);

  store.artifacts.create({
    id: store.nextId(),
    workItemId,
    type: answers.type,
    title: answers.title.trim(),
    content: answers.content.trim(),
    description: answers.description.trim() || undefined,
    createdAt: now(),
  });

  console.log(chalk.green('\n✓ Artifact added!\n'));
}

async function removeArtifact(workItemId: number): Promise<void> {
  const list = store.artifacts.getByWorkItem(workItemId);

  const { artifactId } = await inquirer.prompt<{ artifactId: number }>([{
    type: 'list',
    name: 'artifactId',
    message: 'Select artifact to remove:',
    choices: list.map(a => ({
      name: `[${a.type}] ${a.title}  ${chalk.dim(a.content.slice(0, 40))}`,
      value: a.id,
    })),
  }]);

  if (await confirmDelete('artifact')) {
    store.artifacts.delete(artifactId);
    console.log(chalk.green('\n✓ Removed.\n'));
  }
}

// ─── AI Features ──────────────────────────────────────────────────────────────

async function aiGenerateTasks(): Promise<void> {
  if (!hasApiKey()) {
    console.log(chalk.yellow('\nNo API key configured. Go to Settings first.\n'));
    await pressEnter();
    return;
  }

  const nonArchived = store.workItems.getAll().filter(w => w.status !== 'archived');
  if (nonArchived.length === 0) {
    console.log(chalk.yellow('\nNo active work items found.\n'));
    await pressEnter();
    return;
  }

  const { itemId } = await inquirer.prompt<{ itemId: number }>([{
    type: 'list',
    name: 'itemId',
    message: 'Select work item:',
    choices: nonArchived.map(wi => ({
      name: `${wi.title}  ${display.statusColor(wi.status)}`,
      value: wi.id,
    })),
  }]);

  await aiGenerateTasksForItem(store.workItems.getById(itemId)!);
}

async function aiGenerateTasksForItem(item: WorkItem): Promise<void> {
  const existing = store.tasks.getByWorkItem(item.id);
  const spinner = ora(chalk.cyan('Generating task suggestions...')).start();

  try {
    const suggestions = await llm.generateTasks(item, existing);
    spinner.succeed(chalk.green('Done!'));

    console.log(chalk.bold('\nSuggested Tasks:\n'));
    suggestions.forEach((s, i) => {
      console.log(`  ${chalk.bold(`${i + 1}.`)} ${s.title}  ${display.priorityColor(s.priority)}`);
      if (s.description) console.log(`     ${chalk.dim(s.description)}`);
    });
    console.log();

    const { selected } = await inquirer.prompt<{ selected: number[] }>([{
      type: 'checkbox',
      name: 'selected',
      message: 'Select tasks to add:',
      choices: suggestions.map((s, i) => ({
        name: `${s.title}  (${s.priority})`,
        value: i,
        checked: true,
      })),
    }]);

    for (const idx of selected) {
      const s = suggestions[idx];
      store.tasks.create({
        id: store.nextId(),
        workItemId: item.id,
        title: s.title,
        description: s.description,
        status: 'todo',
        priority: s.priority,
        createdAt: now(),
        updatedAt: now(),
      });
    }

    if (selected.length > 0) {
      console.log(chalk.green(`\n✓ Added ${selected.length} task(s)!\n`));
    } else {
      console.log(chalk.dim('\nNo tasks added.\n'));
    }
  } catch (err: any) {
    spinner.fail(chalk.red('Failed'));
    console.log(chalk.red(`\nError: ${err.message}\n`));
  }

  await pressEnter();
}

async function aiProgressRecommendation(item: WorkItem): Promise<void> {
  const itemTasks = store.tasks.getByWorkItem(item.id);
  const spinner = ora(chalk.cyan('Getting recommendation...')).start();

  try {
    const rec = await llm.getProgressRecommendation(item, itemTasks);
    spinner.succeed(chalk.green('Done!'));
    console.log(chalk.bold('\n🤖 Recommendation:\n'));
    console.log('  ' + rec.split('\n').join('\n  '));
    console.log();
  } catch (err: any) {
    spinner.fail(chalk.red('Failed'));
    console.log(chalk.red(`\nError: ${err.message}\n`));
  }

  await pressEnter();
}

async function aiOverallRecommendations(): Promise<void> {
  if (!hasApiKey()) {
    console.log(chalk.yellow('\nNo API key configured. Go to Settings first.\n'));
    await pressEnter();
    return;
  }

  const allItems = store.workItems.getAll().filter(w => w.status !== 'archived');
  const allTasks = store.tasks.getAll();
  const spinner = ora(chalk.cyan('Analysing your work items...')).start();

  try {
    const rec = await llm.getOverallRecommendations(allItems, allTasks);
    spinner.succeed(chalk.green('Done!'));
    console.log(chalk.bold('\n🤖 Recommendations:\n'));
    console.log('  ' + rec.split('\n').join('\n  '));
    console.log();
  } catch (err: any) {
    spinner.fail(chalk.red('Failed'));
    console.log(chalk.red(`\nError: ${err.message}\n`));
  }

  await pressEnter();
}

// ─── Settings ─────────────────────────────────────────────────────────────────

async function configureSettings(): Promise<void> {
  display.printHeader('Settings');

  const config = loadConfig();
  console.log(`  API key : ${config.apiKey ? chalk.green('✓ Configured') : chalk.red('Not set')}`);
  console.log(`  Model   : ${chalk.cyan(config.model)}\n`);

  const { action } = await inquirer.prompt<{ action: string }>([{
    type: 'list',
    name: 'action',
    message: 'Configure:',
    choices: [
      { name: '🔑  Set / Update API Key  (Anthropic / Claude)', value: 'api_key' },
      { name: '🧠  Change Model', value: 'model' },
      { name: '← Back', value: 'back' },
    ],
  }]);

  if (action === 'api_key') {
    const { apiKey } = await inquirer.prompt<{ apiKey: string }>([{
      type: 'password',
      name: 'apiKey',
      message: 'Anthropic API key (sk-ant-...):',
      mask: '*',
    }]);
    if (apiKey.trim()) {
      saveConfig({ apiKey: apiKey.trim() });
      console.log(chalk.green('\n✓ API key saved!\n'));
    }

  } else if (action === 'model') {
    const { model } = await inquirer.prompt<{ model: string }>([{
      type: 'list',
      name: 'model',
      message: 'Select model:',
      choices: [
        { name: 'Claude Sonnet 4.6  (recommended — balanced)', value: 'claude-sonnet-4-6' },
        { name: 'Claude Haiku 4.5   (fastest, cheapest)', value: 'claude-haiku-4-5-20251001' },
        { name: 'Claude Opus 4.8    (most capable)', value: 'claude-opus-4-8' },
      ],
      default: config.model,
    }]);
    saveConfig({ model });
    console.log(chalk.green(`\n✓ Model set to ${model}.\n`));
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function pressEnter(): Promise<void> {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.dim('Press Enter to continue...') }]);
}

async function confirmDelete(what: string): Promise<boolean> {
  const { ok } = await inquirer.prompt<{ ok: boolean }>([{
    type: 'confirm',
    name: 'ok',
    message: chalk.red(`Delete this ${what}?`),
    default: false,
  }]);
  return ok;
}
