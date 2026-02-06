import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { FlowScript } from '../renderer/types';

const SCRIPTS_DIR = path.join(app.getPath('userData'), 'scripts');

function ensureDir() {
  if (!fs.existsSync(SCRIPTS_DIR)) {
    fs.mkdirSync(SCRIPTS_DIR, { recursive: true });
  }
}

export function saveScript(script: FlowScript): void {
  ensureDir();
  const filePath = path.join(SCRIPTS_DIR, `${script.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(script, null, 2), 'utf-8');
}

export function loadAllScripts(): FlowScript[] {
  ensureDir();
  const files = fs.readdirSync(SCRIPTS_DIR).filter((f) => f.endsWith('.json'));
  return files
    .map((f) => {
      try {
        const raw = fs.readFileSync(path.join(SCRIPTS_DIR, f), 'utf-8');
        return JSON.parse(raw) as FlowScript;
      } catch {
        return null;
      }
    })
    .filter(Boolean) as FlowScript[];
}

export function deleteScript(id: string): void {
  const filePath = path.join(SCRIPTS_DIR, `${id}.json`);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}
