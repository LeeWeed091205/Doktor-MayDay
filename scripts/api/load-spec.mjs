// Reads the contract the API layer is generated from: the backend's own OpenAPI document (openapi.json, saved by
// fetch-openapi.mjs) with the API design laid over it (design-overlay.json).
//
// The team builds against the sheet "API Design - IT4788"; the backend may be behind it. What the design has and the backend
// does not yet is written by hand in design-overlay.json, as a fragment of an OpenAPI document:
//   - a path + method the backend lacks is added;
//   - on one it has, only the listed query parameters are added, unless the backend has them by now;
//   - a schema the backend lacks is added; on one it has, the missing properties are, plus what the design says about the
//     others: `required` (marked [O]), `nullable` and `enum`. The backend checks most of its required fields and allowed
//     values in code, so its document shows them as optional and as plain strings; here `tsc` reports a call that leaves one
//     out or sends another value.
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
    own.properties ??= {};
    let changed = false;
    for (const [property, definition] of Object.entries(schema.properties ?? {})) {
      if (!(property in own.properties)) {
        own.properties[property] = definition;
        changed = true;
        continue;
      }
      if (definition.nullable && !own.properties[property].nullable) {
        own.properties[property] = { ...own.properties[property], nullable: true, description: definition.description };
        changed = true;
      }
      if (definition.enum && !own.properties[property].enum) {
        own.properties[property] = { ...own.properties[property], enum: definition.enum };
        changed = true;
      }
      if (definition.items?.enum && !own.properties[property].items?.enum) {
        own.properties[property] = { ...own.properties[property], items: { ...own.properties[property].items, enum: definition.items.enum } };
        changed = true;
      }
    }
    const required = (schema.required ?? []).filter((property) => !(own.required ?? []).includes(property));
    const unknown = required.filter((property) => !(property in own.properties));
    if (unknown.length > 0) throw new Error(`design-overlay.json: ${name} has no ${unknown.join(', ')}`);
    if (required.length > 0) {
      own.required = [...(own.required ?? []), ...required];
      changed = true;
    }
    if (!changed) done.push(name);
  }

  if (done.length > 0) {
    console.log(`The backend now has these, delete them from scripts/api/design-overlay.json: ${done.join(', ')}`);
  }
  return doc;
}
