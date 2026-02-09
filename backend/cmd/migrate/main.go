package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sort"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

func main() {
    _ = godotenv.Load()
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	conn, err := pgx.Connect(context.Background(), dbURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v\n", err)
	}
	defer conn.Close(context.Background())

	// Read all files in migrations directory
	files, err := os.ReadDir("migrations")
	if err != nil {
		log.Fatalf("Unable to read migrations directory: %v\n", err)
	}

	// Filter for .sql files and sort them
	var migrationFiles []string
	for _, file := range files {
		if filepath.Ext(file.Name()) == ".sql" {
			migrationFiles = append(migrationFiles, file.Name())
		}
	}
	sort.Strings(migrationFiles)

	for _, file := range migrationFiles {
		fmt.Printf("Applying migration: %s\n", file)
		content, err := os.ReadFile(filepath.Join("migrations", file))
		if err != nil {
			log.Fatalf("Unable to read migration file %s: %v\n", file, err)
		}

		_, err = conn.Exec(context.Background(), string(content))
		if err != nil {
			// Log error but continue, assuming it might be because it was already applied
			// In a production specific environment, we should use a schema_migrations table.
			fmt.Printf("Warning: Failed to execute migration %s: %v\n", file, err)
		} else {
			fmt.Printf("Successfully applied migration: %s\n", file)
		}
	}

	fmt.Println("Migration process completed.")
}
