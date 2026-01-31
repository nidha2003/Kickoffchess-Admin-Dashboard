package api

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type CreateReportRequest struct {
	CustomerID      string                 `json:"customer_id"`
	ReportDate      string                 `json:"report_date"`
	ProgressNotes   string                 `json:"progress_notes"`
	LichessRating   int32                  `json:"lichess_rating"`
	GamesPlayed     int32                  `json:"games_played"`
	Improvements    string                 `json:"improvements"`
	Recommendations string                 `json:"recommendations"`
	Metrics         map[string]interface{} `json:"metrics"`
}

func (s *Server) CreateReport(w http.ResponseWriter, r *http.Request) {
	fmt.Println("CreateReport called") // Debug log
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var req CreateReportRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	var academyUUID, customerUUID, reportID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)
	if err := customerUUID.Scan(req.CustomerID); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Customer ID")
		return
	}

	// Safely Marshal metrics to JSON
	metricsJSON, _ := json.Marshal(req.Metrics)

	query := `INSERT INTO progress_reports (academy_id, customer_id, report_date, progress_notes, lichess_rating, games_played, improvements, recommendations, metrics) 
			  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`

	err := s.pool.QueryRow(ctx, query,
		academyUUID,
		customerUUID,
		req.ReportDate,
		toText(req.ProgressNotes),
		req.LichessRating,
		req.GamesPlayed,
		toText(req.Improvements),
		toText(req.Recommendations),
		metricsJSON,
	).Scan(&reportID)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create report: "+err.Error())
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"id": reportID,
	})
}

func (s *Server) ListReports(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	params := ParsePaginationParams(r)

	baseQuery := `FROM progress_reports WHERE academy_id = $1`
	args := []interface{}{academyUUID}
	argIdx := 2

	if params.Search != "" {
		baseQuery += ` AND (progress_notes ILIKE $` + fmt.Sprintf("%d", argIdx) +
			` OR improvements ILIKE $` + fmt.Sprintf("%d", argIdx) +
			` OR recommendations ILIKE $` + fmt.Sprintf("%d", argIdx) + `)`
		args = append(args, "%"+params.Search+"%")
		argIdx++
	}

	// Filter by customer_id
	customerID := r.URL.Query().Get("customer_id")
	if customerID != "" {
		var customerUUID pgtype.UUID
		if err := customerUUID.Scan(customerID); err == nil {
			baseQuery += ` AND customer_id = $` + fmt.Sprintf("%d", argIdx)
			args = append(args, customerUUID)
			argIdx++
		}
	}

	// Filter by date range
	dateFrom := r.URL.Query().Get("date_from")
	if dateFrom != "" {
		baseQuery += ` AND report_date >= $` + fmt.Sprintf("%d", argIdx)
		args = append(args, dateFrom)
		argIdx++
	}

	dateTo := r.URL.Query().Get("date_to")
	if dateTo != "" {
		baseQuery += ` AND report_date <= $` + fmt.Sprintf("%d", argIdx)
		args = append(args, dateTo)
		argIdx++
	}

	var total int
	countQuery := "SELECT COUNT(*) " + baseQuery
	if err := s.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to count reports")
		return
	}

	allowedSortFields := map[string]string{
		"report_date":    "report_date",
		"lichess_rating": "lichess_rating",
		"created_at":     "created_at",
	}

	query := "SELECT id, academy_id, customer_id, report_date, progress_notes, lichess_rating, games_played, improvements, recommendations, metrics, created_at, updated_at " +
		baseQuery +
		params.BuildOrderBySQL("report_date", allowedSortFields) +
		params.BuildPaginationSQL()

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list reports")
		return
	}
	defer rows.Close()

	reports := []map[string]interface{}{}
	for rows.Next() {
		var id, academyID, customerID pgtype.UUID
		var reportDate pgtype.Date
		var progressNotes, improvements, recommendations pgtype.Text
		var lichessRating, gamesPlayed int32
		var metrics []byte // JSONB comes as []byte
		var createdAt, updatedAt pgtype.Timestamptz

		if err := rows.Scan(&id, &academyID, &customerID, &reportDate, &progressNotes, &lichessRating, &gamesPlayed, &improvements, &recommendations, &metrics, &createdAt, &updatedAt); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan report: " + err.Error())
			return
		}

		var metricsMap map[string]interface{}
		if len(metrics) > 0 {
			_ = json.Unmarshal(metrics, &metricsMap)
		}

		reports = append(reports, map[string]interface{}{
			"id":               id,
			"academy_id":       academyID,
			"customer_id":      customerID,
			"report_date":      reportDate,
			"progress_notes":   progressNotes.String,
			"lichess_rating":   lichessRating,
			"games_played":     gamesPlayed,
			"improvements":     improvements.String,
			"recommendations":  recommendations.String,
			"metrics":          metricsMap,
			"created_at":       createdAt,
			"updated_at":       updatedAt,
		})
	}

	response := NewPaginatedResponse(reports, total, params)
	respondJSON(w, http.StatusOK, response)
}

func (s *Server) GetReport(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	reportIDStr := chi.URLParam(r, "id")

	var reportID pgtype.UUID
	if err := reportID.Scan(reportIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Report ID")
		return
	}

	var id, academyID, customerID pgtype.UUID
	var reportDate pgtype.Date
	var progressNotes, improvements, recommendations pgtype.Text
	var lichessRating, gamesPlayed int32
	var metrics []byte
	var createdAt, updatedAt pgtype.Timestamptz

	query := `SELECT id, academy_id, customer_id, report_date, progress_notes, lichess_rating, games_played, improvements, recommendations, metrics, created_at, updated_at 
			  FROM progress_reports WHERE id = $1`

	err := s.pool.QueryRow(ctx, query, reportID).Scan(
		&id, &academyID, &customerID, &reportDate, &progressNotes, &lichessRating, &gamesPlayed, &improvements, &recommendations, &metrics, &createdAt, &updatedAt,
	)
	if err != nil {
		respondError(w, http.StatusNotFound, "Report not found")
		return
	}

	var metricsMap map[string]interface{}
	if len(metrics) > 0 {
		_ = json.Unmarshal(metrics, &metricsMap)
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":               id,
		"academy_id":       academyID,
		"customer_id":      customerID,
		"report_date":      reportDate,
		"progress_notes":   progressNotes.String,
		"lichess_rating":   lichessRating,
		"games_played":     gamesPlayed,
		"improvements":     improvements.String,
		"recommendations":  recommendations.String,
		"metrics":          metricsMap,
		"created_at":       createdAt,
		"updated_at":       updatedAt,
	})
}

func (s *Server) DeleteReport(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	reportIDStr := chi.URLParam(r, "id")

	var reportID pgtype.UUID
	if err := reportID.Scan(reportIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Report ID")
		return
	}

	_, err := s.pool.Exec(ctx, "DELETE FROM progress_reports WHERE id = $1", reportID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete report")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

type UpdateReportRequest struct {
	ProgressNotes   string                 `json:"progress_notes"`
	LichessRating   int32                  `json:"lichess_rating"`
	GamesPlayed     int32                  `json:"games_played"`
	Improvements    string                 `json:"improvements"`
	Recommendations string                 `json:"recommendations"`
	Metrics         map[string]interface{} `json:"metrics"`
}

func (s *Server) UpdateReport(w http.ResponseWriter, r *http.Request) {
	reportIDStr := chi.URLParam(r, "id")
	var reportID pgtype.UUID
	if err := reportID.Scan(reportIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Report ID")
		return
	}

	var req UpdateReportRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	academyID := r.Context().Value("academy_id").(string)
	academyUUID := pgtype.UUID{}
	_ = academyUUID.Scan(academyID)
	// Safely Marshal metrics to JSON
	metricsJSON, _ := json.Marshal(req.Metrics)

	query := `UPDATE progress_reports 
			  SET progress_notes = $1, lichess_rating = $2, games_played = $3, improvements = $4, recommendations = $5, metrics = $6
			  WHERE id = $7 AND academy_id = $8`

	cmd, err := s.pool.Exec(r.Context(), query,
		toText(req.ProgressNotes),
		req.LichessRating,
		req.GamesPlayed,
		toText(req.Improvements),
		toText(req.Recommendations),
		metricsJSON,
		reportID,
		academyUUID,
	)

	if err != nil {
		fmt.Printf("DB Error: %v\n", err) // Debug log
		respondError(w, http.StatusInternalServerError, "Failed to update report")
		return
	}

	if cmd.RowsAffected() == 0 {
		respondError(w, http.StatusNotFound, "Report not found or not authorized")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}
