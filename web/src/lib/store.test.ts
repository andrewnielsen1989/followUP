import fs from 'fs';
import path from 'path';

const MOCK_HOME = '/fake/web-store-home';
const MOCK_DATA_DIR = path.join(MOCK_HOME, '.agentclinic');
const MOCK_DATA_FILE = path.join(MOCK_DATA_DIR, 'data.json');

// Set HOME before any module is loaded
process.env.HOME = MOCK_HOME;

type InMemoryStore = {
  workItems: unknown[];
  tasks: unknown[];
  artifacts: unknown[];
  _nextId: number;
};

let memStore: InMemoryStore = { workItems: [], tasks: [], artifacts: [], _nextId: 1 };

describe('web/lib/store', () => {
  let existsSyncSpy: jest.SpyInstance;
  let readFileSyncSpy: jest.SpyInstance;
  let writeFileSyncSpy: jest.SpyInstance;
  let mkdirSyncSpy: jest.SpyInstance;

  let nextId: () => number;
  let workItems: typeof import('./store').workItems;
  let tasks: typeof import('./store').tasks;
  let artifacts: typeof import('./store').artifacts;

  beforeEach(() => {
    jest.resetModules();
    process.env.HOME = MOCK_HOME;

    memStore = { workItems: [], tasks: [], artifacts: [], _nextId: 1 };

    existsSyncSpy = jest.spyOn(fs, 'existsSync').mockImplementation((p: fs.PathLike) => {
      const ps = String(p);
      if (ps === MOCK_DATA_DIR) return true;
      if (ps === MOCK_DATA_FILE) return true;
      return false;
    });

    readFileSyncSpy = jest.spyOn(fs, 'readFileSync').mockImplementation(() => {
      return JSON.stringify(memStore);
    });

    writeFileSyncSpy = jest.spyOn(fs, 'writeFileSync').mockImplementation((_p, data) => {
      memStore = JSON.parse(data as string);
    });

    mkdirSyncSpy = jest.spyOn(fs, 'mkdirSync').mockImplementation(() => undefined as any);

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('./store');
    nextId = mod.nextId;
    workItems = mod.workItems;
    tasks = mod.tasks;
    artifacts = mod.artifacts;
  });

  afterEach(() => jest.restoreAllMocks());

  function makeWorkItem(id: number) {
    return {
      id,
      title: `Work Item ${id}`,
      description: 'desc',
      status: 'active' as const,
      tags: [] as string[],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    };
  }

  function makeTask(id: number, workItemId: number) {
    return {
      id,
      workItemId,
      title: `Task ${id}`,
      description: '',
      status: 'todo' as const,
      priority: 'medium' as const,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    };
  }

  function makeArtifact(id: number, workItemId: number) {
    return {
      id,
      workItemId,
      type: 'note' as const,
      title: `Artifact ${id}`,
      content: 'content',
      createdAt: '2024-01-01T00:00:00.000Z',
    };
  }

  describe('nextId', () => {
    it('returns 1 on first call', () => {
      expect(nextId()).toBe(1);
    });

    it('increments on each call', () => {
      expect(nextId()).toBe(1);
      expect(nextId()).toBe(2);
      expect(nextId()).toBe(3);
    });

    it('persists the incremented value in store', () => {
      nextId();
      expect(memStore._nextId).toBe(2);
    });
  });

  describe('workItems', () => {
    it('getAll returns empty array initially', () => {
      expect(workItems.getAll()).toEqual([]);
    });

    it('create adds item and getAll returns it', () => {
      workItems.create(makeWorkItem(1));
      const all = workItems.getAll();
      expect(all).toHaveLength(1);
      expect(all[0].id).toBe(1);
    });

    it('getById returns the correct item', () => {
      workItems.create(makeWorkItem(42));
      const found = workItems.getById(42);
      expect(found).toBeDefined();
      expect(found!.id).toBe(42);
    });

    it('getById returns undefined for unknown id', () => {
      expect(workItems.getById(999)).toBeUndefined();
    });

    it('update modifies fields and sets updatedAt', () => {
      workItems.create(makeWorkItem(1));
      const updated = workItems.update(1, { title: 'New Title', status: 'completed' });
      expect(updated).not.toBeNull();
      expect(updated!.title).toBe('New Title');
      expect(updated!.status).toBe('completed');
      expect(updated!.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
    });

    it('update returns null for unknown id', () => {
      expect(workItems.update(999, { title: 'x' })).toBeNull();
    });

    it('delete removes the item and returns true', () => {
      workItems.create(makeWorkItem(1));
      expect(workItems.delete(1)).toBe(true);
      expect(workItems.getAll()).toHaveLength(0);
    });

    it('delete returns false for unknown id', () => {
      expect(workItems.delete(999)).toBe(false);
    });

    it('delete cascades to tasks with same workItemId', () => {
      workItems.create(makeWorkItem(1));
      workItems.create(makeWorkItem(2));
      tasks.create(makeTask(10, 1));
      tasks.create(makeTask(11, 1));
      tasks.create(makeTask(12, 2));

      workItems.delete(1);

      const remaining = tasks.getAll();
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toBe(12);
    });

    it('delete cascades to artifacts with same workItemId', () => {
      workItems.create(makeWorkItem(1));
      workItems.create(makeWorkItem(2));
      artifacts.create(makeArtifact(20, 1));
      artifacts.create(makeArtifact(21, 2));

      workItems.delete(1);

      expect(artifacts.getByWorkItem(1)).toHaveLength(0);
      expect(artifacts.getByWorkItem(2)).toHaveLength(1);
    });
  });

  describe('tasks', () => {
    it('create adds task and getByWorkItem returns it', () => {
      tasks.create(makeTask(1, 10));
      expect(tasks.getByWorkItem(10)).toHaveLength(1);
    });

    it('getByWorkItem filters by workItemId', () => {
      tasks.create(makeTask(1, 10));
      tasks.create(makeTask(2, 20));
      tasks.create(makeTask(3, 10));

      expect(tasks.getByWorkItem(10)).toHaveLength(2);
      expect(tasks.getByWorkItem(20)).toHaveLength(1);
    });

    it('getById returns the correct task', () => {
      tasks.create(makeTask(5, 10));
      expect(tasks.getById(5)!.id).toBe(5);
    });

    it('getById returns undefined for unknown id', () => {
      expect(tasks.getById(999)).toBeUndefined();
    });

    it('update modifies fields and sets updatedAt', () => {
      tasks.create(makeTask(1, 10));
      const updated = tasks.update(1, { status: 'done' });
      expect(updated!.status).toBe('done');
      expect(updated!.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
    });

    it('update returns null for unknown id', () => {
      expect(tasks.update(999, { status: 'done' })).toBeNull();
    });

    it('delete removes the task', () => {
      tasks.create(makeTask(1, 10));
      expect(tasks.delete(1)).toBe(true);
      expect(tasks.getAll()).toHaveLength(0);
    });

    it('delete returns false for unknown id', () => {
      expect(tasks.delete(999)).toBe(false);
    });
  });

  describe('artifacts', () => {
    it('create adds artifact and getByWorkItem returns it', () => {
      artifacts.create(makeArtifact(1, 5));
      expect(artifacts.getByWorkItem(5)).toHaveLength(1);
    });

    it('getByWorkItem filters by workItemId', () => {
      artifacts.create(makeArtifact(1, 5));
      artifacts.create(makeArtifact(2, 6));
      expect(artifacts.getByWorkItem(5)).toHaveLength(1);
      expect(artifacts.getByWorkItem(6)).toHaveLength(1);
    });

    it('getById returns the correct artifact', () => {
      artifacts.create(makeArtifact(7, 5));
      expect(artifacts.getById(7)!.id).toBe(7);
    });

    it('getById returns undefined for unknown id', () => {
      expect(artifacts.getById(999)).toBeUndefined();
    });

    it('delete removes the artifact', () => {
      artifacts.create(makeArtifact(1, 5));
      expect(artifacts.delete(1)).toBe(true);
      expect(artifacts.getByWorkItem(5)).toHaveLength(0);
    });

    it('delete returns false for unknown id', () => {
      expect(artifacts.delete(999)).toBe(false);
    });
  });
});
