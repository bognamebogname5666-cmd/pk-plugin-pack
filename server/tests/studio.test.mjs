import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createStudio } from '../studio.mjs';

async function fixture(t) {
  const folder = await mkdtemp(join(tmpdir(), 'packaudio-tests-'));
  const stops = [];
  t.after(async () => {
    for (const stop of stops) await stop();
    await rm(folder, { recursive: true, force: true });
  });
  const filename = join(folder, 'studio.sqlite');
  const start = async () => {
    const server = createStudio({ filename, assetRoot: folder });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    const stop = async () => {
      if (server.listening) {
        const closed = once(server, 'close');
        server.close();
        await closed;
      }
    };
    stops.push(stop);
    return { origin, request: (path, options) => fetch(origin + path, options), stop };
  };
  return { filename, start };
}

test('seeded catalogue, category filtering and plugin details come from SQLite', async (t) => {
  const { start } = await fixture(t);
  const { request } = await start();
  const catalogue = await (await request('/api/plugins')).json();
  assert.equal(catalogue.plugins.length, 27);
  assert.equal(catalogue.categories.length, 6);
  const filters = await (await request('/api/plugins?category=tone&q=resonance')).json();
  assert.deepEqual(filters.plugins.map((plugin) => plugin.id), ['tame']);
  const { plugin } = await (await request('/api/plugins/facet')).json();
  assert.equal(plugin.demo, 'facet');
  assert.ok(plugin.features.includes('10 wavetables'));
  assert.deepEqual((await (await request('/api/plugins?q=%25')).json()).plugins, []);
  assert.equal((await request('/api/plugins?category=missing')).status, 400);
  assert.equal((await request('/api/plugins?q=' + 'a'.repeat(81))).status, 400);
  assert.equal((await request('/api/plugins/unavailable')).status, 404);
});

test('saved list persists across restart, stays private to the browser, and can be cleared', async (t) => {
  const { filename, start } = await fixture(t);
  let app = await start();
  const save = (body, headers = {}) => app.request('/api/saved/air', {
    method: 'PUT', headers: { 'Content-Type': 'application/json', Origin: app.origin, ...headers },
    body: JSON.stringify(body),
  });
  assert.equal((await save({ saved: 'yes' })).status, 400);
  assert.equal((await save({ saved: true }, { Origin: 'http://localhost:9999' })).status, 403);
  const response = await save({ saved: true });
  assert.equal(response.status, 200);
  const cookieHeader = response.headers.get('set-cookie');
  assert.match(cookieHeader, /HttpOnly; SameSite=Lax/);
  const cookie = cookieHeader.split(';')[0];
  const db = new DatabaseSync(filename, { enableForeignKeyConstraints: true });
  try {
    assert.equal(db.prepare('SELECT plugin_id FROM saved_plugins').get().plugin_id, 'air');
    assert.throws(() => db.prepare('INSERT INTO saved_plugins VALUES (?, ?)').run('unknown', 'air'), /FOREIGN KEY/);
  } finally {
    db.close();
  }
  await app.stop();
  app = await start();
  assert.equal((await (await app.request('/api/saved')).json()).plugins.length, 0);
  const saved = () => app.request('/api/saved', { headers: { Cookie: cookie } }).then((res) => res.json());
  assert.deepEqual((await saved()).plugins.map((plugin) => plugin.id), ['air']);
  assert.equal((await save({ saved: true }, { Cookie: cookie })).status, 200);
  assert.equal((await saved()).plugins.length, 1);
  assert.equal((await save({ saved: false }, { Cookie: cookie })).status, 200);
  assert.deepEqual((await saved()).plugins, []);
});

test('saved-list writes reject malformed, unsupported and oversized input', async (t) => {
  const { start } = await fixture(t);
  const { origin, request } = await start();
  const put = (path, body, type = 'application/json') => request(path, {
    method: 'PUT', headers: { Origin: origin, 'Content-Type': type }, body,
  });
  assert.equal((await put('/api/saved/air', '{')).status, 400);
  assert.equal((await put('/api/saved/air', '{}', 'text/plain')).status, 415);
  assert.equal((await put('/api/saved/air', ' '.repeat(2049))).status, 413);
  assert.equal((await put('/api/saved/unknown', '{"saved":true}')).status, 404);
  assert.equal((await request('/api/absent')).status, 404);
});
