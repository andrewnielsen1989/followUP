import fs from 'fs';
import path from 'path';
import os from 'os';

// Must be required after mocking fs in each test via spyOn
describe('settings', () => {
  let loadConfig: () => import('../models/types').Config;
  let saveConfig: (updates: Partial<import('../models/types').Config>) => void;
  let hasApiKey: () => boolean;
  let DATA_DIR: string;

  let existsSyncSpy: jest.SpyInstance;
  let readFileSyncSpy: jest.SpyInstance;
  let writeFileSyncSpy: jest.SpyInstance;
  let mkdirSyncSpy: jest.SpyInstance;

  const HOME = os.homedir();
  const expectedDataDir = path.join(HOME, '.agentclinic');
  const expectedConfigFile = path.join(expectedDataDir, 'config.json');

  beforeEach(() => {
    // Reset module registry so DATA_DIR is freshly evaluated
    jest.resetModules();

    existsSyncSpy = jest.spyOn(fs, 'existsSync');
    readFileSyncSpy = jest.spyOn(fs, 'readFileSync');
    writeFileSyncSpy = jest.spyOn(fs, 'writeFileSync').mockImplementation(() => undefined);
    mkdirSyncSpy = jest.spyOn(fs, 'mkdirSync').mockImplementation(() => undefined as any);

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('./settings');
    loadConfig = mod.loadConfig;
    saveConfig = mod.saveConfig;
    hasApiKey = mod.hasApiKey;
    DATA_DIR = mod.DATA_DIR;
  });

  afterEach(() => jest.restoreAllMocks());

  describe('DATA_DIR', () => {
    it('is built from os.homedir()', () => {
      expect(DATA_DIR).toBe(expectedDataDir);
    });
  });

  describe('loadConfig', () => {
    it('returns defaults when config file does not exist', () => {
      existsSyncSpy.mockImplementation((p: fs.PathLike) => {
        // dir exists, config file does not
        return String(p) !== expectedConfigFile;
      });

      const config = loadConfig();
      expect(config).toEqual({ model: 'claude-sonnet-4-6' });
    });

    it('merges saved values with defaults', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(
        JSON.stringify({ apiKey: 'sk-test-123', model: 'claude-opus-4' })
      );

      const config = loadConfig();
      expect(config.apiKey).toBe('sk-test-123');
      expect(config.model).toBe('claude-opus-4');
    });

    it('falls back to default model when key is not in file', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ apiKey: 'sk-abc' }));

      const config = loadConfig();
      expect(config.model).toBe('claude-sonnet-4-6');
      expect(config.apiKey).toBe('sk-abc');
    });

    it('returns defaults when JSON is malformed', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue('not valid json {{');

      const config = loadConfig();
      expect(config).toEqual({ model: 'claude-sonnet-4-6' });
    });

    it('calls mkdirSync when DATA_DIR does not exist', () => {
      existsSyncSpy.mockReturnValue(false);

      loadConfig();
      expect(mkdirSyncSpy).toHaveBeenCalledWith(expectedDataDir, { recursive: true });
    });

    it('does not call mkdirSync when DATA_DIR already exists', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({}));

      loadConfig();
      expect(mkdirSyncSpy).not.toHaveBeenCalled();
    });
  });

  describe('saveConfig', () => {
    it('writes merged JSON to the config file', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'claude-sonnet-4-6' }));

      saveConfig({ apiKey: 'sk-new-key' });

      expect(writeFileSyncSpy).toHaveBeenCalledTimes(1);
      const [writtenPath, writtenContent] = writeFileSyncSpy.mock.calls[0];
      expect(writtenPath).toBe(expectedConfigFile);
      const parsed = JSON.parse(writtenContent as string);
      expect(parsed.apiKey).toBe('sk-new-key');
      expect(parsed.model).toBe('claude-sonnet-4-6');
    });

    it('overwrites an existing key', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'old-model', apiKey: 'sk-old' }));

      saveConfig({ model: 'claude-haiku-4' });

      const [, writtenContent] = writeFileSyncSpy.mock.calls[0];
      const parsed = JSON.parse(writtenContent as string);
      expect(parsed.model).toBe('claude-haiku-4');
      expect(parsed.apiKey).toBe('sk-old');
    });

    it('creates directory when saving if it does not exist', () => {
      // dir missing on first existsSync call (ensureDir in saveConfig),
      // then subsequent calls for loadConfig inside saveConfig
      let callCount = 0;
      existsSyncSpy.mockImplementation(() => {
        callCount++;
        // first call is ensureDir check for DATA_DIR — return false to trigger mkdir
        if (callCount === 1) return false;
        // subsequent calls (loadConfig config file check) — return false (no file)
        return false;
      });

      saveConfig({ apiKey: 'sk-test' });
      expect(mkdirSyncSpy).toHaveBeenCalled();
    });
  });

  describe('hasApiKey', () => {
    it('returns false when no apiKey in config', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'claude-sonnet-4-6' }));

      expect(hasApiKey()).toBe(false);
    });

    it('returns false when apiKey is empty whitespace', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'claude-sonnet-4-6', apiKey: '   ' }));

      expect(hasApiKey()).toBe(false);
    });

    it('returns true when apiKey is present', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ apiKey: 'sk-real-key', model: 'claude-sonnet-4-6' }));

      expect(hasApiKey()).toBe(true);
    });
  });
});
