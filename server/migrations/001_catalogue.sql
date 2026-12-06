CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL UNIQUE,
  position INTEGER NOT NULL UNIQUE CHECK (position > 0)
) STRICT;

CREATE TABLE plugins (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 50 AND id NOT GLOB '*[^a-z0-9-]*'),
  category TEXT NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  summary TEXT NOT NULL,
  details TEXT,
  image INTEGER NOT NULL CHECK (image IN (0, 1)),
  demo TEXT CHECK (demo IN ('air', 'facet')),
  position INTEGER NOT NULL UNIQUE CHECK (position > 0)
) STRICT;

CREATE INDEX plugins_category_position ON plugins(category, position);

CREATE TABLE plugin_features (
  plugin_id TEXT NOT NULL REFERENCES plugins(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position > 0),
  label TEXT NOT NULL,
  PRIMARY KEY (plugin_id, position)
) STRICT;

CREATE TABLE visitors (
  id TEXT PRIMARY KEY CHECK (length(id) = 64 AND id NOT GLOB '*[^0-9a-f]*')
) STRICT;

CREATE TABLE saved_plugins (
  visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
  plugin_id TEXT NOT NULL REFERENCES plugins(id) ON DELETE CASCADE,
  PRIMARY KEY (visitor_id, plugin_id)
) STRICT;

CREATE INDEX saved_plugins_plugin ON saved_plugins(plugin_id);
