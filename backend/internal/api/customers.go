package api

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type CreateCustomerRequest struct {
	Name            string `json:"name"`
	Email           string `json:"email"`
	LichessUsername string `json:"lichess_username"`
	Phone           string `json:"phone"`
	Address         string `json:"address"`
	ParentName      string `json:"parent_name"`
	Age             int    `json:"age"`
	Country         string `json:"country"`
	Timezone        string `json:"timezone"`
	WhatsappNumber  string `json:"whatsapp_number"`
	ServiceID       string `json:"service_id"`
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

	var serviceUUID pgtype.UUID
	if req.ServiceID != "" {
		if err := serviceUUID.Scan(req.ServiceID); err != nil {
			respondError(w, http.StatusBadRequest, "Invalid Service ID format")
			return
		}
	}

	query := `INSERT INTO customers (
		academy_id, name, email, lichess_username, phone, address, 
		parent_name, age, country, timezone, whatsapp_number, service_id
	) VALUES (
		$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
	) RETURNING id, academy_id, name, email, lichess_username, phone, address, created_at, updated_at`

	// We only scan back the fields present in db.Customer struct for now + we can extend it if we modify models.go, 
	// but since we can't modify models.go (generated), we just return what we can, or just success.
	// Actually, we should return the full object. Since models.go doesn't have new fields, we can't scan them into db.Customer.
	// We will return a map or a custom struct.

	var id, academyId pgtype.UUID
	var createdAt, updatedAt pgtype.Timestamptz
	var name string
	var email, lichessUsername, phone, address pgtype.Text

	// Helper to handle nullable strings
	toText := func(s string) pgtype.Text {
		return pgtype.Text{String: s, Valid: s != ""}
	}
	// Helper to handle nullable UUID
	toUUID := func(u pgtype.UUID) interface{} {
		if !u.Valid {
			return nil
		}
		return u
	}

	args := []interface{}{
		academyUUID,
		req.Name,
		toText(req.Email),
		toText(req.LichessUsername),
		toText(req.Phone),
		toText(req.Address),
		toText(req.ParentName),
		req.Age,
		toText(req.Country),
		toText(req.Timezone),
		toText(req.WhatsappNumber),
		toUUID(serviceUUID),
	}

	// For simplicity in this step, let's just return the inserted ID and data from request.
	err := s.pool.QueryRow(ctx, query, args...).Scan(
		&id, &academyId, &name, &email, &lichessUsername, 
		&phone, &address, &createdAt, &updatedAt,
	)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create customer: " + err.Error())
		return
	}

	// Construct response with all fields
	response := map[string]interface{}{
		"id":               id,
		"academy_id":       academyId,
		"name":             name,
		"email":            email,
		"lichess_username": lichessUsername,
		"phone":            phone,
		"address":          address,
		"parent_name":      req.ParentName,
		"age":              req.Age,
		"country":          req.Country,
		"timezone":         req.Timezone,
		"whatsapp_number":  req.WhatsappNumber,
		"service_id":       req.ServiceID,
		"created_at":       createdAt,
		"updated_at":       updatedAt,
	}

	respondJSON(w, http.StatusCreated, response)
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

	params := ParsePaginationParams(r)

	baseQuery := `FROM customers WHERE academy_id = $1`
	args := []interface{}{academyUUID}
	argIdx := 2

	if params.Search != "" {
		baseQuery += ` AND (name ILIKE $` + fmt.Sprintf("%d", argIdx) + 
			` OR email ILIKE $` + fmt.Sprintf("%d", argIdx) + 
			` OR phone ILIKE $` + fmt.Sprintf("%d", argIdx) + `)`
		args = append(args, "%"+params.Search+"%")
		argIdx++
	}

	var total int
	countQuery := "SELECT COUNT(*) " + baseQuery
	if err := s.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to count customers")
		return
	}

	allowedSortFields := map[string]string{
		"name":       "name",
		"email":      "email",
		"created_at": "created_at",
	}
	
	query := "SELECT id, academy_id, name, email, lichess_username, phone, address, parent_name, age, country, timezone, whatsapp_number, service_id, created_at, updated_at " + 
		baseQuery + 
		params.BuildOrderBySQL("created_at", allowedSortFields) + 
		params.BuildPaginationSQL()

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list customers: " + err.Error())
		return
	}
	defer rows.Close()

	var customers []map[string]interface{}
	for rows.Next() {
		var (
			id, academyId, serviceId pgtype.UUID
			name string
			email, lichessUsername, phone, address, parentName, country, timezone, whatsappNumber pgtype.Text
			age pgtype.Int4
			createdAt, updatedAt pgtype.Timestamptz
		)

		if err := rows.Scan(&id, &academyId, &name, &email, &lichessUsername, &phone, &address, 
			&parentName, &age, &country, &timezone, &whatsappNumber, &serviceId, 
			&createdAt, &updatedAt); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan customer: " + err.Error())
			return
		}

		customers = append(customers, map[string]interface{}{
			"id":               id,
			"academy_id":       academyId,
			"name":             name,
			"email":            email,
			"lichess_username": lichessUsername,
			"phone":            phone,
			"address":          address,
			"parent_name":      parentName,
			"age":              age.Int32,
			"country":          country,
			"timezone":         timezone,
			"whatsapp_number":  whatsappNumber,
			"service_id":       serviceId,
			"created_at":       createdAt,
			"updated_at":       updatedAt,
		})
	}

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

	query := `SELECT id, academy_id, name, email, lichess_username, phone, address, 
		parent_name, age, country, timezone, whatsapp_number, service_id, created_at, updated_at 
		FROM customers WHERE id = $1 AND academy_id = $2`

	var (
		id, academyId, serviceId pgtype.UUID
		name string
		email, lichessUsername, phone, address, parentName, country, timezone, whatsappNumber pgtype.Text
		age pgtype.Int4
		createdAt, updatedAt pgtype.Timestamptz
	)

	err := s.pool.QueryRow(ctx, query, customerUUID, academyUUID).Scan(
		&id, &academyId, &name, &email, &lichessUsername, &phone, &address,
		&parentName, &age, &country, &timezone, &whatsappNumber, &serviceId,
		&createdAt, &updatedAt,
	)

	if err != nil {
		respondError(w, http.StatusNotFound, "Customer not found: "+err.Error())
		return
	}

	// Extract age value
	var ageVal interface{}
	if age.Valid {
		ageVal = age.Int32
	} else {
		ageVal = nil
	}

	customer := map[string]interface{}{
		"id":               id,
		"academy_id":       academyId,
		"name":             name,
		"email":            email,
		"lichess_username": lichessUsername,
		"phone":            phone,
		"address":          address,
		"parent_name":      parentName,
		"age":              ageVal,
		"country":          country,
		"timezone":         timezone,
		"whatsapp_number":  whatsappNumber,
		"service_id":       serviceId,
		"created_at":       createdAt,
		"updated_at":       updatedAt,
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

	var serviceUUID pgtype.UUID
	var serviceUUIDPtr interface{} = nil
	if req.ServiceID != "" {
		if err := serviceUUID.Scan(req.ServiceID); err == nil {
			serviceUUIDPtr = serviceUUID
		}
	}

	query := `UPDATE customers SET 
		name = $1, email = $2, lichess_username = $3, phone = $4, address = $5,
		parent_name = $6, age = $7, country = $8, timezone = $9, whatsapp_number = $10, service_id = $11,
		updated_at = NOW() 
		WHERE id = $12`

	// Helpers
	toText := func(s string) pgtype.Text { return pgtype.Text{String: s, Valid: s != ""} }

	_, err := s.pool.Exec(ctx, query, 
		req.Name, 
		toText(req.Email), 
		toText(req.LichessUsername), 
		toText(req.Phone), 
		toText(req.Address),
		toText(req.ParentName),
		req.Age,
		toText(req.Country),
		toText(req.Timezone),
		toText(req.WhatsappNumber),
		serviceUUIDPtr,
		customerUUID,
	)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update customer: " + err.Error())
		return
	}

	// Just return success or the updated fields we know
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":               customerUUID,
		"status":           "updated",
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
