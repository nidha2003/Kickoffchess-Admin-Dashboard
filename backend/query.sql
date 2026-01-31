-- name: CreateCustomer :one
INSERT INTO customers (
    academy_id, name, email, lichess_username, phone, address, 
    parent_name, age, country, timezone, whatsapp_number, service_id
)
VALUES (
    $1, $2, $3, $4, $5, $6, 
    $7, $8, $9, $10, $11, $12
)
RETURNING *;

-- name: GetCustomer :one
SELECT * FROM customers
WHERE id = $1 AND academy_id = $2;

-- name: ListCustomers :many
SELECT * FROM customers
WHERE academy_id = $1
ORDER BY created_at DESC;

-- name: CreateInvoice :one
INSERT INTO invoices (
    academy_id, customer_id, number, date, due_date, status, 
    subtotal, tax_rate, tax_amount, total, notes
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
) RETURNING *;

-- name: CreateInvoiceItem :one
INSERT INTO invoice_items (
    invoice_id, academy_id, description, quantity, price, amount
) VALUES (
    $1, $2, $3, $4, $5, $6
) RETURNING *;

-- name: GetInvoice :one
SELECT * FROM invoices
WHERE id = $1 AND academy_id = $2;

-- name: GetInvoiceItems :many
SELECT * FROM invoice_items
WHERE invoice_id = $1 AND academy_id = $2;

-- name: ListInvoices :many
SELECT * FROM invoices
WHERE academy_id = $1
ORDER BY date DESC;

-- name: GetNextInvoiceNumber :one
INSERT INTO invoice_counters (academy_id, last_number)
VALUES ($1, 1)
ON CONFLICT (academy_id) DO UPDATE
SET last_number = invoice_counters.last_number + 1
RETURNING last_number;
