package config

import (
	"fmt"
	"net/url"
	"os"
	"strings"
	"time"
	_ "time/tzdata"

	"github.com/joho/godotenv"
)

type Config struct {
	Port              string
	DatabaseURL       string
	SupabaseURL       string
	SupabaseJWTSecret string
	CORSOrigins       []string
	Timezone          string
	Location          *time.Location
}

func Load() (*Config, error) {
	_ = godotenv.Load()

	port := getEnv("PORT", "8080")
	dbURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	supabaseURL := strings.TrimRight(strings.TrimSpace(os.Getenv("SUPABASE_URL")), "/")
	jwtSecret := strings.TrimSpace(os.Getenv("SUPABASE_JWT_SECRET"))
	tz := getEnv("TZ", "Asia/Jakarta")

	if dbURL == "" {
		return nil, fmt.Errorf("DATABASE_URL wajib diisi di environment")
	}
	if supabaseURL == "" {
		supabaseURL = DeriveSupabaseURLFromDB(dbURL)
	}
	if jwtSecret == "" && supabaseURL == "" {
		return nil, fmt.Errorf("SUPABASE_JWT_SECRET atau SUPABASE_URL wajib diisi di environment")
	}

	rawOrigins := getEnv("CORS_ORIGINS", "http://localhost:3000")
	var origins []string
	for _, o := range strings.Split(rawOrigins, ",") {
		if trimmed := strings.TrimSpace(o); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	loc, err := time.LoadLocation(tz)
	if err != nil {
		loc = time.FixedZone("WIB", 7*3600)
	}

	return &Config{
		Port:              port,
		DatabaseURL:       dbURL,
		SupabaseURL:       supabaseURL,
		SupabaseJWTSecret: jwtSecret,
		CORSOrigins:       origins,
		Timezone:          tz,
		Location:          loc,
	}, nil
}

// DeriveSupabaseURLFromDB mengekstrak URL publik proyek Supabase (https://<ref>.supabase.co)
// dari format DATABASE_URL pooler (user: postgres.<ref>) atau direct host (db.<ref>.supabase.co).
func DeriveSupabaseURLFromDB(dbURL string) string {
	u, err := url.Parse(dbURL)
	if err != nil {
		return ""
	}
	if u.User != nil {
		username := u.User.Username()
		if strings.HasPrefix(username, "postgres.") {
			ref := strings.TrimPrefix(username, "postgres.")
			if isValidProjectRef(ref) {
				return "https://" + ref + ".supabase.co"
			}
		}
	}
	host := u.Hostname()
	if strings.HasPrefix(host, "db.") && strings.HasSuffix(host, ".supabase.co") {
		ref := strings.TrimSuffix(strings.TrimPrefix(host, "db."), ".supabase.co")
		if isValidProjectRef(ref) {
			return "https://" + ref + ".supabase.co"
		}
	}
	return ""
}

func isValidProjectRef(ref string) bool {
	if len(ref) < 6 || len(ref) > 64 {
		return false
	}
	for _, ch := range ref {
		if !((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9') || ch == '-') {
			return false
		}
	}
	return true
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
