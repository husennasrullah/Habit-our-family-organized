package websocket

import (
	"encoding/json"
	"log"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/websocket/v2"
	"github.com/google/uuid"
)

// Message adalah format pesan WebSocket standar
type Message struct {
	Type     string          `json:"type"`
	FamilyID string          `json:"family_id"`
	Payload  json.RawMessage `json:"payload"`
}

// Client merepresentasikan satu koneksi WebSocket
type Client struct {
	FamilyID uuid.UUID
	UserID   uuid.UUID
	conn     *websocket.Conn
	send     chan []byte
}

// Hub mengelola semua koneksi WebSocket aktif
type Hub struct {
	mu      sync.RWMutex
	clients map[*Client]struct{}
}

var DefaultHub = NewHub()

func NewHub() *Hub {
	return &Hub{
		clients: make(map[*Client]struct{}),
	}
}

func (h *Hub) Register(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.clients[c] = struct{}{}
}

func (h *Hub) Unregister(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	delete(h.clients, c)
	close(c.send)
}

// BroadcastToFamily — kirim pesan ke semua member dalam satu family
func (h *Hub) BroadcastToFamily(familyID uuid.UUID, msgType string, payload interface{}) {
	data, err := json.Marshal(payload)
	if err != nil {
		log.Printf("ws: marshal error: %v", err)
		return
	}

	msg := Message{
		Type:     msgType,
		FamilyID: familyID.String(),
		Payload:  data,
	}
	raw, _ := json.Marshal(msg)

	h.mu.RLock()
	defer h.mu.RUnlock()
	for client := range h.clients {
		if client.FamilyID == familyID {
			select {
			case client.send <- raw:
			default:
				// channel penuh — skip
			}
		}
	}
}

// Handler — upgrade HTTP ke WebSocket dan mulai read/write loop
func Handler(hub *Hub) fiber.Handler {
	return websocket.New(func(conn *websocket.Conn) {
		userID, _ := conn.Locals("user_id").(uuid.UUID)
		familyID, _ := conn.Locals("family_id").(uuid.UUID)

		client := &Client{
			FamilyID: familyID,
			UserID:   userID,
			conn:     conn,
			send:     make(chan []byte, 64),
		}
		hub.Register(client)
		defer hub.Unregister(client)

		// Write goroutine — juga mengirim ping agar proxy tidak memutus koneksi yang sepi.
		go func() {
			ping := time.NewTicker(pingInterval)
			defer ping.Stop()
			for {
				select {
				case msg, ok := <-client.send:
					if !ok {
						return
					}
					if err := conn.WriteMessage(websocket.TextMessage, msg); err != nil {
						_ = conn.Close()
						return
					}
				case <-ping.C:
					if err := conn.WriteControl(websocket.PingMessage, nil, time.Now().Add(10*time.Second)); err != nil {
						_ = conn.Close()
						return
					}
				}
			}
		}()

		// Read loop — baca pesan dari client (ping/pong)
		for {
			if _, _, err := conn.ReadMessage(); err != nil {
				break
			}
		}
	})
}

const pingInterval = 30 * time.Second

// SyncMessageType dikirim setelah data keluarga berubah. Payload hanya berisi
// nama resource, bukan datanya, sehingga klien mengambil ulang lewat API biasa
// dengan pemeriksaan peran yang sama.
const SyncMessageType = "sync"

// Notify — middleware route group: setelah request tulis (POST/PUT/PATCH/DELETE)
// berhasil, beri tahu anggota keluarga lain bahwa resource ini berubah.
func (h *Hub) Notify(resource string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		if err := c.Next(); err != nil {
			return err
		}
		switch c.Method() {
		case fiber.MethodGet, fiber.MethodHead, fiber.MethodOptions:
			return nil
		}
		if status := c.Response().StatusCode(); status < 200 || status >= 300 {
			return nil
		}
		if familyID, _ := c.Locals("family_id").(uuid.UUID); familyID != uuid.Nil {
			h.BroadcastToFamily(familyID, SyncMessageType, fiber.Map{"resource": resource})
		}
		return nil
	}
}
