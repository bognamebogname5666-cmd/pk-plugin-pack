import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const editions = {
  v2: '7a1db662246e4dff135400683494908c02dfd384',
  v3: '68df4cb6af65c153a5761a66a4abbf3b0b55aac8',
  v4: '9d9adc216e7ab8aa1cddb1f700730f491ede3099'
};
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this script with npm run build:pages.');

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args[0]} failed (${result.status ?? result.signal}).`);
}

const tempRoot = realpathSync(tmpdir());
const scratch = mkdtempSync(join(tempRoot, 'pk-pages-'));
const output = join(root, 'pages-dist');
try {
  run(process.execPath, [npm, 'run', 'build']);
  run(process.execPath, [npm, 'run', 'build:v1']);
  run(process.execPath, [npm, 'run', 'build:studio:pages']);
  const old = {};
  for (const [edition, commit] of Object.entries(editions)) {
    console.log(`\nBuilding ${edition} from ${commit.slice(0, 7)}`);
    const source = join(scratch, edition);
    const archive = join(scratch, `${edition}.tar`);
    mkdirSync(source);
    run('git', ['archive', '--format=tar', `--output=${archive}`, commit]);
    run('tar', ['-xf', archive, '-C', source]);
    run(process.execPath, [npm, 'ci', '--prefer-offline', '--no-audit', '--no-fund'], source);
    run(process.execPath, [npm, 'run', 'build'], source);
    old[edition] = join(source, 'dist');
  }

  const staging = join(scratch, 'publish');
  cpSync(old.v3, staging, { recursive: true });
  for (const [edition, dist] of Object.entries({ ...old, v1: join(root, 'dist-storefront'), v5: join(root, 'dist'), v6: join(root, 'dist-studio-pages') })) {
    if (!existsSync(join(dist, 'index.html'))) throw new Error(`${edition} has no built index.html.`);
    cpSync(dist, join(staging, edition), { recursive: true });
  }
  // Preserve the stable v3 root and publish the editions as sibling paths.
  if (existsSync(output)) {
    if (lstatSync(output).isSymbolicLink() || dirname(realpathSync(output)) !== root) {
      throw new Error('pages-dist is not a local directory in the repository.');
    }
    rmSync(output, { recursive: true });
  }
  cpSync(staging, output, { recursive: true });
  console.log('Pages output ready: / and /v1/, /v2/, /v3/, /v4/, /v5/, /v6/');
} finally {
  if (dirname(realpathSync(scratch)) === tempRoot) rmSync(scratch, { recursive: true, force: true });
}
