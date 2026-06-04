import fs from 'fs';
import path from 'path';
import { Config } from './types';

const CONFIG_DIR = path.join(process.env.HOME || process.env.USERPROFILE || '.', '.agentclinic');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const DEFAULTS: Config = { model: 'claude-sonnet-4-6' };

export function loadConfig(): Config {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) };
    }
  } catch { /* fall through */ }
  return { ...DEFAULTS };
}

export function saveConfig(updates: Partial<Config>): void {
  if (!fs.existsSync(CONFIG_DIR)) fs.mkdirSync(CONFIG_DIR, { recursive: true });
  const current = loadConfig();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...current, ...updates }, null, 2), 'utf8');
}

export function hasApiKey(): boolean {
  return !!loadConfig().apiKey;
}
