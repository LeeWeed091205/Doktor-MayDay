// Saves the OpenAPI document of the running backend to src/shared/api/generated/openapi.json.
// The backend publishes it with springdoc at /v3/api-docs. Start it first (cd backend && docker compose up -d).
//
// Usage: npm run api:fetch            (backend at http://localhost:8080)
//        BACKEND_URL=http://host:8080 npm run api:fetch
// Then run `npm run api:types` to regenerate the types from the saved file.

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const output = resolve(root, 'src/shared/api/generated/openapi.json');
const backendUrl = (process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/+$/, '');

const response = await fetch(`${backendUrl}/v3/api-docs`).catch((error) => {
  console.error(`Cannot reach ${backendUrl}: ${error.message}. Is the backend running?`);
  process.exit(1);
});
if (!response.ok) {
  console.error(`${backendUrl}/v3/api-docs answered ${response.status}.`);
  process.exit(1);
}

const document = await response.json();
// The server list holds the URL this script used, which differs per machine: leave it out so the file only changes
// when the contract does.
delete document.servers;

await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(document, null, 2)}\n`);
console.log(`Saved ${Object.keys(document.paths ?? {}).length} paths to ${output}`);
