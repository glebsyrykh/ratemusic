-- Migration 003: Single type, band members, pending genres, artist type

-- Add 'single' to album type check
ALTER TABLE albums DROP CONSTRAINT IF EXISTS albums_type_check;
ALTER TABLE albums ADD CONSTRAINT albums_type_check CHECK (type IN ('studio','live','ep','single','mixtape','bootleg','compilation'));

-- Artist type (solo vs band)
ALTER TABLE artists ADD COLUMN IF NOT EXISTS artist_type VARCHAR(20) DEFAULT 'artist' CHECK (artist_type IN ('artist','band'));
ALTER TABLE pending_artists ADD COLUMN IF NOT EXISTS artist_type VARCHAR(20) DEFAULT 'artist' CHECK (artist_type IN ('artist','band'));

-- Band members
CREATE TABLE IF NOT EXISTS band_members (
    id BIGSERIAL PRIMARY KEY,
    band_id BIGINT NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
    artist_id BIGINT REFERENCES artists(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    instruments TEXT DEFAULT '',
    year_from INT DEFAULT 0,
    year_to INT DEFAULT 0,
    is_current BOOLEAN DEFAULT true
);
CREATE INDEX IF NOT EXISTS idx_band_members_band ON band_members(band_id);
CREATE INDEX IF NOT EXISTS idx_band_members_artist ON band_members(artist_id);

-- Pending genre submissions
CREATE TABLE IF NOT EXISTS pending_genres (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    submitted_by BIGINT NOT NULL REFERENCES users(id),
    reviewed_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
