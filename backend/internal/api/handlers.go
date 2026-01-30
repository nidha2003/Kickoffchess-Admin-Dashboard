package api

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"invoice-generator-backend/internal/db"
)

type Server struct {
	pool    *pgxpool.Pool
	queries *db.Queries
}

func RegisterRoutes(r chi.Router, pool *pgxpool.Pool) {
	s := &Server{
		pool:    pool,
		queries: db.New(pool),
	}

	r.Route("/customers", func(r chi.Router) {
		r.Post("/", s.CreateCustomer)
		r.Get("/", s.ListCustomers)
		r.Get("/{id}", s.GetCustomer)
	})

	r.Route("/invoices", func(r chi.Router) {
		r.Post("/", s.CreateInvoice)
		r.Get("/", s.ListInvoices)
		r.Get("/{id}", s.GetInvoice)
	})
}

// Helpers
func respondJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(payload)
}

func respondError(w http.ResponseWriter, status int, message string) {
	respondJSON(w, status, map[string]string{"error": message})
}
