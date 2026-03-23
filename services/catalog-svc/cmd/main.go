package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/gorilla/mux"

	"ratemusic/shared/auth"
	"ratemusic/shared/cache"
	"ratemusic/shared/db"
	mw "ratemusic/shared/middleware"
	"ratemusic/shared/models"
)

const albumCols = `a.id,a.title,a.artist_id,ar.name,a.type,a.release_date,
	a.cover_url,a.description,a.label,a.label_id,a.language,
	a.avg_rating,a.rating_count,a.status,a.submitted_by,a.created_at,a.updated_at`

func scanAlbum(rows *sql.Rows) (models.Album, error) {
	var a models.Album
	var rd sql.NullTime
	var lid sql.NullInt64
	err := rows.Scan(&a.ID, &a.Title, &a.ArtistID, &a.ArtistName, &a.Type,
		&rd, &a.CoverURL, &a.Description, &a.Label, &lid, &a.Language,
		&a.AvgRating, &a.RatingCount, &a.Status, &a.SubmittedBy, &a.CreatedAt, &a.UpdatedAt)
	if rd.Valid {
		a.ReleaseDate = rd.Time.Format("2006-01-02")
	}
	if lid.Valid {
		a.LabelID = &lid.Int64
	}
	return a, err
}

func getGenres(albumID int64) []models.Genre {
	rows, err := db.DB.Query(`SELECT g.id,g.name,g.slug FROM genres g JOIN album_genres ag ON g.id=ag.genre_id WHERE ag.album_id=$1`, albumID)
	if err != nil {
		return nil
	}
	defer rows.Close()
	var gs []models.Genre
	for rows.Next() {
		var g models.Genre
		if rows.Scan(&g.ID, &g.Name, &g.Slug) == nil {
			gs = append(gs, g)
		}
	}
	return gs
}

func getLinks(albumID int64) []models.AlbumLink {
	rows, err := db.DB.Query(`SELECT id,album_id,service,url FROM album_links WHERE album_id=$1`, albumID)
	if err != nil {
		return nil
	}
	defer rows.Close()
	var ls []models.AlbumLink
	for rows.Next() {
		var l models.AlbumLink
		if rows.Scan(&l.ID, &l.AlbumID, &l.Service, &l.URL) == nil {
			ls = append(ls, l)
		}
	}
	return ls
}

func listAlbums(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	page, _ := strconv.Atoi(q.Get("page"))
	if page < 1 {
		page = 1
	}
	perPage, _ := strconv.Atoi(q.Get("per_page"))
	if perPage < 1 || perPage > 50 {
		perPage = 20
	}
	query := `SELECT ` + albumCols + ` FROM albums a JOIN artists ar ON a.artist_id=ar.id`
	countQ := `SELECT COUNT(*) FROM albums a JOIN artists ar ON a.artist_id=ar.id`
	var conds []string
	var args []interface{}
	idx := 1
	conds = append(conds, "a.status='approved'")
	if v := q.Get("type"); v != "" {
		conds = append(conds, fmt.Sprintf("a.type=$%d", idx))
		args = append(args, v)
		idx++
	}
	if v := q.Get("genre"); v != "" {
		conds = append(conds, fmt.Sprintf("EXISTS(SELECT 1 FROM album_genres ag JOIN genres g ON ag.genre_id=g.id WHERE ag.album_id=a.id AND g.slug=$%d)", idx))
		args = append(args, v)
		idx++
	}
	if v := q.Get("q"); v != "" {
		conds = append(conds, fmt.Sprintf("(LOWER(a.title) LIKE $%d OR LOWER(ar.name) LIKE $%d)", idx, idx))
		args = append(args, "%"+strings.ToLower(v)+"%")
		idx++
	}
	if v := q.Get("year"); v != "" {
		conds = append(conds, fmt.Sprintf("EXTRACT(YEAR FROM a.release_date)=$%d", idx))
		args = append(args, v)
		idx++
	}
	if v := q.Get("decade"); v != "" {
		d, _ := strconv.Atoi(v)
		conds = append(conds, fmt.Sprintf("EXTRACT(YEAR FROM a.release_date)>=$%d", idx))
		args = append(args, d)
		idx++
		conds = append(conds, fmt.Sprintf("EXTRACT(YEAR FROM a.release_date)<$%d", idx))
		args = append(args, d+10)
		idx++
	}
	if v := q.Get("language"); v != "" {
		conds = append(conds, fmt.Sprintf("a.language=$%d", idx))
		args = append(args, v)
		idx++
	}
	if v := q.Get("artist_id"); v != "" {
		conds = append(conds, fmt.Sprintf("a.artist_id=$%d", idx))
		args = append(args, v)
		idx++
	}
	if v := q.Get("label_id"); v != "" {
		conds = append(conds, fmt.Sprintf("a.label_id=$%d", idx))
		args = append(args, v)
		idx++
	}
	where := " WHERE " + strings.Join(conds, " AND ")
	query += where
	countQ += where
	switch q.Get("sort") {
	case "rating":
		query += " ORDER BY a.avg_rating DESC,a.rating_count DESC"
	case "new":
		query += " ORDER BY a.release_date DESC NULLS LAST"
	case "popular":
		query += " ORDER BY a.rating_count DESC"
	default:
		query += " ORDER BY a.created_at DESC"
	}
	var total int
	db.DB.QueryRow(countQ, args...).Scan(&total)
	query += fmt.Sprintf(" LIMIT $%d OFFSET $%d", idx, idx+1)
	args = append(args, perPage, (page-1)*perPage)
	rows, err := db.DB.Query(query, args...)
	if err != nil {
		mw.JsonError(w, "query failed", 500)
		return
	}
	defer rows.Close()
	albums := make([]models.Album, 0)
	for rows.Next() {
		a, err := scanAlbum(rows)
		if err == nil {
			a.Genres = getGenres(a.ID)
			albums = append(albums, a)
		}
	}
	mw.JsonResponse(w, models.PaginatedResponse{Data: albums, Total: total, Page: page, PerPage: perPage, TotalPages: int(math.Ceil(float64(total) / float64(perPage)))}, 200)
}

func getAlbum(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	cacheKey := fmt.Sprintf("album:%d", id)
	var cached models.Album
	if cache.Get(cacheKey, &cached) {
		mw.JsonResponse(w, cached, 200)
		return
	}
	var a models.Album
	var rd sql.NullTime
	var lid sql.NullInt64
	err := db.DB.QueryRow(`SELECT `+albumCols+` FROM albums a JOIN artists ar ON a.artist_id=ar.id WHERE a.id=$1 AND a.status='approved'`, id).Scan(
		&a.ID, &a.Title, &a.ArtistID, &a.ArtistName, &a.Type, &rd, &a.CoverURL, &a.Description, &a.Label, &lid, &a.Language,
		&a.AvgRating, &a.RatingCount, &a.Status, &a.SubmittedBy, &a.CreatedAt, &a.UpdatedAt)
	if err != nil {
		mw.JsonError(w, "album not found", 404)
		return
	}
	if rd.Valid {
		a.ReleaseDate = rd.Time.Format("2006-01-02")
	}
	if lid.Valid {
		a.LabelID = &lid.Int64
		db.DB.QueryRow("SELECT name FROM labels WHERE id=$1", lid.Int64).Scan(&a.LabelName)
	}
	a.Genres = getGenres(a.ID)
	a.Links = getLinks(a.ID)
	cache.Set(cacheKey, a, 5*time.Minute)
	mw.JsonResponse(w, a, 200)
}

func submitAlbum(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	var req models.SubmitAlbumRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if req.Title == "" || req.ArtistName == "" {
		mw.JsonError(w, "title and artist required", 400)
		return
	}
	var artistID int64
	err := db.DB.QueryRow("SELECT id FROM artists WHERE LOWER(name)=LOWER($1)", req.ArtistName).Scan(&artistID)
	if err == sql.ErrNoRows {
		db.DB.QueryRow("INSERT INTO artists (name) VALUES ($1) RETURNING id", req.ArtistName).Scan(&artistID)
	}
	var labelID *int64
	if req.Label != "" {
		slug := strings.ToLower(strings.ReplaceAll(strings.TrimSpace(req.Label), " ", "-"))
		var lid int64
		if db.DB.QueryRow("SELECT id FROM labels WHERE slug=$1", slug).Scan(&lid) == sql.ErrNoRows {
			db.DB.QueryRow("INSERT INTO labels (name,slug) VALUES ($1,$2) RETURNING id", req.Label, slug).Scan(&lid)
		}
		if lid > 0 {
			labelID = &lid
		}
	}
	atype := req.Type
	if atype == "" {
		atype = models.AlbumTypeStudio
	}
	var albumID int64
	err = db.DB.QueryRow(
		`INSERT INTO albums (title,artist_id,type,release_date,cover_url,description,label,label_id,language,status,submitted_by)
		 VALUES ($1,$2,$3,NULLIF($4,'')::DATE,$5,$6,$7,$8,$9,'pending',$10) RETURNING id`,
		req.Title, artistID, atype, req.ReleaseDate, req.CoverURL, req.Description, req.Label, labelID, req.Language, claims.UserID).Scan(&albumID)
	if err != nil {
		mw.JsonError(w, "submit failed: "+err.Error(), 500)
		return
	}
	for _, gid := range req.GenreIDs {
		db.DB.Exec("INSERT INTO album_genres (album_id,genre_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", albumID, gid)
	}
	for _, l := range req.Links {
		if l.URL != "" {
			db.DB.Exec("INSERT INTO album_links (album_id,service,url) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", albumID, l.Service, l.URL)
		}
	}
	mw.JsonResponse(w, map[string]interface{}{"id": albumID, "message": "Album submitted for moderation"}, 201)
}

func getArtist(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var a models.Artist
	err := db.DB.QueryRow(`SELECT id,name,country,city,formed_year,bio,image_url,artist_type,latitude,longitude,created_at FROM artists WHERE id=$1`, id).Scan(
		&a.ID, &a.Name, &a.Country, &a.City, &a.FormedYear, &a.Bio, &a.ImageURL, &a.ArtistType, &a.Latitude, &a.Longitude, &a.CreatedAt)
	if err != nil {
		mw.JsonError(w, "artist not found", 404)
		return
	}
	// Fetch band members if band
	if a.ArtistType == "band" {
		mrows, _ := db.DB.Query(`SELECT id,band_id,artist_id,name,instruments,year_from,year_to,is_current FROM band_members WHERE band_id=$1 ORDER BY is_current DESC,year_from ASC`, id)
		if mrows != nil {
			defer mrows.Close()
			for mrows.Next() {
				var m models.BandMember
				var aid sql.NullInt64
				if mrows.Scan(&m.ID, &m.BandID, &aid, &m.Name, &m.Instruments, &m.YearFrom, &m.YearTo, &m.IsCurrent) == nil {
					if aid.Valid {
						m.ArtistID = &aid.Int64
					}
					a.Members = append(a.Members, m)
				}
			}
		}
	}
	rows, _ := db.DB.Query(`SELECT `+albumCols+` FROM albums a JOIN artists ar ON a.artist_id=ar.id WHERE a.artist_id=$1 AND a.status='approved' ORDER BY a.release_date ASC NULLS LAST`, id)
	albums := make([]models.Album, 0)
	if rows != nil {
		defer rows.Close()
		for rows.Next() {
			al, err := scanAlbum(rows)
			if err == nil {
				al.Genres = getGenres(al.ID)
				albums = append(albums, al)
			}
		}
	}
	mw.JsonResponse(w, map[string]interface{}{"artist": a, "albums": albums}, 200)
}

func listArtists(w http.ResponseWriter, r *http.Request) {
	search := r.URL.Query().Get("q")
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	perPage := 30
	query := `SELECT id,name,country,city,formed_year,bio,image_url,artist_type,latitude,longitude,created_at FROM artists`
	countQ := `SELECT COUNT(*) FROM artists`
	var args []interface{}
	idx := 1
	if search != "" {
		c := " WHERE LOWER(name) LIKE $" + strconv.Itoa(idx)
		query += c
		countQ += c
		args = append(args, "%"+strings.ToLower(search)+"%")
		idx++
	}
	var total int
	db.DB.QueryRow(countQ, args...).Scan(&total)
	query += " ORDER BY name LIMIT $" + strconv.Itoa(idx) + " OFFSET $" + strconv.Itoa(idx+1)
	args = append(args, perPage, (page-1)*perPage)
	rows, err := db.DB.Query(query, args...)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	artists := make([]models.Artist, 0)
	for rows.Next() {
		var a models.Artist
		if rows.Scan(&a.ID, &a.Name, &a.Country, &a.City, &a.FormedYear, &a.Bio, &a.ImageURL, &a.ArtistType, &a.Latitude, &a.Longitude, &a.CreatedAt) == nil {
			artists = append(artists, a)
		}
	}
	mw.JsonResponse(w, models.PaginatedResponse{Data: artists, Total: total, Page: page, PerPage: perPage, TotalPages: int(math.Ceil(float64(total) / float64(perPage)))}, 200)
}

func submitArtist(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	var req models.SubmitArtistRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if req.Name == "" {
		mw.JsonError(w, "name required", 400)
		return
	}
	atype := req.ArtistType
	if atype == "" {
		atype = "artist"
	}
	var id int64
	db.DB.QueryRow(`INSERT INTO pending_artists (name,country,city,formed_year,bio,image_url,artist_type,latitude,longitude,submitted_by)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
		req.Name, req.Country, req.City, req.FormedYear, req.Bio, req.ImageURL, atype, req.Latitude, req.Longitude, claims.UserID).Scan(&id)
	mw.JsonResponse(w, map[string]interface{}{"id": id, "message": "Artist submitted for moderation"}, 201)
}

func listGenres(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query("SELECT id,name,slug,description FROM genres ORDER BY name")
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	gs := make([]models.Genre, 0)
	for rows.Next() {
		var g models.Genre
		if rows.Scan(&g.ID, &g.Name, &g.Slug, &g.Description) == nil {
			gs = append(gs, g)
		}
	}
	mw.JsonResponse(w, gs, 200)
}

func getGenre(w http.ResponseWriter, r *http.Request) {
	var g models.Genre
	if db.DB.QueryRow("SELECT id,name,slug,description FROM genres WHERE slug=$1", mux.Vars(r)["slug"]).Scan(&g.ID, &g.Name, &g.Slug, &g.Description) != nil {
		mw.JsonError(w, "not found", 404)
		return
	}
	mw.JsonResponse(w, g, 200)
}

func getLabel(w http.ResponseWriter, r *http.Request) {
	var l models.Label
	if db.DB.QueryRow(`SELECT id,name,slug,country,founded_year,bio,website,image_url,created_at FROM labels WHERE slug=$1`, mux.Vars(r)["slug"]).Scan(&l.ID, &l.Name, &l.Slug, &l.Country, &l.FoundedYear, &l.Bio, &l.Website, &l.ImageURL, &l.CreatedAt) != nil {
		mw.JsonError(w, "not found", 404)
		return
	}
	rows, _ := db.DB.Query(`SELECT `+albumCols+` FROM albums a JOIN artists ar ON a.artist_id=ar.id WHERE a.label_id=$1 AND a.status='approved' ORDER BY a.release_date DESC NULLS LAST`, l.ID)
	albums := make([]models.Album, 0)
	if rows != nil {
		defer rows.Close()
		for rows.Next() {
			al, err := scanAlbum(rows)
			if err == nil {
				al.Genres = getGenres(al.ID)
				albums = append(albums, al)
			}
		}
	}
	mw.JsonResponse(w, map[string]interface{}{"label": l, "albums": albums}, 200)
}

func listLabels(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(`SELECT id,name,slug,country,founded_year,bio,website,image_url,created_at FROM labels ORDER BY name`)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	ls := make([]models.Label, 0)
	for rows.Next() {
		var l models.Label
		if rows.Scan(&l.ID, &l.Name, &l.Slug, &l.Country, &l.FoundedYear, &l.Bio, &l.Website, &l.ImageURL, &l.CreatedAt) == nil {
			ls = append(ls, l)
		}
	}
	mw.JsonResponse(w, ls, 200)
}

func chartLanguages(w http.ResponseWriter, r *http.Request) {
	rows, _ := db.DB.Query(`SELECT DISTINCT language FROM albums WHERE status='approved' AND language!='' ORDER BY language`)
	if rows == nil {
		mw.JsonResponse(w, []string{}, 200)
		return
	}
	defer rows.Close()
	langs := make([]string, 0)
	for rows.Next() {
		var l string
		if rows.Scan(&l) == nil {
			langs = append(langs, l)
		}
	}
	mw.JsonResponse(w, langs, 200)
}

func chartYears(w http.ResponseWriter, r *http.Request) {
	rows, _ := db.DB.Query(`SELECT DISTINCT EXTRACT(YEAR FROM release_date)::INT FROM albums WHERE status='approved' AND release_date IS NOT NULL ORDER BY 1 DESC`)
	if rows == nil {
		mw.JsonResponse(w, []int{}, 200)
		return
	}
	defer rows.Close()
	years := make([]int, 0)
	for rows.Next() {
		var y int
		if rows.Scan(&y) == nil {
			years = append(years, y)
		}
	}
	mw.JsonResponse(w, years, 200)
}

func searchLabels(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query().Get("q")
	if q == "" {
		mw.JsonResponse(w, []models.Label{}, 200)
		return
	}
	rows, err := db.DB.Query(
		`SELECT id,name,slug,country,founded_year,bio,website,image_url,created_at FROM labels
		 WHERE LOWER(name) LIKE $1 ORDER BY name LIMIT 10`, "%"+strings.ToLower(q)+"%")
	if err != nil {
		mw.JsonResponse(w, []models.Label{}, 200)
		return
	}
	defer rows.Close()
	ls := make([]models.Label, 0)
	for rows.Next() {
		var l models.Label
		if rows.Scan(&l.ID, &l.Name, &l.Slug, &l.Country, &l.FoundedYear, &l.Bio, &l.Website, &l.ImageURL, &l.CreatedAt) == nil {
			ls = append(ls, l)
		}
	}
	mw.JsonResponse(w, ls, 200)
}

func submitLabel(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	var req models.SubmitLabelRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if req.Name == "" {
		mw.JsonError(w, "name required", 400)
		return
	}
	var id int64
	err := db.DB.QueryRow(
		`INSERT INTO pending_labels (name,country,founded_year,bio,website,image_url,submitted_by)
		 VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
		req.Name, req.Country, req.FoundedYear, req.Bio, req.Website, req.ImageURL, claims.UserID).Scan(&id)
	if err != nil {
		mw.JsonError(w, "submit failed", 500)
		return
	}
	mw.JsonResponse(w, map[string]interface{}{"id": id, "message": "Label submitted for moderation"}, 201)
}

func chartGenres(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(
		`SELECT g.slug, g.name, COUNT(ag.album_id) as cnt
		 FROM genres g JOIN album_genres ag ON g.id=ag.genre_id
		 JOIN albums a ON ag.album_id=a.id
		 WHERE a.status='approved'
		 GROUP BY g.slug, g.name ORDER BY cnt DESC`)
	if err != nil {
		mw.JsonResponse(w, []interface{}{}, 200)
		return
	}
	defer rows.Close()
	type GenreCount struct {
		Slug  string `json:"slug"`
		Name  string `json:"name"`
		Count int    `json:"count"`
	}
	gs := make([]GenreCount, 0)
	for rows.Next() {
		var g GenreCount
		if rows.Scan(&g.Slug, &g.Name, &g.Count) == nil {
			gs = append(gs, g)
		}
	}
	mw.JsonResponse(w, gs, 200)
}

func submitEdit(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	var req models.SubmitEditRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if req.EntityType == "" || req.EntityID == 0 {
		mw.JsonError(w, "entity_type and entity_id required", 400)
		return
	}
	if req.EntityType != "artist" && req.EntityType != "album" && req.EntityType != "label" {
		mw.JsonError(w, "entity_type must be artist, album, or label", 400)
		return
	}
	var id int64
	err := db.DB.QueryRow(
		`INSERT INTO pending_edits (entity_type,entity_id,edit_data,submitted_by,reason)
		 VALUES ($1,$2,$3,$4,$5) RETURNING id`,
		req.EntityType, req.EntityID, req.EditData, claims.UserID, req.Reason).Scan(&id)
	if err != nil {
		mw.JsonError(w, "submit failed: "+err.Error(), 500)
		return
	}
	mw.JsonResponse(w, map[string]interface{}{"id": id, "message": "Edit submitted for moderation"}, 201)
}

func submitGenre(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	var req models.SubmitGenreRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if req.Name == "" {
		mw.JsonError(w, "name required", 400)
		return
	}
	var id int64
	err := db.DB.QueryRow(
		`INSERT INTO pending_genres (name,description,submitted_by) VALUES ($1,$2,$3) RETURNING id`,
		req.Name, req.Description, claims.UserID).Scan(&id)
	if err != nil {
		mw.JsonError(w, "submit failed", 500)
		return
	}
	mw.JsonResponse(w, map[string]interface{}{"id": id, "message": "Genre submitted for moderation"}, 201)
}

func getBandMembers(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	rows, err := db.DB.Query(
		`SELECT id,band_id,artist_id,name,instruments,year_from,year_to,is_current
		 FROM band_members WHERE band_id=$1 ORDER BY is_current DESC, year_from ASC`, id)
	if err != nil {
		mw.JsonResponse(w, []models.BandMember{}, 200)
		return
	}
	defer rows.Close()
	members := make([]models.BandMember, 0)
	for rows.Next() {
		var m models.BandMember
		var aid sql.NullInt64
		if rows.Scan(&m.ID, &m.BandID, &aid, &m.Name, &m.Instruments, &m.YearFrom, &m.YearTo, &m.IsCurrent) == nil {
			if aid.Valid {
				m.ArtistID = &aid.Int64
			}
			members = append(members, m)
		}
	}
	mw.JsonResponse(w, members, 200)
}

func addBandMember(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	bandID, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var req models.BandMemberRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if req.Name == "" {
		mw.JsonError(w, "name required", 400)
		return
	}
	_ = claims // any authenticated user can suggest members (goes through edit queue in future)
	var id int64
	db.DB.QueryRow(
		`INSERT INTO band_members (band_id,name,instruments,year_from,year_to,is_current)
		 VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
		bandID, req.Name, req.Instruments, req.YearFrom, req.YearTo, req.IsCurrent).Scan(&id)
	mw.JsonResponse(w, map[string]interface{}{"id": id, "message": "Member added"}, 201)
}

func main() {
	auth.Init()
	db.Init()
	cache.Init()
	defer db.Close()
	defer cache.Close()
	r := mux.NewRouter()
	r.HandleFunc("/albums", listAlbums).Methods("GET", "OPTIONS")
	r.HandleFunc("/albums/{id:[0-9]+}", getAlbum).Methods("GET", "OPTIONS")
	r.HandleFunc("/albums", mw.AuthRequired(submitAlbum)).Methods("POST", "OPTIONS")
	r.HandleFunc("/artists", listArtists).Methods("GET", "OPTIONS")
	r.HandleFunc("/artists/{id:[0-9]+}", getArtist).Methods("GET", "OPTIONS")
	r.HandleFunc("/artists/submit", mw.AuthRequired(submitArtist)).Methods("POST", "OPTIONS")
	r.HandleFunc("/genres", listGenres).Methods("GET", "OPTIONS")
	r.HandleFunc("/genres/{slug}", getGenre).Methods("GET", "OPTIONS")
	r.HandleFunc("/labels", listLabels).Methods("GET", "OPTIONS")
	r.HandleFunc("/labels/search", searchLabels).Methods("GET", "OPTIONS")
	r.HandleFunc("/labels/submit", mw.AuthRequired(submitLabel)).Methods("POST", "OPTIONS")
	r.HandleFunc("/labels/{slug}", getLabel).Methods("GET", "OPTIONS")
	r.HandleFunc("/charts/languages", chartLanguages).Methods("GET", "OPTIONS")
	r.HandleFunc("/charts/years", chartYears).Methods("GET", "OPTIONS")
	r.HandleFunc("/charts/genres", chartGenres).Methods("GET", "OPTIONS")
	r.HandleFunc("/edits/submit", mw.AuthRequired(submitEdit)).Methods("POST", "OPTIONS")
	r.HandleFunc("/genres/submit", mw.AuthRequired(submitGenre)).Methods("POST", "OPTIONS")
	r.HandleFunc("/artists/{id:[0-9]+}/members", getBandMembers).Methods("GET", "OPTIONS")
	r.HandleFunc("/artists/{id:[0-9]+}/members", mw.AuthRequired(addBandMember)).Methods("POST", "OPTIONS")
	port := os.Getenv("PORT")
	if port == "" {
		port = "8082"
	}
	log.Printf("Catalog service on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mw.CORS(r)))
}
