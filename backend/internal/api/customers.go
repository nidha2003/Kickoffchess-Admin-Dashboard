package api

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"

	"invoice-generator-backend/internal/db"
)

type CreateCustomerRequest struct {
	Name            string `json:"name"`
	Email           string `json:"email"`
	LichessUsername string `json:"lichess_username"`
	Phone           string `json:"phone"`
	Address         string `json:"address"`
}

func (s *Server) CreateCustomer(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var req CreateCustomerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	// Convert string -> UUID
	var academyUUID pgtype.UUID
	if err := academyUUID.Scan(academyIDStr); err != nil {
		respondError(w, http.StatusInternalServerError, "Invalid Academy ID format")
		return
	}

	params := db.CreateCustomerParams{
		AcademyID:       academyUUID,
		Name:            req.Name,
		Email:           pgtype.Text{String: req.Email, Valid: req.Email != ""},
		LichessUsername: pgtype.Text{String: req.LichessUsername, Valid: req.LichessUsername != ""},
		Phone:           pgtype.Text{String: req.Phone, Valid: req.Phone != ""},
		Address:         pgtype.Text{String: req.Address, Valid: req.Address != ""},
	}

	customer, err := s.queries.CreateCustomer(ctx, params)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create customer: "+err.Error())
		return
	}

	respondJSON(w, http.StatusCreated, customer)
}

func (s *Server) ListCustomers(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	customers, err := s.queries.ListCustomers(ctx, academyUUID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list customers")
		return
	}

	respondJSON(w, http.StatusOK, customers)
}

func (s *Server) GetCustomer(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr := ctx.Value("academy_id").(string)
	customerIDStr := chi.URLParam(r, "id")

	var academyUUID, customerUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)
	if err := customerUUID.Scan(customerIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Customer ID")
		return
	}

	customer, err := s.queries.GetCustomer(ctx, db.GetCustomerParams{
		ID:        customerUUID,
		AcademyID: academyUUID,
	})
	if err != nil {
		respondError(w, http.StatusNotFound, "Customer not found")
		return
	}

	respondJSON(w, http.StatusOK, customer)
}
