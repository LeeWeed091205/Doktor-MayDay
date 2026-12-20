// Reads the contract the API layer is generated from: the backend's own OpenAPI document (openapi.json, saved by
// fetch-openapi.mjs) with the API design laid over it (design-overlay.json).
//
// The team builds against the sheet "API Design - IT4788"; the backend may be behind it. What the design has and the backend
// does not yet is written by hand in design-overlay.json, as a fragment of an OpenAPI document:
//   - a path + method the backend lacks is added;
//   - on one it has, only the listed query parameters are added, unless the backend has them by now;
//   - a schema the backend lacks is added; on one it has, only the missing properties are.
// So the backend's version wins as soon as it exists, and the overlay entry can then be deleted: the generators print which.

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const samePath = (path) => path.replace(/\{[^}]+\}/g, '{}');

export async function loadSpec() {
  const doc = JSON.parse(await readFile(resolve(here, '../../src/shared/api/generated/openapi.json'), 'utf8'));
  const overlay = JSON.parse(await readFile(resolve(here, 'design-overlay.json'), 'utf8'));
  const done = [];

  for (const [path, item] of Object.entries(overlay.paths)) {
    // The backend may name a path parameter differently ({id}, {exam_id}): it is the same endpoint.
    const known = Object.keys(doc.paths).find((candidate) => samePath(candidate) === samePath(path)) ?? path;
    doc.paths[known] ??= {};
    for (const [method, operation] of Object.entries(item)) {
      const own = doc.paths[known][method];
      if (!own) {
        if (!operation.operationId) throw new Error(`design-overlay.json: ${method.toUpperCase()} ${path} is not in openapi.json`);
        doc.paths[known][method] = operation;
        continue;
      }
      const names = new Set((own.parameters ?? []).map((parameter) => parameter.name));
      const missing = (operation.parameters ?? []).filter((parameter) => parameter.in === 'query' && !names.has(parameter.name));
      if (operation.operationId || missing.length === 0) done.push(`${method.toUpperCase()} ${path}`);
      else own.parameters = [...(own.parameters ?? []), ...missing];
    }
  }

  for (const [name, schema] of Object.entries(overlay.components.schemas)) {
    const own = doc.components.schemas[name];
    if (!own) {
      doc.components.schemas[name] = schema;
      continue;
    }
    const missing = Object.entries(schema.properties).filter(([property]) => !(property in (own.properties ?? {})));
    if (missing.length === 0) done.push(name);
    own.properties = { ...own.properties, ...Object.fromEntries(missing) };
  }

  if (done.length > 0) {
    console.log(`The backend now has these, delete them from scripts/api/design-overlay.json: ${done.join(', ')}`);
  }
  return doc;
}
