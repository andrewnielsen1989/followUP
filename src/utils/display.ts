import chalk from 'chalk';
import Table from 'cli-table3';
import { WorkItem, Task, Artifact, WorkItemStatus, TaskStatus, TaskPriority } from '../models/types';

export function statusColor(status: WorkItemStatus): string {
  switch (status) {
    case 'backlog':   return chalk.gray(status);
    case 'active':    return chalk.green(status);
    case 'paused':    return chalk.yellow(status);
    case 'completed': return chalk.cyan(status);
    case 'archived':  return chalk.dim(status);
  }
}

export function taskStatusColor(status: TaskStatus): string {
  switch (status) {
    case 'todo':        return chalk.gray('todo');
    case 'in_progress': return chalk.yellow('in progress');
    case 'done':        return chalk.green('done');
    case 'blocked':     return chalk.red('blocked');
  }
}

export function priorityColor(priority: TaskPriority): string {
  switch (priority) {
    case 'low':    return chalk.dim('low');
    case 'medium': return chalk.blue('medium');
    case 'high':   return chalk.yellow('high');
    case 'urgent': return chalk.red.bold('urgent');
  }
}

export function printHeader(title: string): void {
  const line = '═'.repeat(52);
  console.log('\n' + chalk.bold.blue(line));
  console.log(chalk.bold.white(`  ${title}`));
  console.log(chalk.bold.blue(line) + '\n');
}

function progressBar(done: number, total: number): string {
  if (total === 0) return chalk.dim('[──────────] 0%');
  const pct = Math.round((done / total) * 100);
  const filled = Math.round((done / total) * 10);
  const bar = chalk.green('█'.repeat(filled)) + chalk.dim('─'.repeat(10 - filled));
  return `[${bar}] ${pct}%`;
}

export function printWorkItemsTable(items: WorkItem[], allTasks: Task[]): void {
  if (items.length === 0) {
    console.log(chalk.dim('  No work items yet. Add one to get started!\n'));
    return;
  }
  const table = new Table({
    head: ['ID', 'Title', 'Status', 'Progress', 'Updated'].map(h => chalk.bold(h)),
    style: { head: [], border: ['dim'] },
    colWidths: [6, 32, 12, 18, 14],
  });

  for (const item of items) {
    const itemTasks = allTasks.filter(t => t.workItemId === item.id);
    const done = itemTasks.filter(t => t.status === 'done').length;
    const progress = itemTasks.length > 0
      ? `${done}/${itemTasks.length} tasks`
      : chalk.dim('no tasks');
    table.push([
      chalk.dim(String(item.id)),
      item.title.length > 30 ? item.title.slice(0, 27) + '...' : item.title,
      statusColor(item.status),
      progress,
      new Date(item.updatedAt).toLocaleDateString(),
    ]);
  }
  console.log(table.toString());
}

export function printTasksTable(taskList: Task[]): void {
  if (taskList.length === 0) {
    console.log(chalk.dim('  No tasks yet.\n'));
    return;
  }
  const table = new Table({
    head: ['ID', 'Title', 'Status', 'Priority', 'Due'].map(h => chalk.bold(h)),
    style: { head: [], border: ['dim'] },
    colWidths: [6, 34, 14, 10, 13],
  });

  for (const task of taskList) {
    table.push([
      chalk.dim(String(task.id)),
      task.title.length > 32 ? task.title.slice(0, 29) + '...' : task.title,
      taskStatusColor(task.status),
      priorityColor(task.priority),
      task.dueDate ? new Date(task.dueDate).toLocaleDateString() : chalk.dim('—'),
    ]);
  }
  console.log(table.toString());
}

export function printArtifactsTable(artifactList: Artifact[]): void {
  if (artifactList.length === 0) {
    console.log(chalk.dim('  No artifacts yet.\n'));
    return;
  }
  const table = new Table({
    head: ['ID', 'Type', 'Title', 'Content'].map(h => chalk.bold(h)),
    style: { head: [], border: ['dim'] },
    colWidths: [6, 8, 22, 36],
  });

  for (const a of artifactList) {
    const content = a.content.length > 34 ? a.content.slice(0, 31) + '...' : a.content;
    table.push([
      chalk.dim(String(a.id)),
      chalk.cyan(a.type),
      a.title,
      content,
    ]);
  }
  console.log(table.toString());
}

export function printWorkItemDetail(item: WorkItem, itemTasks: Task[], itemArtifacts: Artifact[]): void {
  const done = itemTasks.filter(t => t.status === 'done').length;

  console.log(chalk.bold('  ' + item.title));
  console.log(chalk.dim('  ' + '─'.repeat(48)));

  if (item.description) {
    console.log('  ' + chalk.italic(item.description));
    console.log();
  }

  const meta: string[] = [
    `Status: ${statusColor(item.status)}`,
  ];
  if (item.tags.length > 0) meta.push(`Tags: ${item.tags.map(t => chalk.cyan('#' + t)).join(' ')}`);
  if (itemTasks.length > 0) meta.push(`Progress: ${progressBar(done, itemTasks.length)} (${done}/${itemTasks.length})`);
  meta.push(chalk.dim(`Created: ${new Date(item.createdAt).toLocaleString()}`));

  meta.forEach(m => console.log('  ' + m));
  console.log();

  if (itemTasks.length > 0) {
    console.log(chalk.bold('  Tasks:'));
    printTasksTable(itemTasks);
  }

  if (itemArtifacts.length > 0) {
    console.log(chalk.bold('  Artifacts:'));
    printArtifactsTable(itemArtifacts);
  }
}
