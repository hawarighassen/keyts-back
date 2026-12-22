import { config } from 'dotenv';
import { existsSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const candidatePaths = [
  resolve(process.cwd(), '.env'),
  resolve(currentDir, '..', '.env'),
];

for (const envPath of candidatePaths) {
  if (existsSync(envPath)) {
    config({ path: envPath });
    break;
  }
}
