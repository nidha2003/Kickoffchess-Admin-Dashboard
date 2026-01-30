package auth

import (
	"context"
	"net/http"
	"strings"

	"log/slog"
)

type JWTMiddleware struct{}

func NewJWTMiddleware() *JWTMiddleware {
	return &JWTMiddleware{}
}

// Verify validates our custom JWT tokens
func (m *JWTMiddleware) Verify(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		
		if authHeader == "" {
			http.Error(w, "Missing Authorization Header", http.StatusUnauthorized)
			return
		}

		tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
		if tokenStr == authHeader {
			http.Error(w, "Invalid Bearer Token Format", http.StatusUnauthorized)
			return
		}

		// Validate the JWT token
		claims, err := ValidateToken(tokenStr)
		if err != nil {
			slog.Warn("Invalid Token", "error", err)
			http.Error(w, "Invalid Token", http.StatusUnauthorized)
			return
		}

		// Inject academy_id into context
		ctx := context.WithValue(r.Context(), "academy_id", claims.AcademyID.String())
		
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}
