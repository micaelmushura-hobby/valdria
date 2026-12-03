/**
 * npm run validate — confere todos os JSON de src/data contra os schemas Zod
 * e as regras cruzadas (src/schemas/index.ts). Sai com código 1 se houver erro.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatIssues, validateGameData, type DataIssue } from '../src/schemas';

const DATA_DIR = fileURLToPath(new URL('../src/data', import.meta.url));

function listJsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return listJsonFiles(full);
    return entry.name.endsWith('.json') ? [full] : [];
  });
}

const files: Record<string, unknown> = {};
const syntaxIssues: DataIssue[] = [];

for (const full of listJsonFiles(DATA_DIR)) {
  const rel = relative(DATA_DIR, full).split(sep).join('/');
  try {
    files[rel] = JSON.parse(readFileSync(full, 'utf-8')) as unknown;
  } catch (err) {
    syntaxIssues.push({ file: rel, path: '', message: `JSON inválido: ${(err as Error).message}` });
  }
}

const issues = [...syntaxIssues, ...validateGameData(files)];

if (issues.length > 0) {
  console.error(`✗ ${issues.length} problema(s) nos dados:\n${formatIssues(issues)}`);
  process.exit(1);
}

console.log(`✓ ${Object.keys(files).length} arquivo(s) de dados válidos:`);
for (const name of Object.keys(files).sort()) console.log(`  · src/data/${name}`);
