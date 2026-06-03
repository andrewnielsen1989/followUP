import fs from 'fs';
import path from 'path';
import os from 'os';
import { Config } from '../models/types';

export const DATA_DIR = path.join(os.homedir(), '.agentclinic');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

const DEFAULTS: Config = {
  model: 'claude-sonnet-4-6',
};

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadConfig(): Config {
  ensureDir();
  if (!fs.existsSync(CONFIG_FILE)) {
    return { ...DEFAULTS };
  }
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveConfig(updates: Partial<Config>): void {
  ensureDir();
  const current = loadConfig();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...current, ...updates }, null, 2), 'utf8');
}

export function hasApiKey(): boolean {
  const config = loadConfig();
  return !!(config.apiKey && config.apiKey.trim().length > 0);
}
