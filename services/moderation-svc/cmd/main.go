package main

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"

	"github.com/gorilla/mux"

	"ratemusic/shared/auth"
	"ratemusic/shared/db"
	mw "ratemusic/shared/middleware"
	"ratemusic/shared/models"
)

func listPendingAlbums(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(
		`SELECT a.id,a.title,a.artist_id,ar.name,a.type,a.release_date,a.cover_url,a.description,
		 a.label,a.label_id,a.language,a.avg_rating,a.rating_count,a.status,a.submitted_by,a.created_at,a.updated_at
		 FROM albums a JOIN artists ar ON a.artist_id=ar.id WHERE a.status='pending' ORDER BY a.created_at ASC`)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	albums := make([]models.Album, 0)
	for rows.Next() {
		var a models.Album
		var rd sql.NullTime
		var lid sql.NullInt64
		if rows.Scan(&a.ID, &a.Title, &a.ArtistID, &a.ArtistName, &a.Type, &rd, &a.CoverURL, &a.Description,
			&a.Label, &lid, &a.Language, &a.AvgRating, &a.RatingCount, &a.Status, &a.SubmittedBy, &a.CreatedAt, &a.UpdatedAt) == nil {
			if rd.Valid {
				a.ReleaseDate = rd.Time.Format("2006-01-02")
			}
			if lid.Valid {
				a.LabelID = &lid.Int64
			}
			albums = append(albums, a)
		}
	}
	mw.JsonResponse(w, albums, 200)
}

func moderateAlbum(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var action models.ModerationAction
	if json.NewDecoder(r.Body).Decode(&action) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if action.Status != models.StatusApproved && action.Status != models.StatusRejected {
		mw.JsonError(w, "invalid status", 400)
		return
	}
	res, _ := db.DB.Exec(`UPDATE albums SET status=$1,reviewed_by=$2,updated_at=NOW() WHERE id=$3 AND status='pending'`, action.Status, claims.UserID, id)
	if n, _ := res.RowsAffected(); n == 0 {
		mw.JsonError(w, "not found or already moderated", 404)
		return
	}
	mw.JsonResponse(w, map[string]string{"message": "Album " + string(action.Status)}, 200)
}

func listPendingArtists(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(`SELECT id,name,country,city,formed_year,bio,image_url,artist_type,latitude,longitude,status,submitted_by,created_at
		FROM pending_artists WHERE status='pending' ORDER BY created_at ASC`)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	items := make([]models.PendingArtist, 0)
	for rows.Next() {
		var a models.PendingArtist
		if rows.Scan(&a.ID, &a.Name, &a.Country, &a.City, &a.FormedYear, &a.Bio, &a.ImageURL, &a.ArtistType, &a.Latitude, &a.Longitude, &a.Status, &a.SubmittedBy, &a.CreatedAt) == nil {
			items = append(items, a)
		}
	}
	mw.JsonResponse(w, items, 200)
}

func moderateArtist(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var action models.ModerationAction
	if json.NewDecoder(r.Body).Decode(&action) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if action.Status != models.StatusApproved && action.Status != models.StatusRejected {
		mw.JsonError(w, "invalid status", 400)
		return
	}
	if action.Status == models.StatusApproved {
		var pa models.PendingArtist
		if db.DB.QueryRow(`SELECT id,name,country,city,formed_year,bio,image_url,artist_type,latitude,longitude FROM pending_artists WHERE id=$1 AND status='pending'`, id).Scan(
			&pa.ID, &pa.Name, &pa.Country, &pa.City, &pa.FormedYear, &pa.Bio, &pa.ImageURL, &pa.ArtistType, &pa.Latitude, &pa.Longitude) != nil {
			mw.JsonError(w, "not found", 404)
			return
		}
		db.DB.Exec(`INSERT INTO artists (name,country,city,formed_year,bio,image_url,artist_type,latitude,longitude) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
			pa.Name, pa.Country, pa.City, pa.FormedYear, pa.Bio, pa.ImageURL, pa.ArtistType, pa.Latitude, pa.Longitude)
	}
	db.DB.Exec(`UPDATE pending_artists SET status=$1,reviewed_by=$2 WHERE id=$3`, action.Status, claims.UserID, id)
	mw.JsonResponse(w, map[string]string{"message": "Artist " + string(action.Status)}, 200)
}

func listPendingGenres(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(`SELECT id,name,description,status,submitted_by,created_at FROM pending_genres WHERE status='pending' ORDER BY created_at ASC`)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	items := make([]models.PendingGenre, 0)
	for rows.Next() {
		var g models.PendingGenre
		if rows.Scan(&g.ID, &g.Name, &g.Description, &g.Status, &g.SubmittedBy, &g.CreatedAt) == nil {
			items = append(items, g)
		}
	}
	mw.JsonResponse(w, items, 200)
}

func moderateGenre(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var action models.ModerationAction
	if json.NewDecoder(r.Body).Decode(&action) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if action.Status != models.StatusApproved && action.Status != models.StatusRejected {
		mw.JsonError(w, "invalid status", 400)
		return
	}
	if action.Status == models.StatusApproved {
		var pg models.PendingGenre
		if db.DB.QueryRow(`SELECT id,name,description FROM pending_genres WHERE id=$1 AND status='pending'`, id).Scan(&pg.ID, &pg.Name, &pg.Description) != nil {
			mw.JsonError(w, "not found", 404)
			return
		}
		slug := strings.ToLower(strings.ReplaceAll(strings.TrimSpace(pg.Name), " ", "-"))
		db.DB.Exec(`INSERT INTO genres (name,slug,description) VALUES ($1,$2,$3) ON CONFLICT (slug) DO NOTHING`, pg.Name, slug, pg.Description)
	}
	db.DB.Exec(`UPDATE pending_genres SET status=$1,reviewed_by=$2 WHERE id=$3`, action.Status, claims.UserID, id)
	mw.JsonResponse(w, map[string]string{"message": "Genre " + string(action.Status)}, 200)
}

func listPendingLabels(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(`SELECT id,name,country,founded_year,bio,website,image_url,status,submitted_by,created_at
		FROM pending_labels WHERE status='pending' ORDER BY created_at ASC`)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	items := make([]models.PendingLabel, 0)
	for rows.Next() {
		var l models.PendingLabel
		if rows.Scan(&l.ID, &l.Name, &l.Country, &l.FoundedYear, &l.Bio, &l.Website, &l.ImageURL, &l.Status, &l.SubmittedBy, &l.CreatedAt) == nil {
			items = append(items, l)
		}
	}
	mw.JsonResponse(w, items, 200)
}

func moderateLabel(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var action models.ModerationAction
	if json.NewDecoder(r.Body).Decode(&action) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if action.Status != models.StatusApproved && action.Status != models.StatusRejected {
		mw.JsonError(w, "invalid status", 400)
		return
	}
	if action.Status == models.StatusApproved {
		var pl models.PendingLabel
		if db.DB.QueryRow(`SELECT id,name,country,founded_year,bio,website,image_url FROM pending_labels WHERE id=$1 AND status='pending'`, id).Scan(
			&pl.ID, &pl.Name, &pl.Country, &pl.FoundedYear, &pl.Bio, &pl.Website, &pl.ImageURL) != nil {
			mw.JsonError(w, "not found", 404)
			return
		}
		slug := strings.ToLower(strings.ReplaceAll(strings.TrimSpace(pl.Name), " ", "-"))
		db.DB.Exec(`INSERT INTO labels (name,slug,country,founded_year,bio,website,image_url) VALUES ($1,$2,$3,$4,$5,$6,$7)
			ON CONFLICT (slug) DO NOTHING`,
			pl.Name, slug, pl.Country, pl.FoundedYear, pl.Bio, pl.Website, pl.ImageURL)
	}
	db.DB.Exec(`UPDATE pending_labels SET status=$1,reviewed_by=$2 WHERE id=$3`, action.Status, claims.UserID, id)
	mw.JsonResponse(w, map[string]string{"message": "Label " + string(action.Status)}, 200)
}

func listPendingEdits(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(
		`SELECT pe.id,pe.entity_type,pe.entity_id,pe.edit_data,pe.status,pe.submitted_by,pe.reason,pe.created_at,u.username
		 FROM pending_edits pe JOIN users u ON pe.submitted_by=u.id
		 WHERE pe.status='pending' ORDER BY pe.created_at ASC`)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	type EditWithUser struct {
		models.PendingEdit
		Username string `json:"username"`
	}
	items := make([]EditWithUser, 0)
	for rows.Next() {
		var e EditWithUser
		if rows.Scan(&e.ID, &e.EntityType, &e.EntityID, &e.EditData, &e.Status, &e.SubmittedBy, &e.Reason, &e.CreatedAt, &e.Username) == nil {
			items = append(items, e)
		}
	}
	mw.JsonResponse(w, items, 200)
}

func moderateEdit(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	id, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var action models.ModerationAction
	if json.NewDecoder(r.Body).Decode(&action) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if action.Status != models.StatusApproved && action.Status != models.StatusRejected {
		mw.JsonError(w, "invalid status", 400)
		return
	}

	if action.Status == models.StatusApproved {
		var pe models.PendingEdit
		if db.DB.QueryRow(`SELECT id,entity_type,entity_id,edit_data FROM pending_edits WHERE id=$1 AND status='pending'`, id).Scan(
			&pe.ID, &pe.EntityType, &pe.EntityID, &pe.EditData) != nil {
			mw.JsonError(w, "not found", 404)
			return
		}

		// Parse edit_data and apply changes
		var data map[string]interface{}
		if json.Unmarshal(pe.EditData, &data) != nil {
			mw.JsonError(w, "invalid edit data", 500)
			return
		}

		// Build dynamic UPDATE
		var sets []string
		var args []interface{}
		idx := 1
		for k, v := range data {
			sets = append(sets, k+"=$"+strconv.Itoa(idx))
			args = append(args, v)
			idx++
		}
		if len(sets) > 0 {
			table := ""
			switch pe.EntityType {
			case "artist":
				table = "artists"
			case "album":
				table = "albums"
			case "label":
				table = "labels"
			}
			if table != "" {
				query := "UPDATE " + table + " SET " + strings.Join(sets, ",")
				if table == "albums" {
					query += ",updated_at=NOW()"
				}
				query += " WHERE id=$" + strconv.Itoa(idx)
				args = append(args, pe.EntityID)
				db.DB.Exec(query, args...)
			}
		}
	}

	db.DB.Exec(`UPDATE pending_edits SET status=$1,reviewed_by=$2 WHERE id=$3`, action.Status, claims.UserID, id)
	mw.JsonResponse(w, map[string]string{"message": "Edit " + string(action.Status)}, 200)
}

func main() {
	auth.Init()
	db.Init()
	defer db.Close()
	r := mux.NewRouter()
	r.HandleFunc("/moderation/pending", mw.ModeratorRequired(listPendingAlbums)).Methods("GET", "OPTIONS")
	r.HandleFunc("/moderation/albums/{id:[0-9]+}", mw.ModeratorRequired(moderateAlbum)).Methods("PATCH", "OPTIONS")
	r.HandleFunc("/moderation/pending-artists", mw.ModeratorRequired(listPendingArtists)).Methods("GET", "OPTIONS")
	r.HandleFunc("/moderation/artists/{id:[0-9]+}", mw.ModeratorRequired(moderateArtist)).Methods("PATCH", "OPTIONS")
	r.HandleFunc("/moderation/pending-labels", mw.ModeratorRequired(listPendingLabels)).Methods("GET", "OPTIONS")
	r.HandleFunc("/moderation/labels/{id:[0-9]+}", mw.ModeratorRequired(moderateLabel)).Methods("PATCH", "OPTIONS")
	r.HandleFunc("/moderation/pending-edits", mw.ModeratorRequired(listPendingEdits)).Methods("GET", "OPTIONS")
	r.HandleFunc("/moderation/edits/{id:[0-9]+}", mw.ModeratorRequired(moderateEdit)).Methods("PATCH", "OPTIONS")
	r.HandleFunc("/moderation/pending-genres", mw.ModeratorRequired(listPendingGenres)).Methods("GET", "OPTIONS")
	r.HandleFunc("/moderation/genres/{id:[0-9]+}", mw.ModeratorRequired(moderateGenre)).Methods("PATCH", "OPTIONS")
	port := os.Getenv("PORT")
	if port == "" {
		port = "8084"
	}
	log.Printf("Moderation service on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mw.CORS(r)))
}
