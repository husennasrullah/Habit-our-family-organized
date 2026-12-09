package middleware

import (
	"context"
	"encoding/json"
	"errors"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"keluarga-app/backend/internal/models"
	jwtpkg "keluarga-app/backend/pkg/jwt"
)

type memTickets struct {
	mu sync.Mutex
	m  map[string][]byte
}

func (s *memTickets) Put(_ context.Context, k string, v []byte, _ time.Duration) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.m[k] = v
	return nil
}
func (s *memTickets) Take(_ context.Context, k string) ([]byte, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	v, ok := s.m[k]
	if !ok {
		return nil, errors.New("missing")
	}
	delete(s.m, k)
	return v, nil
}

func ticketApp(store WSTicketStore, member *models.FamilyMember, validateErr error, userID, sessionID, familyID uuid.UUID) *fiber.App {
	app := fiber.New()
	app.Post("/ticket", func(c *fiber.Ctx) error {
		c.Locals("user_id", userID)
		c.Locals("session_id", sessionID)
		c.Locals("family_id", familyID)
		return c.Next()
	}, IssueWSTicket(store))
	app.Get("/ws", WSTicketAuth(store, func(cl *jwtpkg.Claims) (*models.FamilyMember, error) {
		if cl.UserID != userID || cl.SessionID != sessionID || cl.TokenType != "access" {
			return nil, jwtpkg.ErrSessionInvalid
		}
		return member, validateErr
	}), func(c *fiber.Ctx) error {
		return c.SendString(c.Locals("family_id").(uuid.UUID).String() + "|" + c.Locals("role").(string))
	})
	return app
}

func issue(t *testing.T, app *fiber.App) (int, string) {
	t.Helper()
	res, err := app.Test(httptest.NewRequest("POST", "/ticket", nil))
	if err != nil {
		t.Fatal(err)
	}
	var body struct {
		Data struct {
			Ticket string `json:"ticket"`
		} `json:"data"`
	}
	_ = json.NewDecoder(res.Body).Decode(&body)
	return res.StatusCode, body.Data.Ticket
}

func TestWSTicketIsSingleUseAndUsesCurrentMembership(t *testing.T) {
	user, session, family := uuid.New(), uuid.New(), uuid.New()
	store := &memTickets{m: map[string][]byte{}}
	member := &models.FamilyMember{Role: "child", FamilyID: &family}
	app := ticketApp(store, member, nil, user, session, family)

	status, ticket := issue(t, app)
	if status != 200 || len(ticket) != 64 {
		t.Fatalf("issue: status %d ticket %q", status, ticket)
	}
	res, _ := app.Test(httptest.NewRequest("GET", "/ws?ticket="+ticket, nil))
	if res.StatusCode != 200 {
		t.Fatalf("first use: %d", res.StatusCode)
	}
	buf := make([]byte, 128)
	n, _ := res.Body.Read(buf)
	if got := string(buf[:n]); got != family.String()+"|child" {
		t.Fatalf("locals = %q", got)
	}
	res, _ = app.Test(httptest.NewRequest("GET", "/ws?ticket="+ticket, nil))
	if res.StatusCode != 401 {
		t.Fatalf("reuse must fail, got %d", res.StatusCode)
	}
}

func TestWSTicketRejectsBadInputAndEndedSessions(t *testing.T) {
	user, session, family := uuid.New(), uuid.New(), uuid.New()
	store := &memTickets{m: map[string][]byte{}}

	noFamily := ticketApp(store, nil, nil, user, session, uuid.Nil)
	if status, _ := issue(t, noFamily); status != 400 {
		t.Fatalf("no family issue: %d", status)
	}

	ended := ticketApp(store, nil, jwtpkg.ErrSessionInvalid, user, session, family)
	_, ticket := issue(t, ended)
	for _, q := range []string{"", "?ticket=short", "?ticket=" + ticket} {
		res, _ := ended.Test(httptest.NewRequest("GET", "/ws"+q, nil))
		if res.StatusCode != 401 {
			t.Fatalf("%q: got %d", q, res.StatusCode)
		}
	}

	left := ticketApp(store, &models.FamilyMember{Role: "member"}, nil, user, session, family)
	_, ticket = issue(t, left)
	if res, _ := left.Test(httptest.NewRequest("GET", "/ws?ticket="+ticket, nil)); res.StatusCode != 401 {
		t.Fatalf("member without family: %d", res.StatusCode)
	}

	down := ticketApp(store, nil, errors.New("db down"), user, session, family)
	_, ticket = issue(t, down)
	if res, _ := down.Test(httptest.NewRequest("GET", "/ws?ticket="+ticket, nil)); res.StatusCode != 503 {
		t.Fatalf("db error: %d", res.StatusCode)
	}
}

func TestRequireRoleBlocksChildFromAdultRoutes(t *testing.T) {
	for role, want := range map[string]int{"admin": 200, "member": 200, "child": 403, "view_only": 403} {
		app := fiber.New()
		app.Get("/", func(c *fiber.Ctx) error { c.Locals("role", role); return c.Next() },
			RequireRole("admin", "member"), func(c *fiber.Ctx) error { return c.SendStatus(200) })
		res, _ := app.Test(httptest.NewRequest("GET", "/", nil))
		if res.StatusCode != want {
			t.Errorf("%s: got %d want %d", role, res.StatusCode, want)
		}
	}
}
