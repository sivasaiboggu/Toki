CREATE TABLE IF NOT EXISTS toki_releases (
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  source TEXT NOT NULL,
  PRIMARY KEY (name, version)
);
