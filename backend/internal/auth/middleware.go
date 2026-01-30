package auth

import (
	"context"

	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/lestrrat-go/jwx/v2/jwk"
	"github.com/lestrrat-go/jwx/v2/jwt"
)

type Middleware struct {
	jwksURL string
	cache   *jwk.Cache
	db      *pgxpool.Pool
	isDev   bool
}

func NewMiddleware(jwksURL string, db *pgxpool.Pool) *Middleware {
	ctx := context.Background()
	c := jwk.NewCache(ctx)
	
	// Register the JWKS URL to be fetched and cached
	if err := c.Register(jwksURL, jwk.WithMinRefreshInterval(15*time.Minute)); err != nil {
		slog.Error("Failed to register JWKS", "error", err)
	}

	return &Middleware{
		jwksURL: jwksURL,
		cache:   c,
		db:      db,
		isDev:   os.Getenv("ENV") == "development",
	}
}

// Verify validates the JWT and injects claims + Academy ID into context
func (m *Middleware) Verify(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if m.isDev && (authHeader == "" || strings.Contains(authHeader, "mock")) {
			slog.Info("Dev Mode: Bypassing Auth", "url", r.URL.Path)
			ctx := context.WithValue(r.Context(), "user_id", "dev-user-id")
			ctx = context.WithValue(ctx, "academy_id", "00000000-0000-0000-0000-000000000000") // nil UUID
			next.ServeHTTP(w, r.WithContext(ctx))
			return
		}

		if authHeader == "" {
			http.Error(w, "Missing Authorization Header", http.StatusUnauthorized)
			return
		}

		tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
		if tokenStr == authHeader {
			http.Error(w, "Invalid Bearer Token Format", http.StatusUnauthorized)
			return
		}

		// Retrieve JWKS from cache
		keyset, err := m.cache.Get(r.Context(), m.jwksURL)
		if err != nil {
			slog.Error("Failed to get JWKS keys", "error", err)
			http.Error(w, "Internal Server Error", http.StatusInternalServerError)
			return
		}

		// Parse and Verify Token
		token, err := jwt.Parse(
			[]byte(tokenStr),
			jwt.WithKeySet(keyset),
			jwt.WithValidate(true),
		)
		if err != nil {
			slog.Warn("Invalid Token", "error", err)
			http.Error(w, "Invalid Token", http.StatusUnauthorized)
			return
		}

		// Extract User ID (sub)
		userID := token.Subject()
		if userID == "" {
			http.Error(w, "Invalid Token Subject", http.StatusUnauthorized)
			return
		}

		// Look up Academy ID for this User
		// NOTE: In production, cache this look-up to avoid DB hit on every request.
		// Query: SELECT academy_id FROM academy_members WHERE user_id = $1
		var academyID string
		err = m.db.QueryRow(r.Context(), "SELECT academy_id FROM academy_members WHERE user_id = $1", userID).Scan(&academyID)
		if err != nil {
			slog.Warn("User not member of any academy", "userID", userID, "error", err)
			http.Error(w, "User not authorized for any academy", http.StatusForbidden)
			return
		}

		// Inject into Context
		ctx := context.WithValue(r.Context(), "user_id", userID)
		ctx = context.WithValue(ctx, "academy_id", academyID)
		// We also want to set claims for RLS if using SetConfig approach (optional here, handled in handler tx usually)
		
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}
