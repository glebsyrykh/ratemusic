package models

import (
	"encoding/json"
	"time"
)

type Role string

const (
	RoleUser      Role = "user"
	RoleModerator Role = "moderator"
	RoleAdmin     Role = "admin"
)

type AlbumType string

const (
	AlbumTypeStudio      AlbumType = "studio"
	AlbumTypeLive        AlbumType = "live"
	AlbumTypeEP          AlbumType = "ep"
	AlbumTypeSingle      AlbumType = "single"
	AlbumTypeMixtape     AlbumType = "mixtape"
	AlbumTypeBootleg     AlbumType = "bootleg"
	AlbumTypeCompilation AlbumType = "compilation"
)

type SubmissionStatus string

const (
	StatusPending  SubmissionStatus = "pending"
	StatusApproved SubmissionStatus = "approved"
	StatusRejected SubmissionStatus = "rejected"
)

type User struct {
	ID             int64     `json:"id"`
	Username       string    `json:"username"`
	Email          string    `json:"email"`
	Password       string    `json:"-"`
	Role           Role      `json:"role"`
	DisplayName    string    `json:"display_name,omitempty"`
	AvatarURL      string    `json:"avatar_url,omitempty"`
	Bio            string    `json:"bio,omitempty"`
	Location       string    `json:"location,omitempty"`
	Website        string    `json:"website,omitempty"`
	LinkTwitter    string    `json:"link_twitter,omitempty"`
	LinkLastfm     string    `json:"link_lastfm,omitempty"`
	LinkBandcamp   string    `json:"link_bandcamp,omitempty"`
	LinkRYM        string    `json:"link_rym,omitempty"`
	LinkDiscord    string    `json:"link_discord,omitempty"`
	LinkMastodon   string    `json:"link_mastodon,omitempty"`
	FavoriteGenres string    `json:"favorite_genres,omitempty"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type Artist struct {
	ID         int64        `json:"id"`
	Name       string       `json:"name"`
	Country    string       `json:"country,omitempty"`
	City       string       `json:"city,omitempty"`
	FormedYear int          `json:"formed_year,omitempty"`
	Bio        string       `json:"bio,omitempty"`
	ImageURL   string       `json:"image_url,omitempty"`
	ArtistType string       `json:"artist_type,omitempty"`
	Latitude   float64      `json:"latitude,omitempty"`
	Longitude  float64      `json:"longitude,omitempty"`
	Members    []BandMember `json:"members,omitempty"`
	CreatedAt  time.Time    `json:"created_at"`
}

type BandMember struct {
	ID          int64  `json:"id"`
	BandID      int64  `json:"band_id"`
	ArtistID    *int64 `json:"artist_id,omitempty"`
	Name        string `json:"name"`
	Instruments string `json:"instruments,omitempty"`
	YearFrom    int    `json:"year_from,omitempty"`
	YearTo      int    `json:"year_to,omitempty"`
	IsCurrent   bool   `json:"is_current"`
}

type PendingArtist struct {
	ID          int64            `json:"id"`
	Name        string           `json:"name"`
	Country     string           `json:"country,omitempty"`
	City        string           `json:"city,omitempty"`
	FormedYear  int              `json:"formed_year,omitempty"`
	Bio         string           `json:"bio,omitempty"`
	ImageURL    string           `json:"image_url,omitempty"`
	ArtistType  string           `json:"artist_type,omitempty"`
	Latitude    float64          `json:"latitude,omitempty"`
	Longitude   float64          `json:"longitude,omitempty"`
	Status      SubmissionStatus `json:"status"`
	SubmittedBy int64            `json:"submitted_by"`
	ReviewedBy  *int64           `json:"reviewed_by,omitempty"`
	CreatedAt   time.Time        `json:"created_at"`
}

type PendingGenre struct {
	ID          int64            `json:"id"`
	Name        string           `json:"name"`
	Description string           `json:"description,omitempty"`
	Status      SubmissionStatus `json:"status"`
	SubmittedBy int64            `json:"submitted_by"`
	ReviewedBy  *int64           `json:"reviewed_by,omitempty"`
	CreatedAt   time.Time        `json:"created_at"`
}

type Genre struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	Slug        string `json:"slug"`
	Description string `json:"description,omitempty"`
}

type Label struct {
	ID          int64     `json:"id"`
	Name        string    `json:"name"`
	Slug        string    `json:"slug"`
	Country     string    `json:"country,omitempty"`
	FoundedYear int       `json:"founded_year,omitempty"`
	Bio         string    `json:"bio,omitempty"`
	Website     string    `json:"website,omitempty"`
	ImageURL    string    `json:"image_url,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
}

type PendingLabel struct {
	ID          int64            `json:"id"`
	Name        string           `json:"name"`
	Country     string           `json:"country,omitempty"`
	FoundedYear int              `json:"founded_year,omitempty"`
	Bio         string           `json:"bio,omitempty"`
	Website     string           `json:"website,omitempty"`
	ImageURL    string           `json:"image_url,omitempty"`
	Status      SubmissionStatus `json:"status"`
	SubmittedBy int64            `json:"submitted_by"`
	ReviewedBy  *int64           `json:"reviewed_by,omitempty"`
	CreatedAt   time.Time        `json:"created_at"`
}

type AlbumLink struct {
	ID      int64  `json:"id"`
	AlbumID int64  `json:"album_id"`
	Service string `json:"service"`
	URL     string `json:"url"`
}

type Album struct {
	ID          int64            `json:"id"`
	Title       string           `json:"title"`
	ArtistID    int64            `json:"artist_id"`
	ArtistName  string           `json:"artist_name,omitempty"`
	Type        AlbumType        `json:"type"`
	ReleaseDate string           `json:"release_date"`
	CoverURL    string           `json:"cover_url,omitempty"`
	Description string           `json:"description,omitempty"`
	Label       string           `json:"label,omitempty"`
	LabelID     *int64           `json:"label_id,omitempty"`
	LabelName   string           `json:"label_name,omitempty"`
	Language    string           `json:"language,omitempty"`
	AvgRating   float64          `json:"avg_rating"`
	RatingCount int              `json:"rating_count"`
	Status      SubmissionStatus `json:"status"`
	SubmittedBy int64            `json:"submitted_by"`
	ReviewedBy  *int64           `json:"reviewed_by,omitempty"`
	Genres      []Genre          `json:"genres,omitempty"`
	Links       []AlbumLink      `json:"links,omitempty"`
	CreatedAt   time.Time        `json:"created_at"`
	UpdatedAt   time.Time        `json:"updated_at"`
}

type Rating struct {
	ID         int64     `json:"id"`
	UserID     int64     `json:"user_id"`
	Username   string    `json:"username,omitempty"`
	AlbumID    int64     `json:"album_id"`
	AlbumTitle string    `json:"album_title,omitempty"`
	ArtistName string    `json:"artist_name,omitempty"`
	CoverURL   string    `json:"cover_url,omitempty"`
	Score      float64   `json:"score"`
	Review     string    `json:"review,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

// Request types
type RegisterRequest struct {
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type UpdateProfileRequest struct {
	DisplayName    string `json:"display_name"`
	Bio            string `json:"bio"`
	AvatarURL      string `json:"avatar_url"`
	Location       string `json:"location"`
	Website        string `json:"website"`
	LinkTwitter    string `json:"link_twitter"`
	LinkLastfm     string `json:"link_lastfm"`
	LinkBandcamp   string `json:"link_bandcamp"`
	LinkRYM        string `json:"link_rym"`
	LinkDiscord    string `json:"link_discord"`
	LinkMastodon   string `json:"link_mastodon"`
	FavoriteGenres string `json:"favorite_genres"`
}

type StreamingLink struct {
	Service string `json:"service"`
	URL     string `json:"url"`
}

type SubmitAlbumRequest struct {
	Title       string          `json:"title"`
	ArtistName  string          `json:"artist_name"`
	Type        AlbumType       `json:"type"`
	ReleaseDate string          `json:"release_date"`
	CoverURL    string          `json:"cover_url"`
	Description string          `json:"description"`
	Label       string          `json:"label"`
	Language    string          `json:"language"`
	GenreIDs    []int64         `json:"genre_ids"`
	Links       []StreamingLink `json:"links"`
}

type SubmitArtistRequest struct {
	Name       string              `json:"name"`
	Country    string              `json:"country"`
	City       string              `json:"city"`
	FormedYear int                 `json:"formed_year"`
	Bio        string              `json:"bio"`
	ImageURL   string              `json:"image_url"`
	ArtistType string              `json:"artist_type"`
	Latitude   float64             `json:"latitude"`
	Longitude  float64             `json:"longitude"`
	Members    []BandMemberRequest `json:"members"`
}

type BandMemberRequest struct {
	Name        string `json:"name"`
	Instruments string `json:"instruments"`
	YearFrom    int    `json:"year_from"`
	YearTo      int    `json:"year_to"`
	IsCurrent   bool   `json:"is_current"`
}

type SubmitGenreRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

type SubmitLabelRequest struct {
	Name        string `json:"name"`
	Country     string `json:"country"`
	FoundedYear int    `json:"founded_year"`
	Bio         string `json:"bio"`
	Website     string `json:"website"`
	ImageURL    string `json:"image_url"`
}

type RateAlbumRequest struct {
	Score  float64 `json:"score"`
	Review string  `json:"review"`
}

type PendingEdit struct {
	ID          int64            `json:"id"`
	EntityType  string           `json:"entity_type"`
	EntityID    int64            `json:"entity_id"`
	EditData    json.RawMessage  `json:"edit_data"`
	Status      SubmissionStatus `json:"status"`
	SubmittedBy int64            `json:"submitted_by"`
	ReviewedBy  *int64           `json:"reviewed_by,omitempty"`
	Reason      string           `json:"reason,omitempty"`
	CreatedAt   time.Time        `json:"created_at"`
}

type SubmitEditRequest struct {
	EntityType string          `json:"entity_type"`
	EntityID   int64           `json:"entity_id"`
	EditData   json.RawMessage `json:"edit_data"`
	Reason     string          `json:"reason"`
}

type ModerationAction struct {
	Status SubmissionStatus `json:"status"`
	Reason string           `json:"reason,omitempty"`
}

type PaginatedResponse struct {
	Data       interface{} `json:"data"`
	Total      int         `json:"total"`
	Page       int         `json:"page"`
	PerPage    int         `json:"per_page"`
	TotalPages int         `json:"total_pages"`
}
