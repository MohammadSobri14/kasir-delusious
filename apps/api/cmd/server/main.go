package main

import (
	"context"
	"log"
	"os"
	"strings"
	"time"

	"delusious-pos/api/internal/middleware"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	port := getEnv("PORT", "8080")
	dbURL := os.Getenv("DATABASE_URL")
	jwtSecret := os.Getenv("SUPABASE_JWT_SECRET")
	origins := strings.Split(getEnv("CORS_ORIGINS", "http://localhost:3000"), ",")

	if dbURL == "" || jwtSecret == "" {
		log.Fatal("DATABASE_URL dan SUPABASE_JWT_SECRET wajib diisi di .env")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		log.Fatalf("gagal membuat pool DB: %v", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("gagal koneksi ke Supabase PostgreSQL: %v", err)
	}
	log.Println("Tersambung ke Supabase PostgreSQL")

	app := fiber.New(fiber.Config{
		AppName: "Kedai Delusious POS API",
	})

	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: origins,
		AllowHeaders: []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Idempotency-Key"},
		AllowMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
	}))

	api := app.Group("/api/v1")

	// Public health check
	api.Get("/health", func(c fiber.Ctx) error {
		if err := pool.Ping(c.Context()); err != nil {
			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
				"success": false,
				"error":   fiber.Map{"code": "DB_DOWN", "message": "Database tidak merespons."},
			})
		}
		return c.JSON(fiber.Map{
			"success": true,
			"data":    fiber.Map{"status": "ok", "service": "delusious-pos-api"},
			"meta":    fiber.Map{"timestamp": time.Now().UTC()},
		})
	})

	// Endpoint terproteksi untuk uji login & role dari Next.js nanti
	protected := api.Group("", middleware.RequireAuth(pool, jwtSecret))
	protected.Get("/me", func(c fiber.Ctx) error {
		user := c.Locals("user").(middleware.AuthUser)
		return c.JSON(fiber.Map{
			"success": true,
			"data":    fiber.Map{"id": user.ID, "role": user.Role},
		})
	})

	log.Printf("Server berjalan di http://localhost:%s\n", port)
	log.Fatal(app.Listen(":" + port))
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}