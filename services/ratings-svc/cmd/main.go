package main

import (
	"encoding/json"
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"strconv"

	"github.com/gorilla/mux"

	"ratemusic/shared/auth"
	"ratemusic/shared/cache"
	"ratemusic/shared/db"
	mw "ratemusic/shared/middleware"
	"ratemusic/shared/models"
)

func rateAlbum(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	albumID, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var req models.RateAlbumRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		mw.JsonError(w, "invalid body", 400)
		return
	}
	if req.Score < 0.5 || req.Score > 5.0 || math.Mod(req.Score*2, 1) != 0 {
		mw.JsonError(w, "score must be 0.5-5.0 in 0.5 steps", 400)
		return
	}
	var status string
	if db.DB.QueryRow("SELECT status FROM albums WHERE id=$1", albumID).Scan(&status) != nil {
		mw.JsonError(w, "album not found", 404)
		return
	}
	if status != "approved" {
		mw.JsonError(w, "album unavailable", 400)
		return
	}
	db.DB.Exec(`INSERT INTO ratings (user_id,album_id,score,review) VALUES ($1,$2,$3,$4)
		ON CONFLICT (user_id,album_id) DO UPDATE SET score=$3,review=$4,updated_at=NOW()`,
		claims.UserID, albumID, req.Score, req.Review)
	db.DB.Exec(`UPDATE albums SET avg_rating=(SELECT COALESCE(AVG(score),0) FROM ratings WHERE album_id=$1),
		rating_count=(SELECT COUNT(*) FROM ratings WHERE album_id=$1),updated_at=NOW() WHERE id=$1`, albumID)
	cache.Del(fmt.Sprintf("album:%d", albumID))
	mw.JsonResponse(w, map[string]string{"message": "Rating saved"}, 200)
}

func getAlbumRatings(w http.ResponseWriter, r *http.Request) {
	albumID, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	perPage := 20
	offset := (page - 1) * perPage
	var total int
	db.DB.QueryRow("SELECT COUNT(*) FROM ratings WHERE album_id=$1", albumID).Scan(&total)
	rows, err := db.DB.Query(
		`SELECT r.id,r.user_id,u.username,r.album_id,r.score,r.review,r.created_at,r.updated_at
		 FROM ratings r JOIN users u ON r.user_id=u.id WHERE r.album_id=$1
		 ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`, albumID, perPage, offset)
	if err != nil {
		mw.JsonError(w, "failed", 500)
		return
	}
	defer rows.Close()
	ratings := make([]models.Rating, 0)
	for rows.Next() {
		var rt models.Rating
		if rows.Scan(&rt.ID, &rt.UserID, &rt.Username, &rt.AlbumID, &rt.Score, &rt.Review, &rt.CreatedAt, &rt.UpdatedAt) == nil {
			ratings = append(ratings, rt)
		}
	}
	mw.JsonResponse(w, models.PaginatedResponse{Data: ratings, Total: total, Page: page, PerPage: perPage, TotalPages: int(math.Ceil(float64(total) / float64(perPage)))}, 200)
}

func getMyRating(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	albumID, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	var rt models.Rating
	err := db.DB.QueryRow(`SELECT id,user_id,album_id,score,review,created_at,updated_at FROM ratings WHERE user_id=$1 AND album_id=$2`, claims.UserID, albumID).Scan(
		&rt.ID, &rt.UserID, &rt.AlbumID, &rt.Score, &rt.Review, &rt.CreatedAt, &rt.UpdatedAt)
	if err != nil {
		mw.JsonResponse(w, nil, 200)
		return
	}
	mw.JsonResponse(w, rt, 200)
}

func deleteRating(w http.ResponseWriter, r *http.Request) {
	claims := mw.GetUser(r)
	albumID, _ := strconv.ParseInt(mux.Vars(r)["id"], 10, 64)
	db.DB.Exec("DELETE FROM ratings WHERE user_id=$1 AND album_id=$2", claims.UserID, albumID)
	db.DB.Exec(`UPDATE albums SET avg_rating=COALESCE((SELECT AVG(score) FROM ratings WHERE album_id=$1),0),
		rating_count=(SELECT COUNT(*) FROM ratings WHERE album_id=$1),updated_at=NOW() WHERE id=$1`, albumID)
	cache.Del(fmt.Sprintf("album:%d", albumID))
	mw.JsonResponse(w, map[string]string{"message": "Rating deleted"}, 200)
}

func main() {
	auth.Init()
	db.Init()
	cache.Init()
	defer db.Close()
	defer cache.Close()
	r := mux.NewRouter()
	r.HandleFunc("/albums/{id:[0-9]+}/ratings", getAlbumRatings).Methods("GET", "OPTIONS")
	r.HandleFunc("/albums/{id:[0-9]+}/rate", mw.AuthRequired(rateAlbum)).Methods("POST", "OPTIONS")
	r.HandleFunc("/albums/{id:[0-9]+}/my-rating", mw.AuthRequired(getMyRating)).Methods("GET", "OPTIONS")
	r.HandleFunc("/albums/{id:[0-9]+}/rate", mw.AuthRequired(deleteRating)).Methods("DELETE", "OPTIONS")
	port := os.Getenv("PORT")
	if port == "" {
		port = "8083"
	}
	log.Printf("Ratings service on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mw.CORS(r)))
}
