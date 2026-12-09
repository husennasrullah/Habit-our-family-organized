package services

import (
	"testing"
	"time"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/prayer"
)

func TestCanLogFor(t *testing.T) {
	cases := []struct {
		actor  string
		self   bool
		target string
		want   bool
	}{
		{"admin", true, "admin", true},
		{"child", true, "child", true},
		{"view_only", true, "view_only", false},
		{"admin", false, "child", true},
		{"member", false, "child", true},
		{"member", false, "admin", false},
		{"child", false, "child", false},
		{"admin", false, "", false}, // bukan anggota keluarga ini
	}
	for _, tc := range cases {
		if got := canLogFor(tc.actor, tc.self, tc.target); got != tc.want {
			t.Errorf("%s self=%v → %s: %v, ingin %v", tc.actor, tc.self, tc.target, got, tc.want)
		}
	}
}

func TestPrayerTimesAdjustments(t *testing.T) {
	s := defaultIbadahSetting([16]byte{})
	day := time.Date(2026, 12, 9, 0, 0, 0, 0, time.UTC)
	base := PrayerTimes(s, day)
	s.AdjSubuh, s.AdjMaghrib = 2, -1
	adj := PrayerTimes(s, day)
	if adj["subuh"].Sub(base["subuh"]) != 2*time.Minute || adj["imsak"].Sub(base["imsak"]) != 2*time.Minute {
		t.Fatal("koreksi subuh harus ikut menggeser imsak")
	}
	if base["maghrib"].Sub(adj["maghrib"]) != time.Minute || !adj["dzuhur"].Equal(base["dzuhur"]) {
		t.Fatal("koreksi hanya untuk waktu yang diatur")
	}
}

func TestLocalTodayUsesFamilyZone(t *testing.T) {
	s := models.IbadahSetting{Timezone: "Asia/Jayapura"}
	// 16:30 UTC = 23:30 WIB (masih 9 Des) = 01:30 WIT (sudah 10 Des).
	now := time.Date(2026, 12, 9, 16, 30, 0, 0, time.UTC)
	if got := LocalToday(s, now).Format("2006-01-02"); got != "2026-12-10" {
		t.Fatalf("WIT: %s", got)
	}
	s.Timezone = "Asia/Jakarta"
	if got := LocalToday(s, now).Format("2006-01-02"); got != "2026-12-09" {
		t.Fatalf("WIB: %s", got)
	}
}

func TestZoneMatchesIndonesianCities(t *testing.T) {
	wib, wita, wit := prayer.Zones[0], prayer.Zones[1], prayer.Zones[2]
	valid := []struct {
		name string
		lng  float64
		zone prayer.Zone
	}{
		{"Sabang", 95.32, wib}, {"Jakarta", 106.83, wib}, {"Palangka Raya", 113.91, wib},
		{"Denpasar", 115.21, wita}, {"Manado", 124.84, wita}, {"Kupang", 123.61, wita},
		{"Sorong", 131.26, wit}, {"Merauke", 140.4, wit}, {"Jayapura", 140.72, wit},
	}
	for _, c := range valid {
		if !zoneMatches(c.lng, c.zone) {
			t.Errorf("%s %s harus diterima", c.name, c.zone.Label)
		}
	}
	invalid := []struct {
		name string
		lng  float64
		zone prayer.Zone
	}{
		{"Makassar", 119.43, wib}, {"Jayapura", 140.72, wita}, {"Medan", 98.67, wita}, {"Ambon", 128.18, wib},
	}
	for _, c := range invalid {
		if zoneMatches(c.lng, c.zone) {
			t.Errorf("%s %s harus ditolak", c.name, c.zone.Label)
		}
	}
}
