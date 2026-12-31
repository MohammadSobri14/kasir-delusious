package main

import (
	"context"
	"log"
	"time"

	"delusious-pos/api/internal/config"
	"delusious-pos/api/internal/handler"
	"delusious-pos/api/internal/middleware"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("konfigurasi tidak valid: %v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("gagal membuat pool DB: %v", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("gagal koneksi ke Supabase PostgreSQL: %v", err)
	}
	log.Println("Tersambung ke Supabase PostgreSQL")

	app := fiber.New(fiber.Config{
		AppName:      "Kedai Delusious POS API",
		ErrorHandler: handler.ErrorHandler,
	})

	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: cfg.CORSOrigins,
		AllowHeaders: []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Idempotency-Key"},
		AllowMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
	}))

	api := app.Group("/api/v1")

	// Public health check
	api.Get("/health", func(c fiber.Ctx) error {
		if err := pool.Ping(c.Context()); err != nil {
			return handler.Fail(c, fiber.StatusServiceUnavailable, handler.CodeDBDown, "Database tidak merespons.")
		}
		return handler.OK(c, fiber.StatusOK, fiber.Map{
			"status":   "ok",
			"service":  "delusious-pos-api",
			"timezone": cfg.Timezone,
		})
	})

	// Protected routes (JWT + RBAC)
	protected := api.Group("", middleware.RequireAuth(pool, cfg.SupabaseJWTSecret, cfg.SupabaseURL))
	protected.Get("/me", func(c fiber.Ctx) error {
		user, ok := middleware.CurrentUser(c)
		if !ok {
			return handler.Fail(c, fiber.StatusUnauthorized, handler.CodeUnauthorized, "Sesi login tidak ditemukan.")
		}
		return handler.OK(c, fiber.StatusOK, user)
	})

	if cfg.SupabaseURL != "" {
		log.Printf("Verifikasi JWT aktif: HS256 + ES256 JWKS (%s/auth/v1/.well-known/jwks.json)\n", cfg.SupabaseURL)
	} else {
		log.Println("Verifikasi JWT aktif: HS256 (tambahkan SUPABASE_URL jika memakai ES256 JWKS)")
	}
	log.Printf("Server berjalan di http://localhost:%s (TZ: %s)\n", cfg.Port, cfg.Timezone)
	log.Fatal(app.Listen(":" + cfg.Port))
}
