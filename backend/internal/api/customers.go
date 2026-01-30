package api

import (
	"encoding/json"
	"fmt"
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

	// Parse pagination params
	params := ParsePaginationParams(r)

	// Build base query
	baseQuery := `FROM customers WHERE academy_id = $1`
	args := []interface{}{academyUUID}
	argIdx := 2

	// Add search if provided
	if params.Search != "" {
		baseQuery += ` AND (name ILIKE $` + fmt.Sprintf("%d", argIdx) + 
			` OR email ILIKE $` + fmt.Sprintf("%d", argIdx) + 
			` OR phone ILIKE $` + fmt.Sprintf("%d", argIdx) + `)`
		args = append(args, "%"+params.Search+"%")
		argIdx++
	}

	// Count total records
	var total int
	countQuery := "SELECT COUNT(*) " + baseQuery
	if err := s.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to count customers")
		return
	}

	// Build final query with sorting and pagination
	allowedSortFields := map[string]string{
		"name":       "name",
		"email":      "email",
		"created_at": "created_at",
	}
	
	query := "SELECT id, academy_id, name, email, lichess_username, phone, address, created_at, updated_at " + 
		baseQuery + 
		params.BuildOrderBySQL("created_at", allowedSortFields) + 
		params.BuildPaginationSQL()

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list customers")
		return
	}
	defer rows.Close()

	customers := []db.Customer{}
	for rows.Next() {
		var c db.Customer
		if err := rows.Scan(&c.ID, &c.AcademyID, &c.Name, &c.Email, &c.LichessUsername, 
			&c.Phone, &c.Address, &c.CreatedAt, &c.UpdatedAt); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan customer")
			return
		}
		customers = append(customers, c)
	}

	// Return paginated response
	response := NewPaginatedResponse(customers, total, params)
	respondJSON(w, http.StatusOK, response)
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

func (s *Server) UpdateCustomer(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	customerIDStr := chi.URLParam(r, "id")

	var customerUUID pgtype.UUID
	if err := customerUUID.Scan(customerIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Customer ID")
		return
	}

	var req CreateCustomerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	query := `UPDATE customers SET name = $1, email = $2, lichess_username = $3, phone = $4, address = $5, updated_at = NOW() 
			  WHERE id = $6`

	_, err := s.pool.Exec(ctx, query, req.Name, req.Email, req.LichessUsername, req.Phone, req.Address, customerUUID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update customer")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":               customerUUID,
		"name":             req.Name,
		"email":            req.Email,
		"lichess_username": req.LichessUsername,
		"phone":            req.Phone,
		"address":          req.Address,
	})
}

func (s *Server) DeleteCustomer(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	customerIDStr := chi.URLParam(r, "id")

	var customerUUID pgtype.UUID
	if err := customerUUID.Scan(customerIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Customer ID")
		return
	}

	_, err := s.pool.Exec(ctx, "DELETE FROM customers WHERE id = $1", customerUUID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete customer")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
