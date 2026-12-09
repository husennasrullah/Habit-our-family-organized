package scheduler

import (
	"encoding/json"
	"strings"
	"testing"
	"time"

	"keluarga-app/backend/internal/models"

	"github.com/google/uuid"
)

func TestBuildTaskReminder(t *testing.T) {
	kid, parent := uuid.New(), uuid.New()
	now := time.Date(2026, 12, 9, 0, 0, 0, 0, time.UTC) // 07:00 WIB
	late, today := "2026-12-07", "2026-12-09"
	tasks := []models.Task{
		{Title: "Buang sampah", AssignedTo: &kid, DueDate: &late},
		{Title: "Cuci piring", AssignedTo: &kid, DueDate: &today},
		{Title: "Bayar iuran", AssignedTo: &parent, DueDate: &today},
		{Title: "Siram tanaman", DueDate: &today},
	}
	payload, ok := buildTaskReminder(tasks, kid, false, 2, now)
	var msg map[string]string
	json.Unmarshal([]byte(payload), &msg)
	if !ok || msg["title"] != "Tugasmu hari ini · 1 terlambat" || !strings.Contains(msg["body"], "Buang sampah (terlambat)") ||
		strings.Contains(msg["body"], "Bayar") || strings.Contains(msg["body"], "belum dibagikan") || strings.Contains(msg["body"], "menunggu") {
		t.Fatalf("child reminder: %v %s", ok, payload)
	}
	payload, ok = buildTaskReminder(tasks, parent, true, 2, now)
	json.Unmarshal([]byte(payload), &msg)
	if !ok || msg["title"] != "Tugasmu hari ini" || !strings.Contains(msg["body"], "Bayar iuran") ||
		!strings.Contains(msg["body"], "1 tugas belum dibagikan") || !strings.Contains(msg["body"], "2 tugas anak menunggu dicek") || msg["url"] != "/tasks" {
		t.Fatalf("parent reminder: %s", payload)
	}
	if _, ok := buildTaskReminder(nil, kid, false, 0, now); ok {
		t.Fatal("empty reminder sent")
	}
}
