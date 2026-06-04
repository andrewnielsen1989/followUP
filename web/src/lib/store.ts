import fs from 'fs';
import path from 'path';
import { WorkItem, Task, Artifact } from './types';

const DATA_DIR = path.join(process.env.HOME || process.env.USERPROFILE || '.', '.agentclinic');
const DATA_FILE = path.join(DATA_DIR, 'data.json');

interface StoreData {
  workItems: WorkItem[];
  tasks: Task[];
  artifacts: Artifact[];
  _nextId: number;
}

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load(): StoreData {
  ensureDir();
  if (!fs.existsSync(DATA_FILE)) return { workItems: [], tasks: [], artifacts: [], _nextId: 1 };
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { workItems: [], tasks: [], artifacts: [], _nextId: 1 };
  }
}

function save(data: StoreData): void {
  ensureDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function nextId(): number {
  const data = load();
  const id = data._nextId;
  data._nextId = id + 1;
  save(data);
  return id;
}

export const workItems = {
  getAll: (): WorkItem[] => load().workItems,

  getById: (id: number): WorkItem | undefined =>
    load().workItems.find(w => w.id === id),

  create: (item: WorkItem): WorkItem => {
    const data = load();
    data.workItems.push(item);
    save(data);
    return item;
  },

  update: (id: number, updates: Partial<WorkItem>): WorkItem | null => {
    const data = load();
    const idx = data.workItems.findIndex(w => w.id === id);
    if (idx === -1) return null;
    data.workItems[idx] = { ...data.workItems[idx], ...updates, updatedAt: new Date().toISOString() };
    save(data);
    return data.workItems[idx];
  },

  delete: (id: number): boolean => {
    const data = load();
    const idx = data.workItems.findIndex(w => w.id === id);
    if (idx === -1) return false;
    data.workItems.splice(idx, 1);
    data.tasks = data.tasks.filter(t => t.workItemId !== id);
    data.artifacts = data.artifacts.filter(a => a.workItemId !== id);
    save(data);
    return true;
  },
};

export const tasks = {
  getAll: (): Task[] => load().tasks,

  getByWorkItem: (workItemId: number): Task[] =>
    load().tasks.filter(t => t.workItemId === workItemId),

  getById: (id: number): Task | undefined =>
    load().tasks.find(t => t.id === id),

  create: (task: Task): Task => {
    const data = load();
    data.tasks.push(task);
    save(data);
    return task;
  },

  update: (id: number, updates: Partial<Task>): Task | null => {
    const data = load();
    const idx = data.tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;
    data.tasks[idx] = { ...data.tasks[idx], ...updates, updatedAt: new Date().toISOString() };
    save(data);
    return data.tasks[idx];
  },

  delete: (id: number): boolean => {
    const data = load();
    const idx = data.tasks.findIndex(t => t.id === id);
    if (idx === -1) return false;
    data.tasks.splice(idx, 1);
    save(data);
    return true;
  },
};

export const artifacts = {
  getByWorkItem: (workItemId: number): Artifact[] =>
    load().artifacts.filter(a => a.workItemId === workItemId),

  getById: (id: number): Artifact | undefined =>
    load().artifacts.find(a => a.id === id),

  create: (artifact: Artifact): Artifact => {
    const data = load();
    data.artifacts.push(artifact);
    save(data);
    return artifact;
  },

  delete: (id: number): boolean => {
    const data = load();
    const idx = data.artifacts.findIndex(a => a.id === id);
    if (idx === -1) return false;
    data.artifacts.splice(idx, 1);
    save(data);
    return true;
  },
};
