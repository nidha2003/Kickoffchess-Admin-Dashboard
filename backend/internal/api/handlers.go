package api

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"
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

	// Dashboard
	r.Get("/dashboard", s.GetDashboardStats)

	// Customers
	r.Route("/customers", func(r chi.Router) {
		r.Post("/", s.CreateCustomer)
		r.Get("/", s.ListCustomers)
		r.Get("/{id}", s.GetCustomer)
		r.Put("/{id}", s.UpdateCustomer)
		r.Delete("/{id}", s.DeleteCustomer)
	})

	// Invoices
	r.Route("/invoices", func(r chi.Router) {
		r.Post("/", s.CreateInvoice)
		r.Get("/", s.ListInvoices)
		r.Get("/{id}", s.GetInvoice)
		r.Put("/{id}", s.UpdateInvoice)
		r.Delete("/{id}", s.DeleteInvoice)
	})

	// Services
	r.Route("/services", func(r chi.Router) {
		r.Post("/", s.CreateService)
		r.Get("/", s.ListServices)
		r.Get("/{id}", s.GetService)
		r.Put("/{id}", s.UpdateService)
		r.Delete("/{id}", s.DeleteService)
	})

	// Employees
	r.Route("/employees", func(r chi.Router) {
		r.Post("/", s.CreateEmployee)
		r.Get("/", s.ListEmployees)
		r.Get("/{id}", s.GetEmployee)
		r.Put("/{id}", s.UpdateEmployee)
		r.Delete("/{id}", s.DeleteEmployee)
	})

	// Payslips
	r.Route("/payslips", func(r chi.Router) {
		r.Post("/", s.CreatePayslip)
		r.Get("/", s.ListPayslips)
		r.Get("/{id}", s.GetPayslip)
		r.Put("/{id}", s.UpdatePayslip)
		r.Delete("/{id}", s.DeletePayslip)
	})

	// Reports (Progress Reports)
	r.Route("/reports", func(r chi.Router) {
		r.Post("/", s.CreateReport)
		r.Get("/", s.ListReports)
		r.Get("/{id}", s.GetReport)
		r.Put("/{id}", s.UpdateReport)
		r.Delete("/{id}", s.DeleteReport)
	})

	// Settings
	r.Get("/settings", s.GetSettings)
	r.Put("/settings", s.UpdateSettings)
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

func toText(s string) pgtype.Text {
	return pgtype.Text{String: s, Valid: s != ""}
}
