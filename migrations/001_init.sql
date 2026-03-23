-- RateMusic Complete Schema (microservices edition)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user','moderator','admin')),
    display_name VARCHAR(100) DEFAULT '',
    avatar_url TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    location VARCHAR(200) DEFAULT '',
    website VARCHAR(500) DEFAULT '',
    link_twitter VARCHAR(500) DEFAULT '',
    link_lastfm VARCHAR(500) DEFAULT '',
    link_bandcamp VARCHAR(500) DEFAULT '',
    link_rym VARCHAR(500) DEFAULT '',
    link_discord VARCHAR(500) DEFAULT '',
    link_mastodon VARCHAR(500) DEFAULT '',
    favorite_genres TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Artists
CREATE TABLE artists (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(100) DEFAULT '',
    city VARCHAR(200) DEFAULT '',
    formed_year INT DEFAULT 0,
    bio TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    artist_type VARCHAR(20) DEFAULT 'artist' CHECK (artist_type IN ('artist','band')),
    latitude DOUBLE PRECISION DEFAULT 0,
    longitude DOUBLE PRECISION DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_artists_name ON artists(name);
CREATE INDEX idx_artists_country ON artists(country);

-- Band members
CREATE TABLE band_members (
    id BIGSERIAL PRIMARY KEY,
    band_id BIGINT NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
    artist_id BIGINT REFERENCES artists(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    instruments TEXT DEFAULT '',
    year_from INT DEFAULT 0,
    year_to INT DEFAULT 0,
    is_current BOOLEAN DEFAULT true
);
CREATE INDEX idx_band_members_band ON band_members(band_id);
CREATE INDEX idx_band_members_artist ON band_members(artist_id);

-- Pending artist submissions
CREATE TABLE pending_artists (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(100) DEFAULT '',
    city VARCHAR(200) DEFAULT '',
    formed_year INT DEFAULT 0,
    bio TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    artist_type VARCHAR(20) DEFAULT 'artist' CHECK (artist_type IN ('artist','band')),
    latitude DOUBLE PRECISION DEFAULT 0,
    longitude DOUBLE PRECISION DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    submitted_by BIGINT NOT NULL REFERENCES users(id),
    reviewed_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Genres
CREATE TABLE genres (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT DEFAULT ''
);

-- Labels
CREATE TABLE labels (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    country VARCHAR(100) DEFAULT '',
    founded_year INT DEFAULT 0,
    bio TEXT DEFAULT '',
    website VARCHAR(500) DEFAULT '',
    image_url TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_labels_name ON labels(name);
CREATE INDEX idx_labels_slug ON labels(slug);

-- Pending label submissions
CREATE TABLE pending_labels (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(100) DEFAULT '',
    founded_year INT DEFAULT 0,
    bio TEXT DEFAULT '',
    website VARCHAR(500) DEFAULT '',
    image_url TEXT DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    submitted_by BIGINT NOT NULL REFERENCES users(id),
    reviewed_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Albums (language instead of country)
CREATE TABLE albums (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    artist_id BIGINT NOT NULL REFERENCES artists(id),
    type VARCHAR(20) NOT NULL CHECK (type IN ('studio','live','ep','single','mixtape','bootleg','compilation')),
    release_date DATE,
    cover_url TEXT DEFAULT '',
    description TEXT DEFAULT '',
    label VARCHAR(255) DEFAULT '',
    label_id BIGINT REFERENCES labels(id),
    language VARCHAR(100) DEFAULT '',
    avg_rating NUMERIC(3,2) DEFAULT 0,
    rating_count INT DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    submitted_by BIGINT NOT NULL REFERENCES users(id),
    reviewed_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_albums_artist ON albums(artist_id);
CREATE INDEX idx_albums_status ON albums(status);
CREATE INDEX idx_albums_type ON albums(type);
CREATE INDEX idx_albums_avg_rating ON albums(avg_rating DESC);
CREATE INDEX idx_albums_label ON albums(label_id);
CREATE INDEX idx_albums_language ON albums(language);
CREATE INDEX idx_albums_release_date ON albums(release_date);

-- Album-Genre junction
CREATE TABLE album_genres (
    album_id BIGINT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    genre_id BIGINT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (album_id, genre_id)
);

-- Streaming links
CREATE TABLE album_links (
    id BIGSERIAL PRIMARY KEY,
    album_id BIGINT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    service VARCHAR(50) NOT NULL CHECK (service IN ('spotify','apple_music','youtube','soundcloud','tidal','qobuz','yandex_music','bandcamp','deezer')),
    url TEXT NOT NULL,
    UNIQUE(album_id, service)
);
CREATE INDEX idx_album_links_album ON album_links(album_id);

-- Ratings
CREATE TABLE ratings (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    album_id BIGINT NOT NULL REFERENCES albums(id),
    score NUMERIC(2,1) NOT NULL CHECK (score >= 0.5 AND score <= 5.0),
    review TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, album_id)
);
CREATE INDEX idx_ratings_album ON ratings(album_id);
CREATE INDEX idx_ratings_user ON ratings(user_id);

-- Tracks
CREATE TABLE tracks (
    id BIGSERIAL PRIMARY KEY,
    album_id BIGINT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    number INT NOT NULL,
    title VARCHAR(500) NOT NULL,
    duration INT DEFAULT 0
);
CREATE INDEX idx_tracks_album ON tracks(album_id);

-- Pending edits queue
CREATE TABLE pending_edits (
    id BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('artist','album','label')),
    entity_id BIGINT NOT NULL,
    edit_data JSONB NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    submitted_by BIGINT NOT NULL REFERENCES users(id),
    reviewed_by BIGINT REFERENCES users(id),
    reason TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_pending_edits_status ON pending_edits(status);
CREATE INDEX idx_pending_edits_entity ON pending_edits(entity_type, entity_id);

-- Pending genre submissions
CREATE TABLE pending_genres (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    submitted_by BIGINT NOT NULL REFERENCES users(id),
    reviewed_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed genres
INSERT INTO genres (name, slug) VALUES
    ('Rock','rock'),('Pop','pop'),('Hip Hop','hip-hop'),('Jazz','jazz'),
    ('Electronic','electronic'),('Classical','classical'),('R&B','rnb'),
    ('Country','country'),('Metal','metal'),('Punk','punk'),('Folk','folk'),
    ('Blues','blues'),('Reggae','reggae'),('Soul','soul'),('Funk','funk'),
    ('Ambient','ambient'),('Indie','indie'),('Alternative','alternative'),
    ('Experimental','experimental'),('Post-Punk','post-punk'),('Shoegaze','shoegaze'),
    ('Dream Pop','dream-pop'),('Noise','noise'),('Industrial','industrial'),
    ('Trip Hop','trip-hop'),('Downtempo','downtempo'),('Drum and Bass','drum-and-bass'),
    ('Techno','techno'),('House','house'),('Synthwave','synthwave');

-- Seed admin user (default password: admin123 — CHANGE IMMEDIATELY after first login)
-- Alternatively, register a new user and promote via: UPDATE users SET role='admin' WHERE username='you';
INSERT INTO users (username, email, password_hash, role)
VALUES ('admin', 'admin@ratemusic.local', crypt('admin123', gen_salt('bf', 10)), 'admin');
