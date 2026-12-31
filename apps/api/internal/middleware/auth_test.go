package middleware

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/golang-jwt/jwt/v5"
)

type stubUserLookup struct {
	users map[string]*AuthUser
}

func (s *stubUserLookup) FindActiveUser(_ context.Context, userID string) (*AuthUser, error) {
	if u, ok := s.users[userID]; ok {
		return u, nil
	}
	return nil, errors.New("not found")
}

func signHS256(t *testing.T, secret, sub string, exp time.Time) string {
	t.Helper()
	tok := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub": sub,
		"exp": exp.Unix(),
	})
	s, err := tok.SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("gagal sign HS256: %v", err)
	}
	return s
}

func TestRequireAuthAndRBAC_HS256(t *testing.T) {
	secret := "test-super-secret-jwt-key-123456"
	lookup := &stubUserLookup{
		users: map[string]*AuthUser{
			"owner-1":   {ID: "owner-1", FullName: "Ibu Pemilik", Role: "owner"},
			"cashier-1": {ID: "cashier-1", FullName: "Kasir Warung", Role: "cashier"},
		},
	}

	app := fiber.New()
	protected := app.Group("/api/v1", RequireAuthWithConfig(AuthConfig{
		Lookup:    lookup,
		JWTSecret: secret,
	}))
	protected.Get("/me", func(c fiber.Ctx) error {
		u, _ := CurrentUser(c)
		return c.JSON(u)
	})
	protected.Get("/owner-only", RequireRole("owner"), func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusOK)
	})

	t.Run("tanpa token ditolak 401", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/me", nil)
		resp, err := app.Test(req)
		if err != nil {
			t.Fatal(err)
		}
		if resp.StatusCode != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", resp.StatusCode)
		}
	})

	t.Run("token expired ditolak 401", func(t *testing.T) {
		tok := signHS256(t, secret, "owner-1", time.Now().Add(-1*time.Hour))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/me", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		resp, err := app.Test(req)
		if err != nil {
			t.Fatal(err)
		}
		if resp.StatusCode != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", resp.StatusCode)
		}
	})

	t.Run("user belum terdaftar di public.users ditolak 403", func(t *testing.T) {
		tok := signHS256(t, secret, "unknown-user", time.Now().Add(time.Hour))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/me", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		resp, err := app.Test(req)
		if err != nil {
			t.Fatal(err)
		}
		if resp.StatusCode != http.StatusForbidden {
			t.Fatalf("expected 403, got %d", resp.StatusCode)
		}
	})

	t.Run("cashier ditolak 403 di route owner-only", func(t *testing.T) {
		tok := signHS256(t, secret, "cashier-1", time.Now().Add(time.Hour))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/owner-only", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		resp, err := app.Test(req)
		if err != nil {
			t.Fatal(err)
		}
		if resp.StatusCode != http.StatusForbidden {
			t.Fatalf("expected 403, got %d", resp.StatusCode)
		}
	})

	t.Run("owner diizinkan di route owner-only", func(t *testing.T) {
		tok := signHS256(t, secret, "owner-1", time.Now().Add(time.Hour))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/owner-only", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		resp, err := app.Test(req)
		if err != nil {
			t.Fatal(err)
		}
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("expected 200, got %d", resp.StatusCode)
		}
	})
}

func TestRequireAuth_ES256_JWKS(t *testing.T) {
	priv, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatalf("gagal generate ECDSA key: %v", err)
	}

	xBytes := make([]byte, 32)
	yBytes := make([]byte, 32)
	priv.PublicKey.X.FillBytes(xBytes)
	priv.PublicKey.Y.FillBytes(yBytes)

	jwksSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(jwkDocument{
			Keys: []jwkKey{
				{
					Kty: "EC",
					Crv: "P-256",
					Kid: "test-es256-kid",
					X:   base64.RawURLEncoding.EncodeToString(xBytes),
					Y:   base64.RawURLEncoding.EncodeToString(yBytes),
				},
			},
		})
	}))
	defer jwksSrv.Close()

	tok := jwt.NewWithClaims(jwt.SigningMethodES256, jwt.MapClaims{
		"sub": "owner-es256",
		"exp": time.Now().Add(time.Hour).Unix(),
	})
	tok.Header["kid"] = "test-es256-kid"
	signed, err := tok.SignedString(priv)
	if err != nil {
		t.Fatalf("gagal sign ES256: %v", err)
	}

	lookup := &stubUserLookup{
		users: map[string]*AuthUser{
			"owner-es256": {ID: "owner-es256", FullName: "Pemilik ES256", Role: "owner"},
		},
	}

	app := fiber.New()
	app.Get("/me", RequireAuthWithConfig(AuthConfig{
		Lookup:     lookup,
		JWKSURL:    jwksSrv.URL,
		HTTPClient: jwksSrv.Client(),
	}), func(c fiber.Ctx) error {
		u, _ := CurrentUser(c)
		return c.JSON(u)
	})

	req := httptest.NewRequest(http.MethodGet, "/me", nil)
	req.Header.Set("Authorization", "Bearer "+signed)
	resp, err := app.Test(req)
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
}
