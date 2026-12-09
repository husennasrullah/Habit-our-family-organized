package scheduler

import (
	"encoding/json"
	"strings"
	"testing"
	"time"

	"keluarga-app/backend/internal/models"
)

func TestShouldRemindOnKeyDaysOnly(t *testing.T) {
	want := map[int]bool{5: false, 3: true, 2: false, 1: true, 0: true, -1: true, -2: false, -7: true, -8: false, -14: true}
	for days, w := range want {
		if got := shouldRemind(days, 3); got != w {
			t.Errorf("days %d: got %v", days, got)
		}
	}
}

func TestBuildBillReminderSummarisesDueBills(t *testing.T) {
	now := time.Date(2026, 12, 9, 7, 0, 0, 0, wib)
	bills := []models.Bill{
		{Name: "PLN", Amount: 450000, NextDueDate: "2026-12-10", ReminderDays: 3, IsActive: true},
		{Name: "BPJS", Amount: 150000, NextDueDate: "2026-12-08T00:00:00Z", ReminderDays: 3, IsActive: true},
		{Name: "Internet", Amount: 350000, NextDueDate: "2026-12-11", ReminderDays: 3, IsActive: true}, // H-2: diam
		{Name: "SPP", Amount: 900000, NextDueDate: "2026-12-09", ReminderDays: 3, IsActive: false},     // dijeda
	}
	raw, ok := buildBillReminder(bills, now)
	if !ok {
		t.Fatal("expected reminder")
	}
	var p map[string]string
	if err := json.Unmarshal([]byte(raw), &p); err != nil {
		t.Fatal(err)
	}
	if p["title"] != "1 tagihan lewat jatuh tempo" || p["url"] != "/bills" {
		t.Fatalf("title/url: %v", p)
	}
	for _, s := range []string{"PLN jatuh tempo besok (Rp 450.000)", "BPJS terlambat 1 hari (Rp 150.000)"} {
		if !strings.Contains(p["body"], s) {
			t.Errorf("body missing %q: %s", s, p["body"])
		}
	}
	if strings.Contains(p["body"], "Internet") || strings.Contains(p["body"], "SPP") {
		t.Errorf("unexpected entries: %s", p["body"])
	}
	if _, ok := buildBillReminder(bills[2:], now); ok {
		t.Fatal("nothing to remind")
	}
}

func TestRupiahFormatting(t *testing.T) {
	for in, want := range map[float64]string{0: "Rp 0", 999: "Rp 999", 1000: "Rp 1.000", 1250000.4: "Rp 1.250.000"} {
		if got := rupiah(in); got != want {
			t.Errorf("%v: %s", in, got)
		}
	}
}
