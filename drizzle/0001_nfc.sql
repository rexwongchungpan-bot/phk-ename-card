CREATE TABLE IF NOT EXISTS nfc_tags(token TEXT PRIMARY KEY, serial TEXT NOT NULL, card_id TEXT NOT NULL, owner_id TEXT NOT NULL, issued TEXT NOT NULL, revoked TEXT, UNIQUE(owner_id,serial));
