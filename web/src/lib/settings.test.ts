import fs from 'fs';
import path from 'path';

describe('web/lib/settings', () => {
  let loadConfig: () => import('./settings').Config;
  let saveConfig: (updates: Partial<import('./settings').Config>) => void;
  let hasApiKey: () => boolean;

  let existsSyncSpy: jest.SpyInstance;
  let readFileSyncSpy: jest.SpyInstance;
  let writeFileSyncSpy: jest.SpyInstance;
  let mkdirSyncSpy: jest.SpyInstance;

  const FAKE_HOME = '/fake/web-home';
  const expectedConfigDir = path.join(FAKE_HOME, '.agentclinic');
  const expectedConfigFile = path.join(expectedConfigDir, 'config.json');

  beforeEach(() => {
    jest.resetModules();

    process.env.HOME = FAKE_HOME;

    existsSyncSpy = jest.spyOn(fs, 'existsSync');
    readFileSyncSpy = jest.spyOn(fs, 'readFileSync');
    writeFileSyncSpy = jest.spyOn(fs, 'writeFileSync').mockImplementation(() => undefined);
    mkdirSyncSpy = jest.spyOn(fs, 'mkdirSync').mockImplementation(() => undefined as any);

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('./settings');
    loadConfig = mod.loadConfig;
    saveConfig = mod.saveConfig;
    hasApiKey = mod.hasApiKey;
  });

  afterEach(() => jest.restoreAllMocks());

  describe('loadConfig', () => {
    it('returns defaults when config file does not exist', () => {
      existsSyncSpy.mockImplementation((p: fs.PathLike) => {
        return String(p) !== expectedConfigFile;
      });

      const config = loadConfig();
      expect(config).toEqual({ model: 'claude-sonnet-4-6' });
    });

    it('merges saved values with defaults', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ apiKey: 'sk-web-test', model: 'claude-opus-4' }));

      const config = loadConfig();
      expect(config.apiKey).toBe('sk-web-test');
      expect(config.model).toBe('claude-opus-4');
    });

    it('preserves default model when not in file', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ apiKey: 'sk-only' }));

      const config = loadConfig();
      expect(config.model).toBe('claude-sonnet-4-6');
    });

    it('returns defaults when JSON is malformed', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue('{ bad json ');

      const config = loadConfig();
      expect(config).toEqual({ model: 'claude-sonnet-4-6' });
    });

    it('returns defaults when an error is thrown during read', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockImplementation(() => { throw new Error('permission denied'); });

      const config = loadConfig();
      expect(config).toEqual({ model: 'claude-sonnet-4-6' });
    });
  });

  describe('saveConfig', () => {
    it('writes merged JSON to the config file', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'claude-sonnet-4-6' }));

      saveConfig({ apiKey: 'sk-save-test' });

      expect(writeFileSyncSpy).toHaveBeenCalledTimes(1);
      const [writtenPath, writtenContent] = writeFileSyncSpy.mock.calls[0];
      expect(writtenPath).toBe(expectedConfigFile);
      const parsed = JSON.parse(writtenContent as string);
      expect(parsed.apiKey).toBe('sk-save-test');
      expect(parsed.model).toBe('claude-sonnet-4-6');
    });

    it('creates config directory when it does not exist', () => {
      existsSyncSpy.mockReturnValue(false);

      saveConfig({ apiKey: 'sk-new' });

      expect(mkdirSyncSpy).toHaveBeenCalledWith(
        expect.stringContaining('.agentclinic'),
        { recursive: true }
      );
    });

    it('does not call mkdirSync when directory exists', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'claude-sonnet-4-6' }));

      saveConfig({ apiKey: 'sk-exists' });

      expect(mkdirSyncSpy).not.toHaveBeenCalled();
    });

    it('overwrites existing key with new value', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'old-model', apiKey: 'sk-old' }));

      saveConfig({ model: 'claude-haiku-4' });

      const [, writtenContent] = writeFileSyncSpy.mock.calls[0];
      const parsed = JSON.parse(writtenContent as string);
      expect(parsed.model).toBe('claude-haiku-4');
      expect(parsed.apiKey).toBe('sk-old');
    });
  });

  describe('hasApiKey', () => {
    it('returns false when apiKey is absent', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ model: 'claude-sonnet-4-6' }));

      expect(hasApiKey()).toBe(false);
    });

    it('returns false when config file is missing', () => {
      existsSyncSpy.mockReturnValue(false);

      expect(hasApiKey()).toBe(false);
    });

    it('returns true when apiKey is present', () => {
      existsSyncSpy.mockReturnValue(true);
      readFileSyncSpy.mockReturnValue(JSON.stringify({ apiKey: 'sk-valid', model: 'claude-sonnet-4-6' }));

      expect(hasApiKey()).toBe(true);
    });
  });
});
