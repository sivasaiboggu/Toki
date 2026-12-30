CREATE TABLE IF NOT EXISTS toki_publishers (
  owner TEXT PRIMARY KEY NOT NULL,
  publisher TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS toki_claims (
  publisher TEXT NOT NULL REFERENCES toki_publishers(publisher),
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  digest TEXT NOT NULL UNIQUE,
  withdrawn INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (publisher, name, version)
);
