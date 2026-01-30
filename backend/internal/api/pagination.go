package api

import (
	"fmt"
	"net/http"
	"strconv"
)

// PaginationParams holds pagination and filtering parameters
type PaginationParams struct {
	Page    int
	Limit   int
	Search  string
	SortBy  string
	Order   string
}

// PaginatedResponse wraps paginated data with metadata
type PaginatedResponse struct {
	Data       interface{} `json:"data"`
	Total      int         `json:"total"`
	Page       int         `json:"page"`
	Limit      int         `json:"limit"`
	TotalPages int         `json:"total_pages"`
}

// ParsePaginationParams extracts pagination parameters from request
func ParsePaginationParams(r *http.Request) PaginationParams {
	query := r.URL.Query()

	// Parse page (default: 1)
	page, _ := strconv.Atoi(query.Get("page"))
	if page < 1 {
		page = 1
	}

	// Parse limit (default: 20, max: 100)
	limit, _ := strconv.Atoi(query.Get("limit"))
	if limit < 1 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	// Parse search
	search := query.Get("search")

	// Parse sort
	sortBy := query.Get("sort_by")
	order := query.Get("order")
	if order != "asc" && order != "desc" {
		order = "desc"
	}

	return PaginationParams{
		Page:   page,
		Limit:  limit,
		Search: search,
		SortBy: sortBy,
		Order:  order,
	}
}

// BuildPaginationSQL generates SQL LIMIT and OFFSET clauses
func (p PaginationParams) BuildPaginationSQL() string {
	offset := (p.Page - 1) * p.Limit
	return fmt.Sprintf(" LIMIT %d OFFSET %d", p.Limit, offset)
}

// BuildOrderBySQL generates SQL ORDER BY clause
func (p PaginationParams) BuildOrderBySQL(defaultSort string, allowedFields map[string]string) string {
	// Check if sortBy is in allowed fields
	if sqlColumn, ok := allowedFields[p.SortBy]; ok {
		return fmt.Sprintf(" ORDER BY %s %s", sqlColumn, p.Order)
	}
	
	// Use default sort
	return fmt.Sprintf(" ORDER BY %s %s", defaultSort, p.Order)
}

// NewPaginatedResponse creates a paginated response
func NewPaginatedResponse(data interface{}, total int, params PaginationParams) PaginatedResponse {
	totalPages := (total + params.Limit - 1) / params.Limit
	
	return PaginatedResponse{
		Data:       data,
		Total:      total,
		Page:       params.Page,
		Limit:      params.Limit,
		TotalPages: totalPages,
	}
}
