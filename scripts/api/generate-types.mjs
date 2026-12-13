// Turns src/shared/api/generated/openapi.json (saved by fetch-openapi.mjs) into src/shared/api/generated/schema.ts:
//   - one TypeScript type per DTO of the backend (components.schemas), field names as the backend sends them;
//   - `ApiPaths`: every endpoint by path (without the /api/v1 prefix the client adds) and method, with its path
//     parameters, query, body and the `data` of its BaseResponse envelope.
// `src/shared/api/typed.ts` reads `ApiPaths`, so a service that calls a path, method or parameter the backend does not
// have fails `tsc`. Hand-written instead of openapi-typescript, which does not support TypeScript 6 yet.
//
// Usage: npm run api:types

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const input = resolve(root, 'src/shared/api/generated/openapi.json');
const output = resolve(root, 'src/shared/api/generated/schema.ts');

/** The client's base URL already ends with this prefix. */
const PATH_PREFIX = '/api/v1';
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

const doc = JSON.parse(await readFile(input, 'utf8'));
const schemas = doc.components?.schemas ?? {};

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function typeName(name) {
  return name.replace(/[^A-Za-z0-9_$]/g, '_');
}

function propertyKey(name) {
  return IDENTIFIER.test(name) ? name : JSON.stringify(name);
}

function refName(ref) {
  return typeName(ref.replace('#/components/schemas/', ''));
}

function resolveRef(ref) {
  return schemas[ref.replace('#/components/schemas/', '')];
}

function comment(text, indent) {
  if (!text) {
    return '';
  }
  const lines = String(text).trim().split(/\r?\n/);
  return lines.length === 1
    ? `${indent}/** ${lines[0].replace(/\*\//g, '*\\/')} */\n`
    : `${indent}/**\n${lines.map((line) => `${indent} * ${line.replace(/\*\//g, '*\\/')}`).join('\n')}\n${indent} */\n`;
}

/** TypeScript for an OpenAPI schema (3.0 or 3.1). `indent` is the indentation of the line the type starts on. */
function toType(schema, indent = '') {
  if (!schema || typeof schema !== 'object') {
    return 'unknown';
  }
  if (schema.$ref) {
    return refName(schema.$ref);
  }

  let type;
  if (schema.oneOf || schema.anyOf) {
    type = (schema.oneOf ?? schema.anyOf).map((part) => toType(part, indent)).join(' | ');
  } else if (schema.allOf) {
    type = schema.allOf.map((part) => toType(part, indent)).join(' & ');
  } else if (schema.enum) {
    type = schema.enum.map((value) => JSON.stringify(value)).join(' | ');
  } else {
    // OpenAPI 3.1 writes a nullable type as ['string', 'null'].
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    const parts = types.map((one) => singleType(one, schema, indent));
    type = parts.join(' | ');
  }
  if (schema.nullable && !type.includes('null')) {
    type = `${type} | null`;
  }
  return type;
}

function singleType(type, schema, indent) {
  switch (type) {
    case 'null':
      return 'null';
    case 'string':
      // Uploads: the screens send a FormData, so a binary field is typed as what React Native's FormData takes.
      return schema.format === 'binary' ? 'Blob' : 'string';
    case 'integer':
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'array':
      return `${wrapForArray(toType(schema.items, indent))}[]`;
    case 'object':
    case undefined:
      return objectType(schema, indent);
    default:
      return 'unknown';
  }
}

function wrapForArray(type) {
  return /[|&]/.test(type) ? `(${type})` : type;
}

function objectType(schema, indent) {
  const properties = schema.properties ?? {};
  const names = Object.keys(properties);
  const extra = schema.additionalProperties;
  if (names.length === 0) {
    if (extra && typeof extra === 'object') {
      return `Record<string, ${toType(extra, indent)}>`;
    }
    return extra === false ? 'Record<string, never>' : 'Record<string, unknown>';
  }
  const required = new Set(schema.required ?? []);
  const inner = `${indent}  `;
  const lines = names.map((name) => {
    const property = properties[name];
    const optional = required.has(name) ? '' : '?';
    return `${comment(property.description, inner)}${inner}${propertyKey(name)}${optional}: ${toType(property, inner)};`;
  });
  return `{\n${lines.join('\n')}\n${indent}}`;
}

/** `data` of a BaseResponse envelope, or the whole schema when the response is not an envelope (a file download). */
function dataType(schema) {
  const target = schema?.$ref ? resolveRef(schema.$ref) : schema;
  if (target?.properties?.code && target.properties.message) {
    return target.properties.data ? toType(target.properties.data, '      ') : 'void';
  }
  return toType(schema, '      ');
}

function successResponse(operation) {
  const responses = operation.responses ?? {};
  const status = Object.keys(responses)
    .filter((code) => /^2\d\d$/.test(code))
    .sort()[0];
  const content = status ? responses[status].content : undefined;
  if (!content) {
    return 'void';
  }
  const media = content['application/json'] ?? content['*/*'] ?? Object.values(content)[0];
  return dataType(media?.schema);
}

function requestBody(operation) {
  const content = operation.requestBody?.content;
  if (!content) {
    return undefined;
  }
  if (content['multipart/form-data']) {
    return { type: 'FormData', required: true };
  }
  const media = content['application/json'] ?? Object.values(content)[0];
  return { type: toType(media?.schema, '      '), required: operation.requestBody.required !== false };
}

function parameterGroup(parameters, where) {
  const own = parameters.filter((parameter) => parameter.in === where);
  if (own.length === 0) {
    return undefined;
  }
  const lines = own.map((parameter) => {
    const optional = parameter.required ? '' : '?';
    return `${comment(parameter.description, '        ')}        ${propertyKey(parameter.name)}${optional}: ${toType(parameter.schema, '        ')};`;
  });
  return { type: `{\n${lines.join('\n')}\n      }`, required: own.some((parameter) => parameter.required) };
}

let text = `// Generated by scripts/api/generate-types.mjs from openapi.json. Do not edit by hand: run \`npm run api:types\`.\n\n`;

for (const name of Object.keys(schemas).sort()) {
  // The envelopes only matter through \`data\`, which ApiPaths already unwraps.
  const schema = schemas[name];
  if (schema?.properties?.code && schema.properties.message && name.startsWith('BaseResponse')) {
    continue;
  }
  text += `${comment(schema.description, '')}export type ${typeName(name)} = ${toType(schema, '')};\n\n`;
}

text += `/** Every endpoint of the backend: path without "${PATH_PREFIX}", then method. */\n`;
text += `export type ApiPaths = {\n`;
for (const fullPath of Object.keys(doc.paths ?? {}).sort()) {
  const path = fullPath.startsWith(PATH_PREFIX) ? fullPath.slice(PATH_PREFIX.length) || '/' : fullPath;
  const item = doc.paths[fullPath];
  const shared = item.parameters ?? [];
  const methods = METHODS.filter((method) => item[method]);
  if (methods.length === 0) {
    continue;
  }
  text += `  ${JSON.stringify(path)}: {\n`;
  for (const method of methods) {
    const operation = item[method];
    const parameters = [...shared, ...(operation.parameters ?? [])].map((parameter) =>
      parameter.$ref ? doc.components.parameters[parameter.$ref.split('/').pop()] : parameter,
    );
    const params = parameterGroup(parameters, 'path');
    const query = parameterGroup(parameters, 'query');
    const body = requestBody(operation);
    text += comment(operation.summary || operation.operationId, '    ');
    text += `    ${method}: {\n`;
    if (params) text += `      params: ${params.type};\n`;
    if (query) text += `      query${query.required ? '' : '?'}: ${query.type};\n`;
    if (body) text += `      body${body.required ? '' : '?'}: ${body.type};\n`;
    text += `      data: ${successResponse(operation)};\n`;
    text += `    };\n`;
  }
  text += `  };\n`;
}
text += `};\n`;

await writeFile(output, text);
console.log(`Wrote ${Object.keys(schemas).length} schemas and ${Object.keys(doc.paths ?? {}).length} paths to ${output}`);
