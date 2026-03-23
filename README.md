# RateMusic / ЗацениМузло

A community-driven album rating and music discovery platform. Rate albums, write reviews, chart top releases by genre, year, decade, or language — and discover new music through a moderated community catalog.

Available in English and Russian.

## Quick Start

```bash
# Clone and start
git clone https://github.com/yourname/ratemusic.git
cd ratemusic
cp .env.example .env        # Edit with your own secrets
docker-compose up --build
```

Open **http://localhost:3000**. A default admin account is seeded (`admin` / `admin123`) — change the password immediately or register a new user and promote via the admin panel.

## Architecture

```
Browser → Frontend (nginx:3000) → API Gateway (nginx:8080) → Microservices → PostgreSQL + Redis

┌────────────┐     ┌─────────────┐     ┌──────────────────────────────────┐
│  React SPA │────▶│   Gateway   │────▶│  auth-svc      (port 8081)      │
│  (nginx)   │     │   (nginx)   │     │  catalog-svc   (port 8082)      │
│  :3000     │     │   :8080     │     │  ratings-svc   (port 8083)      │
└────────────┘     └─────────────┘     │  moderation-svc(port 8084)      │
                                       └───────────┬──────────┬──────────┘
                                              ┌─────▼────┐ ┌──▼───┐
                                              │PostgreSQL│ │Redis │
                                              │  :5432   │ │:6379 │
                                              └──────────┘ └──────┘
```

Four Go microservices behind an nginx API gateway, with a React SPA frontend served by a separate nginx container.

## Features

### Albums & Ratings
- Browse and search albums with filters (type, genre, sort)
- Seven release types: Studio, Live, EP, Single, Mixtape, Bootleg, Compilation
- Half-star ratings (0.5–5.0) with written reviews
- Multiple language tags per release
- Streaming service links (Spotify, Apple Music, Bandcamp, YouTube Music, Tidal, Deezer, SoundCloud, Amazon Music, Yandex Music)

### Artists
- Solo artists and bands as separate types
- Band members with instruments, year ranges, and current/past status
- Members can be linked to their own solo artist profiles
- Artist location with interactive OpenStreetMap embed
- Artist map on user profiles (Leaflet) showing rated artists by location

### Charts
- Top rated albums of all time
- Charts filtered by year, decade, language, or genre
- Type filtering within each chart view

### MusicBrainz Integration
- Import artist data (name, country, city, coordinates, formed year, genre tags)
- Import release data (title, artist, type, date, label)
- Import label data (name, country, founded year)
- Auto-geocoding of artist locations via OpenStreetMap Nominatim
- Auto-search album cover art from Cover Art Archive

### Moderation System
- All new submissions (albums, artists, labels, genres) enter a moderation queue
- Edit proposals: any user can suggest changes to existing entities
- Edits are reviewed and applied (or rejected) by moderators
- Separate tabs for albums, artists, labels, edits, and genres

### Labels & Genres
- Label pages with grouped discographies
- Label search autocomplete on album submission
- Genre pages with album listings
- Genre submission through the moderation queue
- Labels are auto-created when submitting releases with new label names

### Users
- Registration, JWT authentication (72-hour tokens)
- Profile pages with display name, bio, avatar, location, website, social links
- Rating history and artist map tabs on profiles
- Role system: user → moderator → admin

### Internationalization
- Full English and Russian translations (550+ i18n keys)
- Language toggle in the navigation bar
- Russian branding: "ЗацениМузло"

### UI
- Dark theme (default) and light theme with toggle
- Responsive design with mobile hamburger navigation
- Redis caching for album details and user profiles

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6, Leaflet |
| Backend | Go 1.25, gorilla/mux |
| API Gateway | nginx |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Auth | JWT (golang-jwt/v5), bcrypt |
| External APIs | MusicBrainz, Cover Art Archive, OpenStreetMap Nominatim |
| Deployment | Docker Compose (8 containers) |

## API Reference

All endpoints are prefixed with `/api/v1` and routed through the nginx gateway.

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | — | Register |
| POST | `/auth/login` | — | Login, returns JWT |
| GET | `/auth/me` | Bearer | Current user |
| PUT | `/auth/profile` | Bearer | Update profile |

### Albums
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/albums` | — | List (params: page, per_page, type, genre, sort, q, year, decade, language) |
| GET | `/albums/:id` | — | Detail with genres and streaming links |
| POST | `/albums` | Bearer | Submit for moderation |

### Ratings
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/albums/:id/rate` | Bearer | Rate (0.5–5.0) with optional review |
| GET | `/albums/:id/ratings` | — | List ratings |
| GET | `/albums/:id/my-rating` | Bearer | Get own rating |
| DELETE | `/albums/:id/rate` | Bearer | Remove rating |

### Artists
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/artists` | — | List (params: q, page) |
| GET | `/artists/:id` | — | Detail with discography and members |
| POST | `/artists/submit` | Bearer | Submit for moderation |
| GET | `/artists/:id/members` | — | Band members |
| POST | `/artists/:id/members` | Bearer | Add band member |

### Genres, Labels, Charts
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/genres` | — | List all |
| GET | `/genres/:slug` | — | Genre detail |
| POST | `/genres/submit` | Bearer | Submit genre for moderation |
| GET | `/labels` | — | List all |
| GET | `/labels/:slug` | — | Label detail |
| GET | `/labels/search?q=` | — | Search labels |
| POST | `/labels/submit` | Bearer | Submit label for moderation |
| GET | `/charts/years` | — | Available years |
| GET | `/charts/languages` | — | Available languages |
| GET | `/charts/genres` | — | Genres by album count |

### Edits & Moderation (Moderator+)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/edits/submit` | Bearer | Propose an edit |
| GET | `/moderation/pending` | Mod+ | Pending albums |
| PATCH | `/moderation/albums/:id` | Mod+ | Approve/reject album |
| GET | `/moderation/pending-artists` | Mod+ | Pending artists |
| PATCH | `/moderation/artists/:id` | Mod+ | Approve/reject artist |
| GET | `/moderation/pending-labels` | Mod+ | Pending labels |
| PATCH | `/moderation/labels/:id` | Mod+ | Approve/reject label |
| GET | `/moderation/pending-edits` | Mod+ | Pending edits |
| PATCH | `/moderation/edits/:id` | Mod+ | Approve/reject edit |
| GET | `/moderation/pending-genres` | Mod+ | Pending genres |
| PATCH | `/moderation/genres/:id` | Mod+ | Approve/reject genre |

### Admin
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/admin/users` | Admin | List users |
| PATCH | `/admin/users/:id/role` | Admin | Change user role |

## Project Structure

```
ratemusic/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── Dockerfile.service              # Shared Go service builder (build arg: SERVICE)
├── go.mod                          # Go 1.25, shared dependencies
│
├── gateway/
│   ├── Dockerfile
│   └── gateway.conf                # nginx routing rules
│
├── shared/                         # Shared Go packages
│   ├── models/models.go            # All data types
│   ├── db/db.go                    # PostgreSQL connection
│   ├── auth/auth.go                # JWT generation and validation
│   ├── middleware/middleware.go     # CORS, auth guards, JSON helpers
│   └── cache/cache.go              # Redis client with graceful degradation
│
├── services/
│   ├── auth-svc/cmd/main.go        # Auth, profiles, user management
│   ├── catalog-svc/cmd/main.go     # Albums, artists, genres, labels, charts, edits
│   ├── ratings-svc/cmd/main.go     # Rating and review management
│   └── moderation-svc/cmd/main.go  # Moderation queues for all entity types
│
├── migrations/
│   ├── 001_init.sql                # Full schema + seed data
│   ├── 002_edit_queue.sql          # Pending edits table
│   └── 003_features2.sql           # Band members, genre submissions, single type
│
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    └── src/
        ├── App.js
        ├── components/
        │   ├── AuthContext.js       # Auth state management
        │   ├── ThemeContext.js       # Dark/light theme
        │   ├── Nav.js               # Navigation with mobile drawer
        │   ├── EditModal.js         # Entity edit proposal form
        │   ├── CitySearch.js        # Nominatim city autocomplete
        │   ├── LabelSearch.js       # Label autocomplete
        │   ├── MusicBrainzSearch.js         # MB artist import
        │   ├── MusicBrainzReleaseSearch.js  # MB release import
        │   ├── MusicBrainzLabelSearch.js    # MB label import
        │   ├── AlbumCard.js, StarRating.js, StreamingIcons.js, Toast.js
        │   └── ...
        ├── pages/
        │   ├── HomePage.js          # Discover with filters and search
        │   ├── ChartsPage.js        # Top charts (5 filter modes)
        │   ├── AlbumDetailPage.js   # Album info, ratings, reviews
        │   ├── ArtistPage.js        # Discography, members, map
        │   ├── SubmitPage.js        # Submit albums, artists, labels, genres
        │   ├── ModerationPage.js    # 5-tab moderation queue
        │   ├── UserProfilePage.js   # Profile, ratings, artist map
        │   ├── AdminPage.js         # User role management
        │   └── ...
        ├── utils/
        │   ├── api.js               # API client
        │   ├── i18n.js              # EN/RU translations
        │   └── lists.js             # Languages and countries data
        └── styles/App.css           # Dark + light themes, responsive
```

## Configuration

Copy `.env.example` to `.env` and update the values:

| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_USER` | ratemusic | Database user |
| `POSTGRES_PASSWORD` | *(set your own)* | Database password |
| `POSTGRES_DB` | ratemusic | Database name |
| `JWT_SECRET` | *(set your own)* | JWT signing key — **must be changed** |
| `REDIS_ADDR` | redis:6379 | Redis address |

## Development Without Docker

### Backend (any single service)
```bash
export DB_HOST=localhost DB_PORT=5432 DB_USER=ratemusic DB_PASSWORD=yourpassword DB_NAME=ratemusic
export JWT_SECRET=your-dev-secret
export REDIS_ADDR=localhost:6379
cd services/auth-svc && go run ./cmd
```

### Frontend
```bash
cd frontend
npm install
npm start    # Proxies /api to localhost:8080
```

### Database Only
```bash
docker-compose up db redis
psql -U ratemusic -d ratemusic -f migrations/001_init.sql
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Submit a pull request

All album/artist/label/genre submissions and edits go through the moderation queue. To test moderation features locally, log in as the seeded admin user or promote your user via the admin panel.

## License

MIT
