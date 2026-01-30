package main

import (
	"context"
	"fmt"
	"log"
	"os"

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

	// Insert Dev Academy
	_, err = conn.Exec(context.Background(), `
		INSERT INTO academies (id, name) 
		VALUES ('00000000-0000-0000-0000-000000000000', 'Dev Academy')
		ON CONFLICT (id) DO NOTHING;
	`)
	if err != nil {
		log.Fatalf("Failed to seed academy: %v\n", err)
	}

	// Insert Dev Customer
	_, err = conn.Exec(context.Background(), `
		INSERT INTO customers (academy_id, name, email, phone) 
		VALUES (
			'00000000-0000-0000-0000-000000000000', 
			'John Doe', 
			'john@example.com',
			'555-0123'
		)
		ON CONFLICT DO NOTHING;
	`)
	if err != nil {
		log.Printf("Failed to seed customer: %v\n", err)
	}

    // Insert invoice counter
    _, err = conn.Exec(context.Background(), `
        INSERT INTO invoice_counters (academy_id, last_number)
        VALUES ('00000000-0000-0000-0000-000000000000', 0)
        ON CONFLICT (academy_id) DO NOTHING;
    `)
    if err != nil {
        log.Fatalf("Failed to seed counter: %v\n", err)
    }

	fmt.Println("Seeding completed successfully!")
}
