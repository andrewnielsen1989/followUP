export type WorkItemStatus = 'backlog' | 'active' | 'paused' | 'completed' | 'archived';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ArtifactType = 'file' | 'link' | 'note';

export interface WorkItem {
  id: number;
  title: string;
  description: string;
  status: WorkItemStatus;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: number;
  workItemId: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Artifact {
  id: number;
  workItemId: number;
  type: ArtifactType;
  title: string;
  content: string;
  description?: string;
  createdAt: string;
}

export interface Config {
  apiKey?: string;
  model: string;
}
