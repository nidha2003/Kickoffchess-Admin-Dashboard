package api

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"

	"github.com/jackc/pgx/v5/pgtype"

	"invoice-generator-backend/internal/db"
)

type CreateInvoiceRequest struct {
	CustomerID string        `json:"customer_id"`
	Date       string        `json:"date"` // YYYY-MM-DD
	Items      []InvoiceItem `json:"items"`
	TaxRate    float64       `json:"tax_rate"`
	Notes      string        `json:"notes"`
}

type InvoiceItem struct {
	Description string  `json:"description"`
	Quantity    float64 `json:"quantity"`
	Price       float64 `json:"price"`
}

type ListInvoicesResponse struct {
	Data   []db.Invoice `json:"data"`
	Cursor string       `json:"cursor,omitempty"`
}

func (s *Server) CreateInvoice(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr := ctx.Value("academy_id").(string)

	var req CreateInvoiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Body")
		return
	}

	// Start Transaction
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Tx Failed")
		return
	}
	defer tx.Rollback(ctx)

	qtx := s.queries.WithTx(tx)

	// UUIDs
	var academyUUID, customerUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)
	_ = customerUUID.Scan(req.CustomerID)

	// 1. Generate Invoice Number (Transactional)
	// Note: sqlc query GetNextInvoiceNumber handles the increment
	nextNum, err := qtx.GetNextInvoiceNumber(ctx, academyUUID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to generate invoice number")
		return
	}
	
	// Format: INV-{000} - In production, use more robust formatting
	invNumber := "INV-" + strconv.FormatInt(int64(nextNum), 10)

	// 2. Calculate Totals (Server Side!)
	var subtotal, totalTax, grandTotal float64
	for _, item := range req.Items {
		amt := item.Quantity * item.Price
		subtotal += amt
	}
	totalTax = subtotal * (req.TaxRate / 100)
	grandTotal = subtotal + totalTax

	// Parse Date
	dateTime, _ := time.Parse("2006-01-02", req.Date)
	pgDate := pgtype.Date{Time: dateTime, Valid: true}

	// 3. Insert Invoice
	// Using generic numeric helpers for pgtype (simple scanning for demo)
	inv, err := qtx.CreateInvoice(ctx, db.CreateInvoiceParams{
		AcademyID:   academyUUID,
		CustomerID:  customerUUID,
		Number:      invNumber,
		Date:        pgDate,
		Status:      db.InvoiceStatusDraft,
		Subtotal:    floatToNumeric(subtotal),
		TaxRate:     floatToNumeric(req.TaxRate),
		TaxAmount:   floatToNumeric(totalTax),
		Total:       floatToNumeric(grandTotal),
		Notes:       pgtype.Text{String: req.Notes, Valid: true},
	})
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Insert Invoice Failed: " + err.Error())
		return
	}

	// 4. Insert Items
	for _, item := range req.Items {
		amount := item.Quantity * item.Price
		_, err := qtx.CreateInvoiceItem(ctx, db.CreateInvoiceItemParams{
			InvoiceID:   inv.ID,
			AcademyID:   academyUUID,
			Description: item.Description,
			Quantity:    floatToNumeric(item.Quantity),
			Price:       floatToNumeric(item.Price),
			Amount:      floatToNumeric(amount),
		})
		if err != nil {
			respondError(w, http.StatusInternalServerError, "Insert Item Failed")
			return
		}
	}

	if err := tx.Commit(ctx); err != nil {
		respondError(w, http.StatusInternalServerError, "Commit Failed")
		return
	}

	respondJSON(w, http.StatusCreated, inv)
}

type InvoiceWithCustomer struct {
	ID            pgtype.UUID    `json:"id"`
	InvoiceNumber string         `json:"invoice_number"`
	Date          pgtype.Date    `json:"date"`
	Total         float64        `json:"total"`
	Status        db.InvoiceStatus `json:"status"`
	CustomerID    pgtype.UUID    `json:"customer_id"`
	CustomerName  string         `json:"customer_name"`
}

func (s *Server) ListInvoices(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr := ctx.Value("academy_id").(string)
	
	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	// Custom query to get invoice with customer name
	query := `
		SELECT i.id, i.number, i.date, i.total, i.status, i.customer_id, c.name
		FROM invoices i
		LEFT JOIN customers c ON i.customer_id = c.id
		WHERE i.academy_id = $1
		ORDER BY i.created_at DESC
		LIMIT 50`

	rows, err := s.pool.Query(ctx, query, academyUUID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch invoices: " + err.Error())
		return
	}
	defer rows.Close()

	var invoices []InvoiceWithCustomer
	for rows.Next() {
		var i InvoiceWithCustomer
		var total pgtype.Numeric
		if err := rows.Scan(&i.ID, &i.InvoiceNumber, &i.Date, &total, &i.Status, &i.CustomerID, &i.CustomerName); err != nil {
			continue // Skip error rows for now
		}
		if total.Valid {
			f, _ := total.Float64Value()
			i.Total = f.Float64
		}
		invoices = append(invoices, i)
	}

	if invoices == nil {
		invoices = []InvoiceWithCustomer{}
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data": invoices,
	})
}

func (s *Server) GetInvoice(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr := ctx.Value("academy_id").(string)
	invIDStr := chi.URLParam(r, "id")

	var academyUUID, invUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)
	_ = invUUID.Scan(invIDStr)

	// Fetch API - in ideal world, use JOIN query.
	// Here: Two queries (or one if using pgx/scany)
	inv, err := s.queries.GetInvoice(ctx, db.GetInvoiceParams{ID: invUUID, AcademyID: academyUUID})
	if err != nil {
		respondError(w, http.StatusNotFound, "Invoice not found")
		return
	}
	
	// Fetch Items
	items, _ := s.queries.GetInvoiceItems(ctx, db.GetInvoiceItemsParams{InvoiceID: invUUID, AcademyID: academyUUID})

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"invoice": inv,
		"items":   items,
	})
}

func (s *Server) UpdateInvoice(w http.ResponseWriter, r *http.Request) {
	// TODO: Implement invoice update
	respondError(w, http.StatusNotImplemented, "Invoice update not yet implemented")
}

func (s *Server) DeleteInvoice(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	invoiceIDStr := chi.URLParam(r, "id")

	var invoiceUUID pgtype.UUID
	if err := invoiceUUID.Scan(invoiceIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Invoice ID")
		return
	}

	_, err := s.pool.Exec(ctx, "DELETE FROM invoices WHERE id = $1", invoiceUUID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete invoice")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// Helper
func floatToNumeric(f float64) pgtype.Numeric {
	var n pgtype.Numeric
	n.Scan(strconv.FormatFloat(f, 'f', 2, 64))
	return n
}
