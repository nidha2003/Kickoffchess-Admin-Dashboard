#!/bin/bash
set -e

BASE_URL="http://localhost:8080/api/v1"
PASSCODE="2441794"

echo "Logging in..."
TOKEN=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"passcode\": \"$PASSCODE\"}" | jq -r .token)

if [ "$TOKEN" == "null" ] || [ -z "$TOKEN" ]; then
  echo "Login failed"
  exit 1
fi

echo "Token: $TOKEN"

echo -e "\n\nTesting Employees..."
# Create Employee
EMPLOYEE_ID=$(curl -s -X POST $BASE_URL/employees \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Employee",
    "email": "test@example.com",
    "designation": "Coach",
    "hourly_rate": 100,
    "pan": "ABCDE1234F",
    "bank_account": "1234567890",
    "ifsc": "SBIN0001234"
  }' | jq -r .id)

echo "Created Employee ID: $EMPLOYEE_ID"

# List Employees
echo "Listing Employees..."
curl -s -X GET "$BASE_URL/employees?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN" | jq .

echo -e "\n\nTesting Services..."
# Create Service
SERVICE_ID=$(curl -s -X POST $BASE_URL/services \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Chess Coaching",
    "description": "Advanced lessons",
    "currency": "USD",
    "base_price": 50
  }' | jq -r .id)

echo "Created Service ID: $SERVICE_ID"

# List Services
echo "Listing Services..."
curl -s -X GET "$BASE_URL/services" \
  -H "Authorization: Bearer $TOKEN" | jq .

echo -e "\n\nTesting Customers..."
# Create Customer
CUSTOMER_ID=$(curl -s -X POST $BASE_URL/customers \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Student",
    "email": "student@example.com",
    "service_id": "'$SERVICE_ID'",
    "age": 10
  }' | jq -r .id)
  
echo "Created Customer ID: $CUSTOMER_ID"

echo -e "\n\nTesting Reports..."
# Create Report
REPORT_ID=$(curl -s -X POST $BASE_URL/reports \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "'$CUSTOMER_ID'",
    "report_date": "2026-01-31",
    "progress_notes": "Good progress",
    "lichess_rating": 1500,
    "games_played": 10,
    "improvements": "Tactics",
    "recommendations": "Solve puzzles",
    "metrics": {
       "stats": { "win_rate": 55 },
       "rating_history": [[2024, 0, 1, 1400], [2024, 0, 15, 1450]]
    }
  }' | jq -r .id)

echo "Created Report ID: $REPORT_ID"

# List Reports
echo "Listing Reports..."
curl -s -X GET "$BASE_URL/reports" \
  -H "Authorization: Bearer $TOKEN" | jq .

echo "Done."
