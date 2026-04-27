import * as fs from 'fs';
import * as path from 'path';

const STATE_DIR = path.join(__dirname, 'data');

function getStateFilePath(brandId: string): string {
  return path.join(STATE_DIR, `${brandId}.json`);
}

function ensureStateDir(): void {
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
}

export function loadSeenIds(brandId: string): Set<string> {
  ensureStateDir();
  const filePath = getStateFilePath(brandId);
  try {
    if (!fs.existsSync(filePath)) return new Set();
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return new Set(Array.isArray(data.processedIds) ? data.processedIds : []);
  } catch {
    console.warn(`[state] Corrupt state for ${brandId}, starting fresh`);
    return new Set();
  }
}

export function saveSeenIds(brandId: string, ids: Set<string>): void {
  ensureStateDir();
  const filePath = getStateFilePath(brandId);
  fs.writeFileSync(
    filePath,
    JSON.stringify({ processedIds: Array.from(ids) }, null, 2)
  );
}

export function filterNew<T extends { id: string }>(
  items: T[],
  seenIds: Set<string>
): T[] {
  return items.filter((item) => !seenIds.has(item.id));
}
