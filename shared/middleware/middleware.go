package middleware

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"ratemusic/shared/auth"
	"ratemusic/shared/models"
)

type contextKey string

const UserContextKey contextKey = "user"

func CORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type,Authorization")
		w.Header().Set("Access-Control-Max-Age", "86400")
		if r.Method == "OPTIONS" {
			w.WriteHeader(200)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func AuthRequired(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		header := r.Header.Get("Authorization")
		if header == "" {
			JsonError(w, "authorization required", 401)
			return
		}
		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			JsonError(w, "invalid authorization", 401)
			return
		}
		claims, err := auth.ValidateToken(parts[1])
		if err != nil {
			JsonError(w, "invalid or expired token", 401)
			return
		}
		ctx := context.WithValue(r.Context(), UserContextKey, claims)
		next.ServeHTTP(w, r.WithContext(ctx))
	}
}

func ModeratorRequired(next http.HandlerFunc) http.HandlerFunc {
	return AuthRequired(func(w http.ResponseWriter, r *http.Request) {
		claims := GetUser(r)
		if claims.Role != models.RoleModerator && claims.Role != models.RoleAdmin {
			JsonError(w, "moderator access required", 403)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func AdminRequired(next http.HandlerFunc) http.HandlerFunc {
	return AuthRequired(func(w http.ResponseWriter, r *http.Request) {
		claims := GetUser(r)
		if claims.Role != models.RoleAdmin {
			JsonError(w, "admin access required", 403)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func GetUser(r *http.Request) *auth.Claims {
	claims, _ := r.Context().Value(UserContextKey).(*auth.Claims)
	return claims
}

func JsonResponse(w http.ResponseWriter, data interface{}, status int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}

func JsonError(w http.ResponseWriter, msg string, status int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": msg})
}
