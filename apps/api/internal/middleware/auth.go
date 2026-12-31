package middleware

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"

	"delusious-pos/api/internal/handler"

	"github.com/gofiber/fiber/v3"
	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AuthUser struct {
	ID       string `json:"id"`
	FullName string `json:"full_name"`
	Role     string `json:"role"`
}

type UserLookup interface {
	FindActiveUser(ctx context.Context, userID string) (*AuthUser, error)
}

type PGUserLookup struct {
	db *pgxpool.Pool
}

func NewPGUserLookup(db *pgxpool.Pool) *PGUserLookup {
	return &PGUserLookup{db: db}
}

func (p *PGUserLookup) FindActiveUser(ctx context.Context, userID string) (*AuthUser, error) {
	var u AuthUser
	u.ID = userID
	err := p.db.QueryRow(ctx,
		`SELECT full_name, role FROM public.users WHERE id = $1 AND is_active = TRUE`,
		userID,
	).Scan(&u.FullName, &u.Role)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

type AuthConfig struct {
	Lookup     UserLookup
	JWTSecret  string
	JWKSURL    string
	HTTPClient *http.Client
}

type jwkDocument struct {
	Keys []jwkKey `json:"keys"`
}

type jwkKey struct {
	Kty string `json:"kty"`
	Crv string `json:"crv"`
	Kid string `json:"kid"`
	X   string `json:"x"`
	Y   string `json:"y"`
}

type jwksCache struct {
	mu        sync.RWMutex
	url       string
	client    *http.Client
	keys      map[string]*ecdsa.PublicKey
	fetchedAt time.Time
	ttl       time.Duration
}

func newJWKSCache(url string, client *http.Client) *jwksCache {
	if client == nil {
		client = &http.Client{Timeout: 5 * time.Second}
	}
	return &jwksCache{
		url:    url,
		client: client,
		keys:   make(map[string]*ecdsa.PublicKey),
		ttl:    15 * time.Minute,
	}
}

func (c *jwksCache) getKey(ctx context.Context, kid string) (*ecdsa.PublicKey, error) {
	if c.url == "" {
		return nil, errors.New("JWKS URL belum dikonfigurasi")
	}

	c.mu.RLock()
	fresh := time.Since(c.fetchedAt) < c.ttl
	key := c.keys[kid]
	c.mu.RUnlock()

	if fresh && key != nil {
		return key, nil
	}

	if err := c.refresh(ctx); err != nil {
		return nil, err
	}

	c.mu.RLock()
	defer c.mu.RUnlock()
	if kid != "" {
		if k, ok := c.keys[kid]; ok {
			return k, nil
		}
		return nil, fmt.Errorf("kunci JWKS dengan kid %q tidak ditemukan", kid)
	}
	for _, k := range c.keys {
		return k, nil
	}
	return nil, errors.New("tidak ada kunci ECDSA di JWKS")
}

func (c *jwksCache) refresh(ctx context.Context) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.url, nil)
	if err != nil {
		return err
	}
	resp, err := c.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("JWKS endpoint mengembalikan status %d", resp.StatusCode)
	}

	var doc jwkDocument
	if err := json.NewDecoder(resp.Body).Decode(&doc); err != nil {
		return err
	}

	next := make(map[string]*ecdsa.PublicKey)
	for _, k := range doc.Keys {
		if k.Kty != "EC" || k.Crv != "P-256" || k.X == "" || k.Y == "" {
			continue
		}
		xBytes, err := base64.RawURLEncoding.DecodeString(k.X)
		if err != nil {
			continue
		}
		yBytes, err := base64.RawURLEncoding.DecodeString(k.Y)
		if err != nil {
			continue
		}
		pub := &ecdsa.PublicKey{
			Curve: elliptic.P256(),
			X:     new(big.Int).SetBytes(xBytes),
			Y:     new(big.Int).SetBytes(yBytes),
		}
		next[k.Kid] = pub
	}

	c.mu.Lock()
	c.keys = next
	c.fetchedAt = time.Now()
	c.mu.Unlock()
	return nil
}

func RequireAuth(db *pgxpool.Pool, jwtSecret string, supabaseURL ...string) fiber.Handler {
	jwksURL := ""
	if len(supabaseURL) > 0 && strings.TrimSpace(supabaseURL[0]) != "" {
		jwksURL = strings.TrimRight(strings.TrimSpace(supabaseURL[0]), "/") + "/auth/v1/.well-known/jwks.json"
	}
	return RequireAuthWithConfig(AuthConfig{
		Lookup:    NewPGUserLookup(db),
		JWTSecret: jwtSecret,
		JWKSURL:   jwksURL,
	})
}

func RequireAuthWithConfig(cfg AuthConfig) fiber.Handler {
	var cache *jwksCache
	if cfg.JWKSURL != "" {
		cache = newJWKSCache(cfg.JWKSURL, cfg.HTTPClient)
	}

	return func(c fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if !strings.HasPrefix(authHeader, "Bearer ") {
			return handler.Fail(c, fiber.StatusUnauthorized, handler.CodeUnauthorized, "Token login tidak ditemukan.")
		}

		tokenStr := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (any, error) {
			switch t.Method.(type) {
			case *jwt.SigningMethodHMAC:
				if cfg.JWTSecret == "" {
					return nil, errors.New("SUPABASE_JWT_SECRET tidak tersedia untuk verifikasi HS256")
				}
				return []byte(cfg.JWTSecret), nil
			case *jwt.SigningMethodECDSA:
				if cache == nil {
					return nil, errors.New("SUPABASE_URL tidak tersedia untuk verifikasi JWKS ES256")
				}
				kid, _ := t.Header["kid"].(string)
				return cache.getKey(c.Context(), kid)
			default:
				return nil, fmt.Errorf("metode signing tidak didukung: %v", t.Header["alg"])
			}
		}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg(), jwt.SigningMethodES256.Alg()}))
		if err != nil || !token.Valid {
			log.Printf("[auth] verifikasi JWT gagal: %v", err)
			return handler.Fail(c, fiber.StatusUnauthorized, handler.CodeInvalidToken, "Sesi login tidak valid atau kedaluwarsa.")
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		sub, _ := claims["sub"].(string)
		if !ok || strings.TrimSpace(sub) == "" {
			return handler.Fail(c, fiber.StatusUnauthorized, handler.CodeInvalidToken, "Identitas pengguna tidak valid.")
		}

		user, err := cfg.Lookup.FindActiveUser(c.Context(), sub)
		if err != nil || user == nil {
			return handler.Fail(c, fiber.StatusForbidden, handler.CodeUserNotRegistered, "Akun belum terdaftar atau tidak aktif.")
		}

		c.Locals("user", *user)
		return c.Next()
	}
}

func RequireRole(allowedRoles ...string) fiber.Handler {
	allowed := make(map[string]bool, len(allowedRoles))
	for _, r := range allowedRoles {
		allowed[r] = true
	}
	return func(c fiber.Ctx) error {
		user, ok := c.Locals("user").(AuthUser)
		if !ok || !allowed[user.Role] {
			return handler.Fail(c, fiber.StatusForbidden, handler.CodeForbidden, "Anda tidak memiliki izin untuk aksi ini.")
		}
		return c.Next()
	}
}

func CurrentUser(c fiber.Ctx) (AuthUser, bool) {
	u, ok := c.Locals("user").(AuthUser)
	return u, ok
}
