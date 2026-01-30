package api

import (
	"encoding/json"
	"net/http"

	"github.com/jackc/pgx/v5/pgtype"
)

type SettingsResponse struct {
	AcademyID       string `json:"academy_id"`
	CompanyName     string `json:"company_name"`
	CompanyEmail    string `json:"company_email"`
	CompanyPhone    string `json:"company_phone"`
	CompanyAddress  string `json:"company_address"`
	CompanyLogo     string `json:"company_logo"`
	TaxRate         float64 `json:"tax_rate"`
	Currency        string `json:"currency"`
	InvoicePrefix   string `json:"invoice_prefix"`
	PaymentTerms    string `json:"payment_terms"`
}

type SettingsUpdateRequest struct {
	CompanyName    string  `json:"company_name"`
	CompanyEmail   string  `json:"company_email"`
	CompanyPhone   string  `json:"company_phone"`
	CompanyAddress string  `json:"company_address"`
	CompanyLogo    string  `json:"company_logo"`
	TaxRate        float64 `json:"tax_rate"`
	Currency       string  `json:"currency"`
	InvoicePrefix  string  `json:"invoice_prefix"`
	PaymentTerms   string  `json:"payment_terms"`
}

func (s *Server) GetSettings(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	// Get academy settings (or return defaults if not set)
	query := `SELECT academy_id, company_name, company_email, company_phone, company_address, 
			  company_logo, tax_rate, currency, invoice_prefix, payment_terms 
			  FROM academy_settings WHERE academy_id = $1`

	var companyName, companyEmail, companyPhone, companyAddress, companyLogo string
	var currency, invoicePrefix, paymentTerms string
	var taxRate pgtype.Numeric
	var academyID pgtype.UUID

	err := s.pool.QueryRow(ctx, query, academyUUID).Scan(
		&academyID, &companyName, &companyEmail, &companyPhone, &companyAddress,
		&companyLogo, &taxRate, &currency, &invoicePrefix, &paymentTerms,
	)

	// If no settings exist, return defaults
	if err != nil {
		respondJSON(w, http.StatusOK, SettingsResponse{
			AcademyID:      academyIDStr,
			CompanyName:    "My Academy",
			CompanyEmail:   "",
			CompanyPhone:   "",
			CompanyAddress: "",
			CompanyLogo:    "",
			TaxRate:        0.0,
			Currency:       "USD",
			InvoicePrefix:  "INV",
			PaymentTerms:   "Net 30",
		})
		return
	}

	rate, _ := taxRate.Float64Value()
	respondJSON(w, http.StatusOK, SettingsResponse{
		AcademyID:      academyIDStr,
		CompanyName:    companyName,
		CompanyEmail:   companyEmail,
		CompanyPhone:   companyPhone,
		CompanyAddress: companyAddress,
		CompanyLogo:    companyLogo,
		TaxRate:        rate.Float64,
		Currency:       currency,
		InvoicePrefix:  invoicePrefix,
		PaymentTerms:   paymentTerms,
	})
}

func (s *Server) UpdateSettings(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	academyIDStr, ok := ctx.Value("academy_id").(string)
	if !ok {
		respondError(w, http.StatusUnauthorized, "Academy ID missing")
		return
	}

	var req SettingsUpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	var academyUUID pgtype.UUID
	_ = academyUUID.Scan(academyIDStr)

	// Upsert settings
	query := `INSERT INTO academy_settings 
			  (academy_id, company_name, company_email, company_phone, company_address, 
			   company_logo, tax_rate, currency, invoice_prefix, payment_terms) 
			  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
			  ON CONFLICT (academy_id) DO UPDATE SET
			  company_name = EXCLUDED.company_name,
			  company_email = EXCLUDED.company_email,
			  company_phone = EXCLUDED.company_phone,
			  company_address = EXCLUDED.company_address,
			  company_logo = EXCLUDED.company_logo,
			  tax_rate = EXCLUDED.tax_rate,
			  currency = EXCLUDED.currency,
			  invoice_prefix = EXCLUDED.invoice_prefix,
			  payment_terms = EXCLUDED.payment_terms,
			  updated_at = NOW()`

	_, err := s.pool.Exec(ctx, query,
		academyUUID,
		req.CompanyName,
		req.CompanyEmail,
		req.CompanyPhone,
		req.CompanyAddress,
		req.CompanyLogo,
		req.TaxRate,
		req.Currency,
		req.InvoicePrefix,
		req.PaymentTerms,
	)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update settings: "+err.Error())
		return
	}

	respondJSON(w, http.StatusOK, SettingsResponse{
		AcademyID:      academyIDStr,
		CompanyName:    req.CompanyName,
		CompanyEmail:   req.CompanyEmail,
		CompanyPhone:   req.CompanyPhone,
		CompanyAddress: req.CompanyAddress,
		CompanyLogo:    req.CompanyLogo,
		TaxRate:        req.TaxRate,
		Currency:       req.Currency,
		InvoicePrefix:  req.InvoicePrefix,
		PaymentTerms:   req.PaymentTerms,
	})
}
