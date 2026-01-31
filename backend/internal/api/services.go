package api

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type ServiceRequest struct {
	Name        string  `json:"name"`
	Description string  `json:"description"`
	Currency    string  `json:"currency"`
	BasePrice   float64 `json:"base_price"`
}

func (s *Server) CreateService(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var req ServiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	var academyUUID, serviceID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	query := `INSERT INTO services (academy_id, name, description, currency, base_price) 
			  VALUES ($1, $2, $3, $4, $5) 
			  RETURNING id`
	
	err := s.pool.QueryRow(ctx, query, 
		academyUUID, 
		req.Name, 
		req.Description,
		req.Currency, 
		req.BasePrice,
	).Scan(&serviceID)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create service: "+err.Error())
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"id":          serviceID,
		"name":        req.Name,
		"description": req.Description,
		"currency":    req.Currency,
		"base_price":  req.BasePrice,
	})
}

func (s *Server) ListServices(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	params := ParsePaginationParams(r)

	baseQuery := `FROM services WHERE academy_id = $1`
	args := []interface{}{academyUUID}
	argIdx := 2

	if params.Search != "" {
		baseQuery += ` AND (name ILIKE $` + fmt.Sprintf("%d", argIdx) + 
			` OR description ILIKE $` + fmt.Sprintf("%d", argIdx) + `)`
		args = append(args, "%"+params.Search+"%")
		argIdx++
	}

	var total int
	countQuery := "SELECT COUNT(*) " + baseQuery
	if err := s.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to count services")
		return
	}

	allowedSortFields := map[string]string{
		"name":       "name",
		"base_price": "base_price",
		"created_at": "created_at",
	}

	query := "SELECT id, academy_id, name, description, currency, base_price, created_at, updated_at " +
		baseQuery +
		params.BuildOrderBySQL("created_at", allowedSortFields) +
		params.BuildPaginationSQL()

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list services")
		return
	}
	defer rows.Close()

	services := []map[string]interface{}{}
	for rows.Next() {
		var id, academyID pgtype.UUID
		var name, currency string
		var description pgtype.Text
		var basePrice pgtype.Numeric
		var createdAt, updatedAt pgtype.Timestamptz

		if err := rows.Scan(&id, &academyID, &name, &description, &currency, &basePrice, &createdAt, &updatedAt); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan service")
			return
		}

		price, _ := basePrice.Float64Value()
		services = append(services, map[string]interface{}{
			"id":          id,
			"academy_id":  academyID,
			"name":        name,
			"description": description,
			"currency":    currency,
			"base_price":  price,
			"created_at":  createdAt,
			"updated_at":  updatedAt,
		})
	}

	response := NewPaginatedResponse(services, total, params)
	respondJSON(w, http.StatusOK, response)
}

func (s *Server) GetService(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	serviceIDStr := chi.URLParam(r, "id")

	var serviceID pgtype.UUID
	if err := serviceID.Scan(serviceIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Service ID")
		return
	}

	var id, academyID pgtype.UUID
	var name, description, currency string
	var basePrice pgtype.Numeric
	var createdAt, updatedAt pgtype.Timestamptz

	query := `SELECT id, academy_id, name, description, currency, base_price, created_at, updated_at 
			  FROM services WHERE id = $1`
	
	err := s.pool.QueryRow(ctx, query, serviceID).Scan(
		&id, &academyID, &name, &description, &currency, &basePrice, &createdAt, &updatedAt,
	)
	if err != nil {
		respondError(w, http.StatusNotFound, "Service not found")
		return
	}

	price, _ := basePrice.Float64Value()
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":          id,
		"academy_id":  academyID,
		"name":        name,
		"description": description,
		"currency":    currency,
		"base_price":  price,
		"created_at":  createdAt,
		"updated_at":  updatedAt,
	})
}

func (s *Server) UpdateService(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	serviceIDStr := chi.URLParam(r, "id")

	var serviceID pgtype.UUID
	if err := serviceID.Scan(serviceIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Service ID")
		return
	}

	var req ServiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	query := `UPDATE services SET name = $1, description = $2, currency = $3, base_price = $4, updated_at = NOW() 
			  WHERE id = $5`
	
	_, err := s.pool.Exec(ctx, query, req.Name, req.Description, req.Currency, req.BasePrice, serviceID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update service")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":          serviceID,
		"name":        req.Name,
		"description": req.Description,
		"currency":    req.Currency,
		"base_price":  req.BasePrice,
	})
}

func (s *Server) DeleteService(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	serviceIDStr := chi.URLParam(r, "id")

	var serviceID pgtype.UUID
	if err := serviceID.Scan(serviceIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Service ID")
		return
	}

	_, err := s.pool.Exec(ctx, "DELETE FROM services WHERE id = $1", serviceID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete service")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
