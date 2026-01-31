package api

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type EmployeeRequest struct {
	Name        string  `json:"name"`
	Email       string  `json:"email"`
	Phone       string  `json:"phone"`
	Designation string  `json:"designation"`
	HourlyRate  float64 `json:"hourly_rate"`
	PAN         string  `json:"pan"`
	BankAccount string  `json:"bank_account"`
	IFSC        string  `json:"ifsc"`
}

func (s *Server) CreateEmployee(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var req EmployeeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	var academyUUID, employeeID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	// Helpers
	toText := func(s string) pgtype.Text { return pgtype.Text{String: s, Valid: s != ""} }

	query := `INSERT INTO employees (
		academy_id, name, email, phone, designation, hourly_rate, 
		pan, bank_account, ifsc
	) VALUES (
		$1, $2, $3, $4, $5, $6, $7, $8, $9
	) RETURNING id`
	
	err := s.pool.QueryRow(ctx, query,
		academyUUID,
		req.Name,
		toText(req.Email),
		toText(req.Phone),
		toText(req.Designation),
		req.HourlyRate,
		toText(req.PAN),
		toText(req.BankAccount),
		toText(req.IFSC),
	).Scan(&employeeID)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create employee: "+err.Error())
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"id":           employeeID,
		"name":         req.Name,
		"email":        req.Email,
		"phone":        req.Phone,
		"designation":  req.Designation,
		"hourly_rate":  req.HourlyRate,
		"pan":          req.PAN,
		"bank_account": req.BankAccount,
		"ifsc":         req.IFSC,
	})
}

func (s *Server) ListEmployees(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	params := ParsePaginationParams(r)

	baseQuery := `FROM employees WHERE academy_id = $1`
	args := []interface{}{academyUUID}
	argIdx := 2

	if params.Search != "" {
		baseQuery += ` AND (name ILIKE $` + fmt.Sprintf("%d", argIdx) +
			` OR email ILIKE $` + fmt.Sprintf("%d", argIdx) +
			` OR designation ILIKE $` + fmt.Sprintf("%d", argIdx) + `)`
		args = append(args, "%"+params.Search+"%")
		argIdx++
	}

	// Filter by designation
	designation := r.URL.Query().Get("designation")
	if designation != "" {
		baseQuery += ` AND designation = $` + fmt.Sprintf("%d", argIdx)
		args = append(args, designation)
		argIdx++
	}

	var total int
	countQuery := "SELECT COUNT(*) " + baseQuery
	if err := s.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to count employees")
		return
	}

	allowedSortFields := map[string]string{
		"name":        "name",
		"designation": "designation",
		"hourly_rate": "hourly_rate",
		"created_at":  "created_at",
	}

	query := "SELECT id, academy_id, name, email, phone, designation, hourly_rate, pan, bank_account, ifsc, created_at, updated_at " +
		baseQuery +
		params.BuildOrderBySQL("created_at", allowedSortFields) +
		params.BuildPaginationSQL()

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list employees")
		return
	}
	defer rows.Close()

	employees := []map[string]interface{}{}
	for rows.Next() {
		var id, academyID pgtype.UUID
		var name string
		var email, phone, designation, pan, bankAccount, ifsc pgtype.Text
		var hourlyRate pgtype.Numeric
		var createdAt, updatedAt pgtype.Timestamptz

		if err := rows.Scan(&id, &academyID, &name, &email, &phone, &designation, &hourlyRate, &pan, &bankAccount, &ifsc, &createdAt, &updatedAt); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan employee: " + err.Error())
			return
		}

		rate, _ := hourlyRate.Float64Value()
		employees = append(employees, map[string]interface{}{
			"id":           id,
			"academy_id":   academyID,
			"name":         name,
			"email":        email,
			"phone":        phone,
			"designation":  designation,
			"hourly_rate":  rate,
			"pan":          pan,
			"bank_account": bankAccount,
			"ifsc":         ifsc,
			"created_at":   createdAt,
			"updated_at":   updatedAt,
		})
	}

	response := NewPaginatedResponse(employees, total, params)
	respondJSON(w, http.StatusOK, response)
}

func (s *Server) GetEmployee(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	employeeIDStr := chi.URLParam(r, "id")

	var employeeID pgtype.UUID
	if err := employeeID.Scan(employeeIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Employee ID")
		return
	}

	var id, academyID pgtype.UUID
	var name string
	var email, phone, designation, pan, bankAccount, ifsc pgtype.Text
	var hourlyRate pgtype.Numeric
	var createdAt, updatedAt pgtype.Timestamptz

	query := `SELECT id, academy_id, name, email, phone, designation, hourly_rate, pan, bank_account, ifsc, created_at, updated_at 
			  FROM employees WHERE id = $1`

	err := s.pool.QueryRow(ctx, query, employeeID).Scan(
		&id, &academyID, &name, &email, &phone, &designation, &hourlyRate, &pan, &bankAccount, &ifsc, &createdAt, &updatedAt,
	)
	if err != nil {
		respondError(w, http.StatusNotFound, "Employee not found")
		return
	}

	rate, _ := hourlyRate.Float64Value()
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":           id,
		"academy_id":   academyID,
		"name":         name,
		"email":        email,
		"phone":        phone,
		"designation":  designation,
		"hourly_rate":  rate,
		"pan":          pan,
		"bank_account": bankAccount,
		"ifsc":         ifsc,
		"created_at":   createdAt,
		"updated_at":   updatedAt,
	})
}

func (s *Server) UpdateEmployee(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	employeeIDStr := chi.URLParam(r, "id")

	var employeeID pgtype.UUID
	if err := employeeID.Scan(employeeIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Employee ID")
		return
	}

	var req EmployeeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	
	// Helpers
	toText := func(s string) pgtype.Text { return pgtype.Text{String: s, Valid: s != ""} }

	query := `UPDATE employees SET 
		name = $1, email = $2, phone = $3, designation = $4, hourly_rate = $5, 
		pan = $6, bank_account = $7, ifsc = $8,
		updated_at = NOW() 
		WHERE id = $9`

	_, err := s.pool.Exec(ctx, query, 
		req.Name, 
		toText(req.Email), 
		toText(req.Phone), 
		toText(req.Designation), 
		req.HourlyRate, 
		toText(req.PAN),
		toText(req.BankAccount),
		toText(req.IFSC),
		employeeID,
	)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update employee")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":           employeeID,
		"name":         req.Name,
		"email":        req.Email,
		"phone":        req.Phone,
		"designation":  req.Designation,
		"hourly_rate":  req.HourlyRate,
		"pan":          req.PAN,
		"bank_account": req.BankAccount,
		"ifsc":         req.IFSC,
	})
}

func (s *Server) DeleteEmployee(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	employeeIDStr := chi.URLParam(r, "id")

	var employeeID pgtype.UUID
	if err := employeeID.Scan(employeeIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Employee ID")
		return
	}

	_, err := s.pool.Exec(ctx, "DELETE FROM employees WHERE id = $1", employeeID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete employee")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
