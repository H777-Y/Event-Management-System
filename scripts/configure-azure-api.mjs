import { writeFile } from 'node:fs/promises';

const origin = process.env.AZURE_API_URL;
if (!origin || !/^https:\/\/[A-Za-z0-9.-]+(?::\d+)?$/.test(origin)) {
  throw new Error('Set AZURE_API_URL to an HTTPS API origin without a path.');
}

const source = `export const environment = { production: true, apiUrl: '${origin}/api' };\n`;
await writeFile(new URL('../frontend/event-management-ui/src/environments/environment.production.ts', import.meta.url), source);
