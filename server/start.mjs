import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStudio } from './studio.mjs';

const assetRoot = fileURLToPath(new URL('../dist-studio/', import.meta.url));
if (!existsSync(resolve(assetRoot, 'index.html'))) {
  console.error('Run npm run build:studio before starting PackAudio.');
  process.exit(1);
}

const defaultDatabase = fileURLToPath(new URL('../data-studio/packaudio.sqlite', import.meta.url));
const filename = resolve(process.env.STUDIO_DB || defaultDatabase);
const port = Number(process.env.STUDIO_PORT || 4186);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('STUDIO_PORT must be between 1 and 65535.');

const server = createStudio({ filename, assetRoot });
server.listen(port, '127.0.0.1', () => console.log('PackAudio: http://127.0.0.1:' + port));
