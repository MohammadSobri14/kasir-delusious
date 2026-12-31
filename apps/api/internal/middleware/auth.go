package middleware

import (
	"fmt"
	"strings"

	"github.com/gofiber/fiber/v3"
	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AuthUser struct {
	ID   string
	Role string
}

func RequireAuth(db *pgxpool.Pool, jwtSecret string) fiber.Handler {
	return func(c fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if !strings.HasPrefix(authHeader, "Bearer ") {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "UNAUTHORIZED", "message": "Token login tidak ditemukan."},
			})
		}

		tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
		token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (any, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("metode signing tidak didukung: %v", t.Header["alg"])
			}
			return []byte(jwtSecret), nil
		})
		if err != nil || !token.Valid {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_TOKEN", "message": "Sesi login tidak valid atau kedaluwarsa."},
			})
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		sub, _ := claims["sub"].(string)
		if !ok || sub == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "INVALID_TOKEN", "message": "Identitas pengguna tidak valid."},
			})
		}

		var role string
		err = db.QueryRow(c.Context(),
			`SELECT role FROM public.users WHERE id = $1 AND is_active = TRUE`,
			sub,
		).Scan(&role)
		if err != nil {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "USER_NOT_REGISTERED", "message": "Akun belum terdaftar atau tidak aktif."},
			})
		}

		c.Locals("user", AuthUser{ID: sub, Role: role})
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
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "FORBIDDEN", "message": "Anda tidak memiliki izin untuk aksi ini."},
			})
		}
		return c.Next()
	}
}