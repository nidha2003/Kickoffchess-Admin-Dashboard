package api

import (
	"encoding/json"
	"net/http"
	"os"

	"invoice-generator-backend/internal/auth"

	"github.com/google/uuid"
)

type LoginRequest struct {
	Passcode string `json:"passcode"`
}

type LoginResponse struct {
	Token     string `json:"token"`
	AcademyID string `json:"academy_id"`
	Name      string `json:"name"`
}

// HandleLogin validates passcode and returns JWT token
func HandleLogin(w http.ResponseWriter, r *http.Request) {
	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Get passcode from environment (default to 2441794)
	expectedPasscode := os.Getenv("AUTH_PASSCODE")
	if expectedPasscode == "" {
		expectedPasscode = "2441794"
	}

	// Validate passcode
	if req.Passcode != expectedPasscode {
		http.Error(w, "Invalid passcode", http.StatusUnauthorized)
		return
	}

	// Generate JWT token for default academy
	academyID := uuid.MustParse("00000000-0000-0000-0000-000000000000")
	token, err := auth.GenerateToken(academyID)
	if err != nil {
		http.Error(w, "Failed to generate token", http.StatusInternalServerError)
		return
	}

	// Return token and academy info
	response := LoginResponse{
		Token:     token,
		AcademyID: academyID.String(),
		Name:      "Dev Academy",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}
