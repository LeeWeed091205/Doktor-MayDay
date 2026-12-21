// Writes src/shared/api/services/*.ts from the contract (load-spec.mjs: the backend's openapi.json plus design-overlay.json): one function per endpoint of the
// backend, named after its operationId (the Java method), grouped by domain. Each function is a typed `call()`, so its
// path, method, parameters, body and result come from the contract and `tsc` checks them.
// The doc comment names the API ID of the spec sheet, read from scripts/api/api-ids.json ("METHOD /path" -> ID); add
// a line there when the backend gets a new endpoint.
//
// Usage: npm run api:types (runs generate-types.mjs, then this)

import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadSpec } from './load-spec.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = resolve(root, 'src/shared/api/services');
const apiIds = JSON.parse(await readFile(resolve(root, 'scripts/api/api-ids.json'), 'utf8'));

const PATH_PREFIX = '/api/v1';
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

// Endpoints called before there is a session: no bearer token, so a stale one cannot make them fail.
// The red-alert screening is public too, but it sends the token when there is one, so it is not listed.
const ANONYMOUS = new Set(['login', 'registerPatient', 'refreshToken', 'forgotPassword', 'resetPassword']);

// Controller (OpenAPI tag) -> services file. A controller not listed gets a file named after it.
const FILES = {
  'auth-controller': 'auth',
  'profile-controller': 'profile',
  'admin-controller': 'admin',
  'role-controller': 'rbac',
  'permission-controller': 'rbac',
  'role-permission-controller': 'rbac',
  'branch-controller': 'topology',
  'clinic-controller': 'topology',
  'medical-record-controller': 'medical-records',
  'patient-medical-record-controller': 'medical-records',
  'acute-diagnosis-controller': 'medical-records',
  'chronic-diagnosis-controller': 'medical-records',
  'medical-record-context-controller': 'medical-records',
  'exam-controller': 'exams',
  'exam-findings-controller': 'exams',
  'vital-signs-controller': 'exams',
  'lesion-details-controller': 'exams',
  'lab-result-controller': 'exams',
  'stimulation-test-controller': 'exams',
  'prescription-controller': 'prescriptions',
  'uas-7-controller': 'uas7',
  'aas-7-controller': 'aas7',
  'lesion-episode-controller': 'lesions',
  'lesion-location-controller': 'lesions',
  'lesion-photo-controller': 'lesions',
  'attachment-controller': 'media',
  'medicine-controller': 'catalogs',
  'test-type-controller': 'catalogs',
  'wheal-characteristic-controller': 'catalogs',
  'red-flag-screening-controller': 'triage',
};

// Java method names that cannot name a TypeScript function -> the name used here.
const RENAMED = { 'delete /notifications/{id}': 'deleteNotification' };

const doc = await loadSpec();
const files = new Map();
const seenIds = new Set();

for (const fullPath of Object.keys(doc.paths ?? {}).sort()) {
  const path = fullPath.startsWith(PATH_PREFIX) ? fullPath.slice(PATH_PREFIX.length) || '/' : fullPath;
  const item = doc.paths[fullPath];
  for (const method of METHODS) {
    const operation = item[method];
    if (!operation) {
      continue;
    }
    const name = RENAMED[`${method} ${path}`] ?? operation.operationId;
    if (!name || seenIds.has(name)) {
      throw new Error(`Missing or repeated operationId at ${method.toUpperCase()} ${fullPath}`);
    }
    seenIds.add(name);

    const parameters = [...(item.parameters ?? []), ...(operation.parameters ?? [])];
    const required =
      parameters.some((parameter) => parameter.in === 'path' || (parameter.in === 'query' && parameter.required)) ||
      (operation.requestBody && operation.requestBody.required !== false);

    const tag = operation.tags?.[0] ?? 'misc';
    const file = FILES[tag] ?? tag.replace(/-controller$/, '');
    const apiId = apiIds[`${method.toUpperCase()} ${path}`];
    const pathType = `'${path.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

    let fn = `/**\n * ${apiId ?? '(no API ID: add it to scripts/api/api-ids.json)'} · ${method.toUpperCase()} ${path}\n`;
    if (operation.summary && operation.summary !== name) {
      fn += ` * ${operation.summary.replace(/\*\//g, '*\\/')}\n`;
    }
    fn += ` */\n`;
    const args = `args${required ? '' : '?'}: ApiArgs<${pathType}, '${method}'>`;
    const options = ANONYMOUS.has(name) ? '{ anonymous: true, ...options }' : 'options';
    fn += `export function ${name}(\n  ${args},\n  options?: CallOptions,\n): Promise<ApiData<${pathType}, '${method}'>> {\n`;
    fn += `  return call('${method}', ${pathType}, ${required ? 'args' : 'args ?? {}'}, ${options});\n`;
    fn += `}\n`;

    if (!files.has(file)) {
      files.set(file, []);
    }
    files.get(file).push({ name, text: fn });
  }
}

await mkdir(outDir, { recursive: true });
// Drop files of a domain that no longer has endpoints.
for (const existing of await readdir(outDir)) {
  if (existing.endsWith('.ts') && !files.has(existing.replace(/\.ts$/, ''))) {
    await rm(resolve(outDir, existing));
  }
}

for (const [file, functions] of files) {
  functions.sort((a, b) => a.name.localeCompare(b.name));
  const header =
    `// Generated by scripts/api/generate-services.mjs from the backend's OpenAPI document. Do not edit by hand:\n` +
    `// run \`npm run api:types\`. Types of bodies and results: '@/shared/api/generated/schema'.\n\n` +
    `import { call, type ApiArgs, type ApiData, type CallOptions } from '@/shared/api/typed';\n\n`;
  await writeFile(resolve(outDir, `${file}.ts`), header + functions.map((fn) => fn.text).join('\n'));
}

console.log(`Wrote ${seenIds.size} functions in ${files.size} files to ${outDir}`);
