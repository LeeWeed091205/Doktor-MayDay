// Prints one endpoint or one DTO of the generated API layer, so nobody has to read the whole of schema.ts
// (~2800 lines) or openapi.json to learn what an endpoint takes and returns.
//
// Usage:
//   npm run api:show -- PROFILE_PERSON_GET      API ID from the spec sheet
//   npm run api:show -- getPersonProfile        service function
//   npm run api:show -- /profile/person         path (without /api/v1)
//   npm run api:show -- PersonProfileResponse   DTO type
//   npm run api:show -- uas7                    anything else: lists the endpoints and DTOs whose name contains it
//
// For an endpoint it prints the import line, the params/query/body/data and every DTO they use, nested ones included.

import { readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
// Windows checkouts may have CRLF line ends.
const read = async (file) => (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');
const schema = await read(resolve(root, 'src/shared/api/generated/schema.ts'));
const servicesDir = resolve(root, 'src/shared/api/services');

const query = process.argv.slice(2).join(' ').trim();
if (!query) {
  console.log('Usage: npm run api:show -- <API_ID | serviceFunction | /path | DtoType | keyword>');
  process.exit(1);
}

// DTO types: name -> source text. ApiPaths is handled separately.
const types = new Map();
for (const match of schema.matchAll(/^export type (\w+) =[\s\S]*?^};?$|^export type (\w+) = [^\n]*;$/gm)) {
  const name = match[1] ?? match[2];
  if (name !== 'ApiPaths') types.set(name, match[0]);
}

// Endpoints from the generated services: the doc comment holds "API_ID · METHOD /path".
const operations = [];
for (const file of (await readdir(servicesDir)).filter((f) => f.endsWith('.ts')).sort()) {
  const text = await read(resolve(servicesDir, file));
  for (const m of text.matchAll(/\/\*\*\n \* (.+?) · (\w+) (\S+)\n \*\/\nexport function (\w+)/g)) {
    operations.push({ id: m[1], method: m[2], path: m[3], fn: m[4], module: file.replace(/\.ts$/, '') });
  }
}

// The ApiPaths entry of one endpoint: the lines between `<method>: {` and its closing brace, under the path's key.
function pathEntry(path, method) {
  const start = schema.indexOf(`  ${JSON.stringify(path)}: {\n`);
  if (start < 0) return null;
  const end = schema.indexOf('\n  };\n', start);
  const block = schema.slice(start, end);
  const at = block.indexOf(`    ${method.toLowerCase()}: {\n`);
  if (at < 0) return null;
  return block.slice(at, block.indexOf('\n    };', at) + 7);
}

// Every DTO the text uses, and every DTO those use, in the order first met.
function referencedTypes(text) {
  const seen = [];
  const queue = [text];
  while (queue.length) {
    for (const [word] of queue.shift().matchAll(/\b[A-Z]\w+\b/g)) {
      if (types.has(word) && !seen.includes(word)) {
        seen.push(word);
        queue.push(types.get(word));
      }
    }
  }
  return seen;
}

function printOperation(op) {
  const entry = pathEntry(op.path, op.method) ?? '(not found in ApiPaths: run npm run api:types)';
  console.log(`${op.id} · ${op.method} ${op.path}`);
  console.log(`import * as ${camel(op.module)}Service from '@/shared/api/services/${op.module}';  // ${camel(op.module)}Service.${op.fn}(...)`);
  console.log(entry.replace(/^ {4}/gm, ''));
  for (const name of referencedTypes(entry)) console.log(`\n${types.get(name)}`);
  console.log('');
}

function camel(module) {
  return module.replace(/-(\w)/g, (_, c) => c.toUpperCase());
}

const lower = query.toLowerCase();
const exactOps = operations.filter(
  (op) =>
    op.fn === query ||
    op.path === query ||
    op.id.replace(' (alias)', '').toLowerCase() === lower,
);

if (exactOps.length) {
  exactOps.forEach(printOperation);
} else if (types.has(query)) {
  const own = types.get(query);
  console.log(own);
  for (const name of referencedTypes(own).filter((n) => n !== query)) console.log(`\n${types.get(name)}`);
} else {
  const ops = operations.filter((op) => `${op.id} ${op.path} ${op.fn}`.toLowerCase().includes(lower));
  const dtos = [...types.keys()].filter((name) => name.toLowerCase().includes(lower));
  if (!ops.length && !dtos.length) {
    console.log(`Nothing matches "${query}".`);
    process.exit(1);
  }
  for (const op of ops) console.log(`${op.id.padEnd(48)} ${op.method.padEnd(6)} ${op.path.padEnd(60)} ${op.module}.${op.fn}`);
  if (dtos.length) console.log(`\nDTO: ${dtos.join(', ')}`);
  console.log('\nRun again with one API ID, function, path or DTO name for the details.');
}
