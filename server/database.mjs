import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const migrations = new URL('./migrations/', import.meta.url);

export function openStudioDatabase(filename) {
  mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename, { enableForeignKeyConstraints: true });

  function transaction(run) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const value = run();
      db.exec('COMMIT');
      return value;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY) STRICT');
    const applied = db.prepare('SELECT 1 FROM migrations WHERE name = ?');
    const record = db.prepare('INSERT INTO migrations (name) VALUES (?)');
    for (const name of readdirSync(migrations).filter((file) => /^\d+_[\w]+\.sql$/.test(file)).sort()) {
      transaction(() => {
        if (applied.get(name)) return;
        db.exec(readFileSync(new URL(name, migrations), 'utf8'));
        record.run(name);
      });
    }

    const columns = 'p.id, p.name, p.category, p.type, p.summary, p.image, p.demo, c.label AS categoryLabel';
    const categories = db.prepare('SELECT id, label FROM categories ORDER BY position').all();
    const match = "instr(lower(p.name || ' ' || p.type || ' ' || p.summary), lower(?)) > 0";
    const searchAll = db.prepare(`SELECT ${columns} FROM plugins p JOIN categories c ON c.id = p.category WHERE ${match} ORDER BY p.position`);
    const searchCategory = db.prepare(`SELECT ${columns} FROM plugins p JOIN categories c ON c.id = p.category WHERE p.category = ? AND ${match} ORDER BY p.position`);
    const byId = db.prepare(`SELECT ${columns}, p.details FROM plugins p JOIN categories c ON c.id = p.category WHERE p.id = ?`);
    const features = db.prepare('SELECT label FROM plugin_features WHERE plugin_id = ? ORDER BY position');
    const saved = db.prepare(`
      SELECT ${columns} FROM saved_plugins s JOIN plugins p ON p.id = s.plugin_id
      JOIN categories c ON c.id = p.category WHERE s.visitor_id = ? ORDER BY p.position
    `);
    const hasVisitor = db.prepare('SELECT 1 FROM visitors WHERE id = ?');
    const createVisitor = db.prepare('INSERT INTO visitors (id) VALUES (?)');
    const addSaved = db.prepare('INSERT INTO saved_plugins VALUES (?, ?) ON CONFLICT DO NOTHING');
    const removeSaved = db.prepare('DELETE FROM saved_plugins WHERE visitor_id = ? AND plugin_id = ?');

    return {
      categories,
      search: (query, category) => category ? searchCategory.all(category, query) : searchAll.all(query),
      plugin(id) {
        const plugin = byId.get(id);
        return plugin && { ...plugin, features: features.all(id).map(({ label }) => label) };
      },
      saved: (visitor) => visitor ? saved.all(visitor) : [],
      setSaved(visitor, plugin, value) {
        return transaction(() => {
          if (!byId.get(plugin)) return null;
          if (!value) {
            if (visitor) removeSaved.run(visitor, plugin);
            return { saved: false };
          }
          if (visitor && hasVisitor.get(visitor)) {
            addSaved.run(visitor, plugin);
            return { saved: true };
          }
          const id = randomBytes(32).toString('hex');
          createVisitor.run(id);
          addSaved.run(id, plugin);
          return { saved: true, cookie: id };
        });
      },
      close: () => db.close(),
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
