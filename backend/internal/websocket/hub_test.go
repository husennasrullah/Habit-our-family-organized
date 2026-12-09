package websocket

import (
	"encoding/json"
	"net/http/httptest"
	"testing"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

func TestNotifyBroadcastsSuccessfulWritesToOwnFamilyOnly(t *testing.T) {
	hub := NewHub()
	family, other := uuid.New(), uuid.New()
	mine := &Client{FamilyID: family, send: make(chan []byte, 8)}
	theirs := &Client{FamilyID: other, send: make(chan []byte, 8)}
	hub.Register(mine)
	hub.Register(theirs)

	app := fiber.New()
	app.Use(func(c *fiber.Ctx) error { c.Locals("family_id", family); return c.Next() }, hub.Notify("events"))
	app.All("/ok", func(c *fiber.Ctx) error { return c.SendStatus(201) })
	app.All("/bad", func(c *fiber.Ctx) error { return c.SendStatus(400) })
	app.All("/err", func(c *fiber.Ctx) error { return fiber.ErrInternalServerError })

	for _, req := range [][2]string{{"GET", "/ok"}, {"POST", "/bad"}, {"DELETE", "/err"}} {
		_, _ = app.Test(httptest.NewRequest(req[0], req[1], nil))
	}
	if len(mine.send) != 0 {
		t.Fatalf("reads and failures must not broadcast, got %d", len(mine.send))
	}

	_, _ = app.Test(httptest.NewRequest("PATCH", "/ok", nil))
	if len(theirs.send) != 0 {
		t.Fatal("other family must not be notified")
	}
	if len(mine.send) != 1 {
		t.Fatalf("expected one message, got %d", len(mine.send))
	}
	var msg struct {
		Type     string `json:"type"`
		FamilyID string `json:"family_id"`
		Payload  struct {
			Resource string `json:"resource"`
		} `json:"payload"`
	}
	if err := json.Unmarshal(<-mine.send, &msg); err != nil {
		t.Fatal(err)
	}
	if msg.Type != SyncMessageType || msg.FamilyID != family.String() || msg.Payload.Resource != "events" {
		t.Fatalf("unexpected message %+v", msg)
	}
}
