package main

import (
	"database/sql"
	"encoding/json"
	"log"
	"math"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/gorilla/mux"
	"golang.org/x/crypto/bcrypt"

	"ratemusic/shared/auth"
	"ratemusic/shared/cache"
	"ratemusic/shared/db"
	mw "ratemusic/shared/middleware"
	"ratemusic/shared/models"
)

const userCols = `id,username,email,role,display_name,avatar_url,bio,location,website,
	link_twitter,link_lastfm,link_bandcamp,link_rym,link_discord,link_mastodon,
	favorite_genres,created_at,updated_at`

func scanUser(row interface{ Scan(...interface{}) error }) (models.User, error) {
	var u models.User
	err := row.Scan(&u.ID, &u.Username, &u.Email, &u.Role, &u.DisplayName,
		&u.AvatarURL, &u.Bio, &u.Location, &u.Website,
		&u.LinkTwitter, &u.LinkLastfm, &u.LinkBandcamp, &u.LinkRYM,
		&u.LinkDiscord, &u.LinkMastodon, &u.FavoriteGenres,
		&u.CreatedAt, &u.UpdatedAt)
	return u, err
}

func register(w http.ResponseWriter, r *http.Request) {
	var req models.RegisterRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	req.Username = strings.TrimSpace(req.Username)
	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	if len(req.Username) < 3 || len(req.Username) > 50 {
		mw.JsonError(w, "username must be 3-50 chars", 400)
		return
	}
	if !strings.Contains(req.Email, "@") {
		mw.JsonError(w, "invalid email", 400)
		return
	}
	if len(req.Password) < 6 {
		mw.JsonError(w, "password must be 6+ chars", 400)
		return
	}
	hash, _ := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	user, err := scanUser(db.DB.QueryRow(
		`INSERT INTO users (username,email,password_hash,role,created_at,updated_at) VALUES ($1,$2,$3,'user',$4,$4) RETURNING `+userCols,
		req.Username, req.Email, string(hash), time.Now()))
	if err != nil {
		if strings.Contains(err.Error(), "unique") {
			mw.JsonError(w, "username or email exists", 409)
			return
		}
		mw.JsonError(w, "failed to create user", 500)
		return
	}
	token, _ := auth.GenerateToken(&user)
	mw.JsonResponse(w, models.AuthResponse{Token: token, User: user}, 201)
}

func login(w http.ResponseWriter, r *http.Request) {
	var req models.LoginRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	var pwHash string
	var u models.User
	err := db.DB.QueryRow(`SELECT password_hash,`+userCols+` FROM users WHERE email=$1`, req.Email).Scan(
		&pwHash, &u.ID, &u.Username, &u.Email, &u.Role, &u.DisplayName,
		&u.AvatarURL, &u.Bio, &u.Location, &u.Website,
		&u.LinkTwitter, &u.LinkLastfm, &u.LinkBandcamp, &u.LinkRYM,
		&u.LinkDiscord, &u.LinkMastodon, &u.FavoriteGenres, &u.CreatedAt, &u.UpdatedAt)
	if err == sql.ErrNoRows {
		mw.JsonError(w, "invalid email or password", 401)
		return
	}
	if err != nil {
		mw.JsonError(w, "internal error", 500)
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(pwHash), []byte(req.Password)) != nil {
		mw.JsonError(w, "invalid email or password", 401)
		return
	}
	token, _ := auth.GenerateToken(&u)
	mw.JsonResponse(w, models.AuthResponse{Token: token, User: u}, 200)
}

func getMe(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	user, err := scanUser(db.DB.QueryRow(`SELECT `+userCols+` FROM users WHERE id=$1`, claims.UserID))
	if err != nil {
		mw.JsonError(w, "not found", 404)
		return
	}
	mw.JsonResponse(w, user, 200)
}

func updateProfile(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	var req models.UpdateProfileRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	user, err := scanUser(db.DB.QueryRow(
		`UPDATE users SET display_name=$1,bio=$2,avatar_url=$3,location=$4,website=$5,
		 link_twitter=$6,link_lastfm=$7,link_bandcamp=$8,link_rym=$9,link_discord=$10,
		 link_mastodon=$11,favorite_genres=$12,updated_at=NOW() WHERE id=$13 RETURNING `+userCols,
		req.DisplayName, req.Bio, req.AvatarURL, req.Location, req.Website,
		req.LinkTwitter, req.LinkLastfm, req.LinkBandcamp, req.LinkRYM,
		req.LinkDiscord, req.LinkMastodon, req.FavoriteGenres, claims.UserID))
	if err != nil {
		mw.JsonError(w, "update failed", 500)
		return
	}
	cache.Del("user:" + user.Username)
	mw.JsonResponse(w, user, 200)
}

func getUserProfile(w http.ResponseWriter, r *http.Request) {
	username := mux.Vars(r)["username"]

	// Try cache
	var cached map[string]interface{}
	if cache.Get("user:"+username, &cached) {
		mw.JsonResponse(w, cached, 200)
		return
	}

	user, err := scanUser(db.DB.QueryRow(`SELECT `+userCols+` FROM users WHERE username=$1`, username))
	if err != nil {
		mw.JsonError(w, "user not found", 404)
		return
	}

	rows, _ := db.DB.Query(
		`SELECT r.id,r.user_id,r.album_id,a.title,ar.name,a.cover_url,r.score,r.review,r.created_at,r.updated_at
		 FROM ratings r JOIN albums a ON r.album_id=a.id JOIN artists ar ON a.artist_id=ar.id
		 WHERE r.user_id=$1 ORDER BY r.created_at DESC LIMIT 50`, user.ID)
	ratings := make([]models.Rating, 0)
	if rows != nil {
		defer rows.Close()
		for rows.Next() {
			var rt models.Rating
			if rows.Scan(&rt.ID, &rt.UserID, &rt.AlbumID, &rt.AlbumTitle, &rt.ArtistName, &rt.CoverURL, &rt.Score, &rt.Review, &rt.CreatedAt, &rt.UpdatedAt) == nil {
				ratings = append(ratings, rt)
			}
		}
	}
	var avg float64
	var total int
	db.DB.QueryRow(`SELECT COALESCE(AVG(score),0),COUNT(*) FROM ratings WHERE user_id=$1`, user.ID).Scan(&avg, &total)

	result := map[string]interface{}{"user": user, "ratings": ratings, "avg_rating": avg, "total_ratings": total}
	cache.Set("user:"+username, result, 60*time.Second)
	mw.JsonResponse(w, result, 200)
}

func adminListUsers(w http.ResponseWriter, r *http.Request) {
	search := r.URL.Query().Get("q")
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	perPage := 30
	query := `SELECT ` + userCols + ` FROM users`
	countQ := `SELECT COUNT(*) FROM users`
	var args []interface{}
	argIdx := 1
	if search != "" {
		c := " WHERE LOWER(username) LIKE $" + strconv.Itoa(argIdx) + " OR LOWER(email) LIKE $" + strconv.Itoa(argIdx)
		query += c
		countQ += c
		args = append(args, "%"+strings.ToLower(search)+"%")
		argIdx++
	}
	var total int
	db.DB.QueryRow(countQ, args...).Scan(&total)
	query += " ORDER BY created_at DESC LIMIT $" + strconv.Itoa(argIdx) + " OFFSET $" + strconv.Itoa(argIdx+1)
	args = append(args, perPage, (page-1)*perPage)
	rows, err := db.DB.Query(query, args...)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	users := make([]models.User, 0)
	for rows.Next() {
		u, err := scanUser(rows)
		if err == nil {
			users = append(users, u)
		}
	}
	mw.JsonResponse(w, models.PaginatedResponse{Data: users, Total: total, Page: page, PerPage: perPage, TotalPages: int(math.Ceil(float64(total) / float64(perPage)))}, 200)
}

func setUserRole(w http.ResponseWriter, r *http.Request) {
	uid, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var body struct {
		Role models.Role `json:"role"`
	}
	if json.NewDecoder(r.Body).Decode(&body) != nil {
		mw.JsonError(w, "invalid", 400)
		return
	}
	if body.Role != models.RoleUser && body.Role != models.RoleModerator && body.Role != models.RoleAdmin {
		mw.JsonError(w, "invalid role", 400)
		return
	}
	db.DB.Exec("UPDATE users SET role=$1,updated_at=NOW() WHERE id=$2", body.Role, uid)
	mw.JsonResponse(w, map[string]string{"message": "Role updated"}, 200)
}

func getUserArtistMap(w http.ResponseWriter, r *http.Request) {
	username := mux.Vars(r)["username"]
	var uid int64
	if db.DB.QueryRow("SELECT id FROM users WHERE username=$1", username).Scan(&uid) != nil {
		mw.JsonError(w, "not found", 404)
		return
	}
	rows, err := db.DB.Query(
		`SELECT DISTINCT ar.id,ar.name,ar.country,ar.city,ar.latitude,ar.longitude,
		 COALESCE(AVG(r.score),0),COUNT(r.id)
		 FROM ratings r JOIN albums a ON r.album_id=a.id JOIN artists ar ON a.artist_id=ar.id
		 WHERE r.user_id=$1 AND ar.latitude!=0 AND ar.longitude!=0
		 GROUP BY ar.id,ar.name,ar.country,ar.city,ar.latitude,ar.longitude`, uid)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	type P struct {
		ID         int64   `json:"id"`
		Name       string  `json:"name"`
		Country    string  `json:"country"`
		City       string  `json:"city"`
		Lat        float64 `json:"lat"`
		Lng        float64 `json:"lng"`
		AvgScore   float64 `json:"avg_score"`
		NumRatings int     `json:"num_ratings"`
	}
	pts := make([]P, 0)
	for rows.Next() {
		var p P
		if rows.Scan(&p.ID, &p.Name, &p.Country, &p.City, &p.Lat, &p.Lng, &p.AvgScore, &p.NumRatings) == nil {
			pts = append(pts, p)
		}
	}
	mw.JsonResponse(w, pts, 200)
}

func main() {
	auth.Init()
	db.Init()
	cache.Init()
	defer db.Close()
	defer cache.Close()
	r := mux.NewRouter()
	r.HandleFunc("/auth/register", register).Methods("POST", "OPTIONS")
	r.HandleFunc("/auth/login", login).Methods("POST", "OPTIONS")
	r.HandleFunc("/auth/me", mw.AuthRequired(getMe)).Methods("GET", "OPTIONS")
	r.HandleFunc("/auth/profile", mw.AuthRequired(updateProfile)).Methods("PUT", "OPTIONS")
	r.HandleFunc("/users/{username}", getUserProfile).Methods("GET", "OPTIONS")
	r.HandleFunc("/users/{username}/artist-map", getUserArtistMap).Methods("GET", "OPTIONS")
	r.HandleFunc("/admin/users", mw.AdminRequired(adminListUsers)).Methods("GET", "OPTIONS")
	r.HandleFunc("/admin/users/{id:[0-9]+}/role", mw.AdminRequired(setUserRole)).Methods("PATCH", "OPTIONS")
	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}
	log.Printf("Auth service on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mw.CORS(r)))
}
