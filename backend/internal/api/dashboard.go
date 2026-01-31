package api

import (
	"net/http"

	"github.com/jackc/pgx/v5/pgtype"
)

type DashboardStats struct {
	TotalCustomers    int     `json:"total_customers"`
	TotalInvoices     int     `json:"total_invoices"`
	TotalEmployees    int     `json:"total_employees"`
	TotalRevenue      float64 `json:"total_revenue"`
	PendingAmount     float64 `json:"pending_amount"`
	PendingInvoices   int     `json:"pending_invoices"`
	PaidInvoices      int     `json:"paid_invoices"`
	OverdueInvoices   int     `json:"overdue_invoices"`
	RecentCustomers   int     `json:"recent_customers"`
	MonthlyRevenue    float64 `json:"monthly_revenue"`
}

func (s *Server) GetDashboardStats(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	stats := DashboardStats{}

	// Total customers
	_ = s.pool.QueryRow(ctx, 
		"SELECT COUNT(*) FROM customers WHERE academy_id = $1", 
		academyUUID,
	).Scan(&stats.TotalCustomers)

	// Total employees
	_ = s.pool.QueryRow(ctx, 
		"SELECT COUNT(*) FROM employees WHERE academy_id = $1", 
		academyUUID,
	).Scan(&stats.TotalEmployees)

	// Total invoices
	_ = s.pool.QueryRow(ctx, 
		"SELECT COUNT(*) FROM invoices WHERE academy_id = $1", 
		academyUUID,
	).Scan(&stats.TotalInvoices)

	// Total revenue (sum of paid invoices)
	var totalRevenue pgtype.Numeric
	_ = s.pool.QueryRow(ctx, 
		"SELECT COALESCE(SUM(total), 0) FROM invoices WHERE academy_id = $1 AND status = 'paid'", 
		academyUUID,
	).Scan(&totalRevenue)
	if totalRevenue.Valid {
		float8Val, _ := totalRevenue.Float64Value()
		stats.TotalRevenue = float8Val.Float64
	}

	// Pending Amount (sum of unpaid invoices)
	var pendingAmount pgtype.Numeric
	_ = s.pool.QueryRow(ctx, 
		"SELECT COALESCE(SUM(total), 0) FROM invoices WHERE academy_id = $1 AND status = 'unpaid'", 
		academyUUID,
	).Scan(&pendingAmount)
	if pendingAmount.Valid {
		float8Val, _ := pendingAmount.Float64Value()
		stats.PendingAmount = float8Val.Float64
	}

	// Invoice counts by status
	_ = s.pool.QueryRow(ctx, 
		"SELECT COUNT(*) FROM invoices WHERE academy_id = $1 AND status = 'unpaid'", 
		academyUUID,
	).Scan(&stats.PendingInvoices)

	_ = s.pool.QueryRow(ctx, 
		"SELECT COUNT(*) FROM invoices WHERE academy_id = $1 AND status = 'paid'", 
		academyUUID,
	).Scan(&stats.PaidInvoices)

	_ = s.pool.QueryRow(ctx, 
		"SELECT COUNT(*) FROM invoices WHERE academy_id = $1 AND status = 'overdue'", 
		academyUUID,
	).Scan(&stats.OverdueInvoices)

	// Recent customers (last 30 days)
	_ = s.pool.QueryRow(ctx, 
		"SELECT COUNT(*) FROM customers WHERE academy_id = $1 AND created_at >= NOW() - INTERVAL '30 days'", 
		academyUUID,
	).Scan(&stats.RecentCustomers)

	// Monthly revenue (current month)
	var monthlyRevenue pgtype.Numeric
	_ = s.pool.QueryRow(ctx, 
		`SELECT COALESCE(SUM(total), 0) FROM invoices 
		 WHERE academy_id = $1 AND status = 'paid' 
		 AND EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM NOW())
		 AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW())`, 
		academyUUID,
	).Scan(&monthlyRevenue)
	if monthlyRevenue.Valid {
		float8Val, _ := monthlyRevenue.Float64Value()
		stats.MonthlyRevenue = float8Val.Float64
	}

	respondJSON(w, http.StatusOK, stats)
}
