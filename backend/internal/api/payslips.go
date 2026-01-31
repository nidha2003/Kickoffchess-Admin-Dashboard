package api

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type PayslipRequest struct {
	EmployeeID     string  `json:"employee_id"`
	WagePeriod     string  `json:"wage_period"`
	Incentives     float64 `json:"incentives"`
	Reimbursements float64 `json:"reimbursements"`
	TotalWage      float64 `json:"total_wage"`
	PaymentDate    string  `json:"payment_date"`
	PaymentMethod  string  `json:"payment_method"`
	Notes          string  `json:"notes"`
}

func (s *Server) CreatePayslip(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var req PayslipRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	var academyUUID, employeeUUID, payslipID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)
	if err := employeeUUID.Scan(req.EmployeeID); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Employee ID")
		return
	}

	query := `INSERT INTO payslips (academy_id, employee_id, wage_period, incentives, reimbursements, total_wage, payment_date, payment_method, notes) 
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
			  RETURNING id`

	err := s.pool.QueryRow(ctx, query,
		academyUUID,
		employeeUUID,
		req.WagePeriod,
		req.Incentives,
		req.Reimbursements,
		req.TotalWage,
		req.PaymentDate,
		req.PaymentMethod,
		req.Notes,
	).Scan(&payslipID)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create payslip: "+err.Error())
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"id":             payslipID,
		"employee_id":    employeeUUID,
		"wage_period":    req.WagePeriod,
		"incentives":     req.Incentives,
		"reimbursements": req.Reimbursements,
		"total_wage":     req.TotalWage,
		"payment_date":   req.PaymentDate,
		"payment_method": req.PaymentMethod,
		"notes":          req.Notes,
	})
}

func (s *Server) ListPayslips(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	params := ParsePaginationParams(r)

	baseQuery := `FROM payslips WHERE academy_id = $1`
	args := []interface{}{academyUUID}
	argIdx := 2

	if params.Search != "" {
		baseQuery += ` AND (wage_period ILIKE $` + fmt.Sprintf("%d", argIdx) +
			` OR notes ILIKE $` + fmt.Sprintf("%d", argIdx) + `)`
		args = append(args, "%"+params.Search+"%")
		argIdx++
	}

	// Filter by employee_id
	employeeID := r.URL.Query().Get("employee_id")
	if employeeID != "" {
		var employeeUUID pgtype.UUID
		if err := employeeUUID.Scan(employeeID); err == nil {
			baseQuery += ` AND employee_id = $` + fmt.Sprintf("%d", argIdx)
			args = append(args, employeeUUID)
			argIdx++
		}
	}

	// Filter by wage_period
	wagePeriod := r.URL.Query().Get("wage_period")
	if wagePeriod != "" {
		baseQuery += ` AND wage_period = $` + fmt.Sprintf("%d", argIdx)
		args = append(args, wagePeriod)
		argIdx++
	}

	var total int
	countQuery := "SELECT COUNT(*) " + baseQuery
	if err := s.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to count payslips")
		return
	}

	allowedSortFields := map[string]string{
		"wage_period":  "wage_period",
		"payment_date": "payment_date",
		"total_wage":   "total_wage",
		"created_at":   "created_at",
	}

	query := "SELECT id, academy_id, employee_id, wage_period, incentives, reimbursements, total_wage, payment_date, payment_method, notes, created_at, updated_at " +
		baseQuery +
		params.BuildOrderBySQL("created_at", allowedSortFields) +
		params.BuildPaginationSQL()

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list payslips")
		return
	}
	defer rows.Close()

	payslips := []map[string]interface{}{}
	for rows.Next() {
		var id, academyID, employeeID pgtype.UUID
		var wagePeriod, paymentMethod, notes string
		var incentives, reimbursements, totalWage pgtype.Numeric
		var paymentDate pgtype.Date
		var createdAt, updatedAt pgtype.Timestamptz

		if err := rows.Scan(&id, &academyID, &employeeID, &wagePeriod, &incentives, &reimbursements, &totalWage, &paymentDate, &paymentMethod, &notes, &createdAt, &updatedAt); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan payslip")
			return
		}

		incentivesVal, _ := incentives.Float64Value()
		reimbursementsVal, _ := reimbursements.Float64Value()
		wage, _ := totalWage.Float64Value()

		payslips = append(payslips, map[string]interface{}{
			"id":             id,
			"academy_id":     academyID,
			"employee_id":    employeeID,
			"wage_period":    wagePeriod,
			"incentives":     incentivesVal.Float64,
			"reimbursements": reimbursementsVal.Float64,
			"total_wage":     wage.Float64,
			"payment_date":   paymentDate,
			"payment_method": paymentMethod,
			"notes":          notes,
			"created_at":     createdAt,
			"updated_at":     updatedAt,
		})
	}

	response := NewPaginatedResponse(payslips, total, params)
	respondJSON(w, http.StatusOK, response)
}

func (s *Server) GetPayslip(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	payslipIDStr := chi.URLParam(r, "id")

	var payslipID pgtype.UUID
	if err := payslipID.Scan(payslipIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Payslip ID")
		return
	}

	var id, academyID, employeeID pgtype.UUID
	var wagePeriod, paymentMethod, notes string
	var incentives, reimbursements, totalWage pgtype.Numeric
	var paymentDate pgtype.Date
	var createdAt, updatedAt pgtype.Timestamptz

	query := `SELECT id, academy_id, employee_id, wage_period, incentives, reimbursements, total_wage, payment_date, payment_method, notes, created_at, updated_at 
			  FROM payslips WHERE id = $1`

	err := s.pool.QueryRow(ctx, query, payslipID).Scan(
		&id, &academyID, &employeeID, &wagePeriod, &incentives, &reimbursements, &totalWage, &paymentDate, &paymentMethod, &notes, &createdAt, &updatedAt,
	)
	if err != nil {
		respondError(w, http.StatusNotFound, "Payslip not found")
		return
	}

	incentivesVal, _ := incentives.Float64Value()
	reimbursementsVal, _ := reimbursements.Float64Value()
	wage, _ := totalWage.Float64Value()

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":             id,
		"academy_id":     academyID,
		"employee_id":    employeeID,
		"wage_period":    wagePeriod,
		"incentives":     incentivesVal.Float64,
		"reimbursements": reimbursementsVal.Float64,
		"total_wage":     wage.Float64,
		"payment_date":   paymentDate,
		"payment_method": paymentMethod,
		"notes":          notes,
		"created_at":     createdAt,
		"updated_at":     updatedAt,
	})
}

func (s *Server) DeletePayslip(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	payslipIDStr := chi.URLParam(r, "id")

	var payslipID pgtype.UUID
	if err := payslipID.Scan(payslipIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Payslip ID")
		return
	}

	_, err := s.pool.Exec(ctx, "DELETE FROM payslips WHERE id = $1", payslipID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete payslip")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) UpdatePayslip(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	payslipIDStr := chi.URLParam(r, "id")

	var payslipID pgtype.UUID
	if err := payslipID.Scan(payslipIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Payslip ID")
		return
	}

	var req PayslipRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	query := `UPDATE payslips SET wage_period = $1, incentives = $2, reimbursements = $3, total_wage = $4, payment_date = $5, payment_method = $6, notes = $7, updated_at = NOW() 
			  WHERE id = $8`

	_, err := s.pool.Exec(ctx, query,
		req.WagePeriod,
		req.Incentives,
		req.Reimbursements,
		req.TotalWage,
		req.PaymentDate,
		req.PaymentMethod,
		req.Notes,
		payslipID,
	)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update payslip: "+err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":             payslipID,
		"wage_period":    req.WagePeriod,
		"incentives":     req.Incentives,
		"reimbursements": req.Reimbursements,
		"total_wage":     req.TotalWage,
		"payment_date":   req.PaymentDate,
		"payment_method": req.PaymentMethod,
		"notes":          req.Notes,
	})
}
