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
	Currency   string        `json:"currency"`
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
	// Default currency
	currency := req.Currency
	if currency == "" {
		currency = "INR"
	}

	var invoiceID pgtype.UUID
	err = tx.QueryRow(ctx, `
		INSERT INTO invoices (
			academy_id, customer_id, number, date, status, 
			subtotal, tax_rate, tax_amount, discount, total, 
			notes, currency, created_at, updated_at
		) VALUES (
			$1, $2, $3, $4, $5, 
			$6, $7, $8, 0, $9, 
			$10, $11, NOW(), NOW()
		) RETURNING id
	`, 
		academyUUID, customerUUID, invNumber, pgDate, db.InvoiceStatusDraft,
		floatToNumeric(subtotal), floatToNumeric(req.TaxRate), floatToNumeric(totalTax), floatToNumeric(grandTotal),
		req.Notes, currency,
	).Scan(&invoiceID)

	inv := db.Invoice{
		ID: invoiceID,
		Number: invNumber,
		Total: floatToNumeric(grandTotal),
		Status: db.InvoiceStatusDraft,
		// Currency not in db.Invoice until regen, but returning partial is ok if frontend expects minimal or we adjust response
	}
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

	resp := map[string]interface{}{
		"id":             inv.ID,
		"invoice_number": inv.Number,
		"date":           inv.Date,
		"total":          inv.Total,
		"status":         inv.Status,
		"currency":       currency,
		"customer_id":    req.CustomerID,
		// Add other fields if necessary for frontend optimistic update
	}
	respondJSON(w, http.StatusCreated, resp)
}

type InvoiceWithCustomer struct {
	ID            pgtype.UUID    `json:"id"`
	InvoiceNumber string         `json:"invoice_number"`
	Date          pgtype.Date    `json:"date"`
	Total         float64        `json:"total"`
	Status        db.InvoiceStatus `json:"status"`
	CustomerID    pgtype.UUID    `json:"customer_id"`
	CustomerName  string         `json:"customer_name"`
	Currency      string         `json:"currency"`
}

func (s *Server) ListInvoices(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr := ctx.Value("academy_id").(string)
	
	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	// Custom query to get invoice with customer name
	query := `
		SELECT i.id, i.number, i.date, i.total, i.status, i.customer_id, c.name, i.currency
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
		if err := rows.Scan(&i.ID, &i.InvoiceNumber, &i.Date, &total, &i.Status, &i.CustomerID, &i.CustomerName, &i.Currency); err != nil {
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

	// Fetch Invoice with Customer Name, Address and Currency using Raw SQL
	var inv struct {
		ID            pgtype.UUID
		Number        string
		Date          pgtype.Date
		CustomerID    pgtype.UUID
		CustomerName  string
		CustomerAddress string
		Subtotal      pgtype.Numeric
		TaxRate       pgtype.Numeric
		TaxAmount     pgtype.Numeric
		Discount      pgtype.Numeric
		Total         pgtype.Numeric
		Notes         pgtype.Text
		Status        string
		Currency      string
	}

	err := s.pool.QueryRow(ctx, `
		SELECT i.id, i.number, i.date, i.customer_id, c.name, COALESCE(c.address, ''), 
		       i.subtotal, i.tax_rate, i.tax_amount, i.discount, i.total, 
			   i.notes, i.status, i.currency
		FROM invoices i
		JOIN customers c ON i.customer_id = c.id
		WHERE i.id = $1 AND i.academy_id = $2
	`, invUUID, academyUUID).Scan(
		&inv.ID, &inv.Number, &inv.Date, &inv.CustomerID, &inv.CustomerName, &inv.CustomerAddress,
		&inv.Subtotal, &inv.TaxRate, &inv.TaxAmount, &inv.Discount, &inv.Total,
		&inv.Notes, &inv.Status, &inv.Currency,
	)

	if err != nil {
		respondError(w, http.StatusNotFound, "Invoice not found: "+err.Error())
		return
	}
	
	// Fetch Items
	dbItems, _ := s.queries.GetInvoiceItems(ctx, db.GetInvoiceItemsParams{InvoiceID: invUUID, AcademyID: academyUUID})

	// Extract numeric values properly
	subtotal, _ := inv.Subtotal.Float64Value()
	taxRate, _ := inv.TaxRate.Float64Value()
	taxAmount, _ := inv.TaxAmount.Float64Value()
	discount, _ := inv.Discount.Float64Value()
	total, _ := inv.Total.Float64Value()

	// Transform items
	items := []map[string]interface{}{}
	for _, item := range dbItems {
		qty, _ := item.Quantity.Float64Value()
		price, _ := item.Price.Float64Value()
		amount, _ := item.Amount.Float64Value()
		items = append(items, map[string]interface{}{
			"id":          item.ID,
			"description": item.Description,
			"quantity":    qty.Float64,
			"rate":        price.Float64, // Frontend uses 'rate'
			"amount":      amount.Float64,
		})
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":             inv.ID,
		"invoice_number": inv.Number,
		"date":           inv.Date,
		"customer_id":    inv.CustomerID,
		"customer_name":  inv.CustomerName,
		"customer_address": inv.CustomerAddress,
		"items":          items,
		"sub_total":      subtotal.Float64,
		"tax_rate":       taxRate.Float64,
		"tax_amount":     taxAmount.Float64,
		"discount":       discount.Float64,
		"total":          total.Float64,
		"notes":          inv.Notes.String,
		"status":         inv.Status,
		"currency":       inv.Currency,
	})
}

func (s *Server) UpdateInvoice(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	invoiceIDStr := chi.URLParam(r, "id")

	var invoiceUUID pgtype.UUID
	if err := invoiceUUID.Scan(invoiceIDStr); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid Invoice ID")
		return
	}

	var req struct {
		Status   string        `json:"status"`
		Notes    string        `json:"notes"`
		TaxRate  float64       `json:"tax_rate"`
		Discount float64       `json:"discount"`
		Items    []InvoiceItem `json:"items"`
		Currency string        `json:"currency"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Tx Failed")
		return
	}
	defer tx.Rollback(ctx)
	qtx := s.queries.WithTx(tx)

	// Calculate totals
	var subtotal float64
	for _, item := range req.Items {
		subtotal += item.Quantity * item.Price
	}
	taxAmount := subtotal * (req.TaxRate / 100)
	total := subtotal - req.Discount + taxAmount

	// Default currency
	currency := req.Currency
	if currency == "" {
		currency = "INR"
	}

	// Update invoice header
	query := `UPDATE invoices SET status = $1, notes = $2, tax_rate = $3, discount = $4, subtotal = $5, tax_amount = $6, total = $7, currency = $8, updated_at = NOW() WHERE id = $9`
	_, err = tx.Exec(ctx, query,
		req.Status,
		toText(req.Notes),
		floatToNumeric(req.TaxRate),
		floatToNumeric(req.Discount),
		floatToNumeric(subtotal),
		floatToNumeric(taxAmount),
		floatToNumeric(total),
		currency,
		invoiceUUID,
	)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update invoice header: "+err.Error())
		return
	}

	// Clear existing items
	_, err = tx.Exec(ctx, "DELETE FROM invoice_items WHERE invoice_id = $1", invoiceUUID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to clear items: "+err.Error())
		return
	}

	// Insert items
	// Get AcademyID from context
	academyIDStr := ctx.Value("academy_id").(string)
	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	for _, item := range req.Items {
		amount := item.Quantity * item.Price
		_, err := qtx.CreateInvoiceItem(ctx, db.CreateInvoiceItemParams{
			InvoiceID:   invoiceUUID,
			AcademyID:   academyUUID,
			Description: item.Description,
			Quantity:    floatToNumeric(item.Quantity),
			Price:       floatToNumeric(item.Price),
			Amount:      floatToNumeric(amount),
		})
		if err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to insert item: "+err.Error())
			return
		}
	}

	if err := tx.Commit(ctx); err != nil {
		respondError(w, http.StatusInternalServerError, "Commit Failed")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"id":      invoiceUUID,
		"message": "Invoice updated successfully",
	})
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
