# Testing the Backend

Since this is a new Go backend, you need to set up the environment before you can run it.

## 1. Install Prerequisites
You need **Go** (Golang) installed on your machine.
- **Mac (Homebrew):** `brew install go`
- **Manual:** Download from [go.dev/dl](https://go.dev/dl/)

Verify installation:
```bash
go version
# Should print something like "go version go1.22.x ..."
```

## 2. Setup Database
1.  Copy `.env.example` to `.env`.
2.  Fill in `DATABASE_URL` and `JWKS_URL` from your Supabase dashboard.
3.  Run the migration SQL in Supabase SQL Editor:
    - Open `backend/migrations/001_initial_schema.sql`
    - Copy/Paste into Supabase SQL Editor and Run.

## 3. Run the Backend
Open a terminal in the `backend/` directory:
```bash
# Install dependencies
go mod tidy

# Run the server
go run cmd/api/main.go
```
You should see:
> "Connected to Database"
> "Starting server port=8080"

## 4. Verify with Curl
Open a separate terminal to test the API.

### A. Health Check (404 for now, or check logs)
```bash
curl -I http://localhost:8080/api/v1/customers
```
*Note: This will return 401 Unauthorized because we enabled JWT Auth!*

### B. Test with a Token
To truly test, you need a valid Supabase JWT.
1.  Log in to your Frontend.
2.  Grab the `access_token` from LocalStorage (`sb-[ref]-auth-token`).
3.  Run:
```bash
TOKEN="your_jwt_here"

curl -H "Authorization: Bearer $TOKEN" \
     http://localhost:8080/api/v1/customers
```

## 5. Running Full Stack
1.  **Terminal 1 (Backend):** `cd backend && go run cmd/api/main.go`
2.  **Terminal 2 (Frontend):** `npm run dev`
