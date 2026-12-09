package middleware

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"keluarga-app/backend/internal/models"
	jwtpkg "keluarga-app/backend/pkg/jwt"
)

// WSTicketTTL membatasi umur tiket: cukup untuk membuka koneksi, tidak untuk disimpan.
const WSTicketTTL = 30 * time.Second

// WSTicketStore menyimpan tiket WebSocket sekali pakai.
// Browser tidak bisa mengirim header Authorization saat membuka WebSocket,
// jadi klien menukar access token dengan tiket pendek ini lewat request biasa.
type WSTicketStore interface {
	Put(ctx context.Context, ticket string, data []byte, ttl time.Duration) error
	// Take mengambil sekaligus menghapus tiket; tiket yang tidak ada mengembalikan error.
	Take(ctx context.Context, ticket string) ([]byte, error)
}

type RedisWSTicketStore struct{ RDB *redis.Client }

func (s RedisWSTicketStore) Put(ctx context.Context, ticket string, data []byte, ttl time.Duration) error {
	return s.RDB.Set(ctx, "ws_ticket:"+ticket, data, ttl).Err()
}

func (s RedisWSTicketStore) Take(ctx context.Context, ticket string) ([]byte, error) {
	// GET+DEL dalam MULTI (atomik) — GETDEL butuh Redis ≥ 6.2.
	key := "ws_ticket:" + ticket
	var get *redis.StringCmd
	if _, err := s.RDB.TxPipelined(ctx, func(p redis.Pipeliner) error {
		get = p.Get(ctx, key)
		p.Del(ctx, key)
		return nil
	}); err != nil {
		return nil, err
	}
	return get.Bytes()
}

type wsTicket struct {
	UserID    uuid.UUID `json:"user_id"`
	SessionID uuid.UUID `json:"session_id"`
}

// IssueWSTicket — dipasang setelah auth middleware; mengembalikan tiket sekali pakai.
func IssueWSTicket(store WSTicketStore) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userID, _ := c.Locals("user_id").(uuid.UUID)
		sessionID, _ := c.Locals("session_id").(uuid.UUID)
		familyID, _ := c.Locals("family_id").(uuid.UUID)
		if familyID == uuid.Nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "belum bergabung ke keluarga"})
		}
		buf := make([]byte, 32)
		if _, err := rand.Read(buf); err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"message": "gagal membuat tiket"})
		}
		ticket := hex.EncodeToString(buf)
		data, _ := json.Marshal(wsTicket{UserID: userID, SessionID: sessionID})
		if err := store.Put(c.Context(), ticket, data, WSTicketTTL); err != nil {
			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{"message": "sinkronisasi belum tersedia; coba lagi"})
		}
		return c.JSON(fiber.Map{"data": fiber.Map{"ticket": ticket, "expires_in": int(WSTicketTTL.Seconds())}})
	}
}

// WSTicketAuth — memvalidasi tiket dari query ?ticket= pada upgrade WebSocket,
// lalu memeriksa ulang sesi sehingga peran dan keluarga selalu terbaru.
func WSTicketAuth(store WSTicketStore, validate func(*jwtpkg.Claims) (*models.FamilyMember, error)) fiber.Handler {
	return func(c *fiber.Ctx) error {
		ticket := c.Query("ticket")
		if len(ticket) != 64 {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"message": "tiket tidak valid", "code": "INVALID_TOKEN"})
		}
		raw, err := store.Take(c.Context(), ticket)
		if err != nil {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"message": "tiket tidak valid atau kedaluwarsa", "code": "INVALID_TOKEN"})
		}
		var t wsTicket
		if json.Unmarshal(raw, &t) != nil || t.UserID == uuid.Nil || t.SessionID == uuid.Nil {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"message": "tiket tidak valid", "code": "INVALID_TOKEN"})
		}
		claims := &jwtpkg.Claims{UserID: t.UserID, SessionID: t.SessionID, TokenType: "access"}
		member, err := validate(claims)
		if err != nil && !errors.Is(err, jwtpkg.ErrSessionInvalid) {
			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{"message": "sesi belum dapat diperiksa; coba lagi"})
		}
		if err != nil || member == nil || member.FamilyID == nil {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"message": "sesi berakhir; silakan masuk kembali", "code": "INVALID_TOKEN"})
		}
		c.Locals("session_id", t.SessionID)
		c.Locals("user_id", t.UserID)
		c.Locals("family_id", *member.FamilyID)
		c.Locals("role", member.Role)
		return c.Next()
	}
}
