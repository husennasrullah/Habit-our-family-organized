package scheduler

import (
	"strings"
	"testing"
	"time"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/services"

	"github.com/google/uuid"
)

func jakartaSetting() models.IbadahSetting {
	return models.IbadahSetting{FamilyID: uuid.New(), City: "Jakarta", Latitude: -6.1754, Longitude: 106.8272, Timezone: "Asia/Jakarta"}
}

func at(s models.IbadahSetting, day time.Time, name string, delta time.Duration) time.Time {
	return services.PrayerTimes(s, services.LocalToday(s, day))[name].Add(delta)
}

func keys(rs []ibadahReminder) string {
	var k []string
	for _, r := range rs {
		k = append(k, r.Key)
	}
	return strings.Join(k, ",")
}

func TestPrayerReminderAtTimeAndLead(t *testing.T) {
	s := jakartaSetting()
	s.PrayerReminder = true
	day := time.Date(2026, 12, 9, 10, 0, 0, 0, wib) // Rabu
	dz := at(s, day, "dzuhur", 0)
	if got := ibadahReminders(s, dz.Add(30*time.Second)); keys(got) != "prayer:dzuhur" || !strings.Contains(got[0].Body, dz.Format("15:04")+" WIB") {
		t.Fatalf("tepat waktu: %+v", got)
	}
	if got := ibadahReminders(s, dz.Add(time.Minute)); len(got) != 0 {
		t.Fatalf("menit berikutnya tidak boleh mengirim: %+v", got)
	}
	s.PrayerLeadMinutes = 10
	if got := ibadahReminders(s, dz.Add(-10*time.Minute)); keys(got) != "prayer:dzuhur" || !strings.HasPrefix(got[0].Title, "10 menit lagi") {
		t.Fatalf("pengingat lebih awal: %+v", got)
	}
	s.PrayerReminder = false
	if got := ibadahReminders(s, dz.Add(-10*time.Minute)); len(got) != 0 {
		t.Fatalf("nonaktif tetap mengirim: %+v", got)
	}
}

func TestFridayLabelAndReminder(t *testing.T) {
	s := jakartaSetting()
	s.PrayerReminder, s.FridayReminder = true, true
	friday := time.Date(2026, 12, 11, 6, 30, 0, 0, wib)
	if got := ibadahReminders(s, friday); keys(got) != "friday" {
		t.Fatalf("Jumat 06:30: %+v", got)
	}
	if got := ibadahReminders(s, at(s, friday, "dzuhur", 0)); len(got) != 1 || got[0].Title != "Waktu sholat Jumat" {
		t.Fatalf("dzuhur hari Jumat: %+v", got)
	}
	if got := ibadahReminders(s, time.Date(2026, 12, 10, 6, 30, 0, 0, wib)); len(got) != 0 {
		t.Fatalf("Kamis bukan Jumat: %+v", got)
	}
}

func TestDzikirReminders(t *testing.T) {
	s := jakartaSetting()
	s.DzikirReminder = true
	day := time.Date(2026, 12, 9, 0, 0, 0, 0, wib)
	if got := ibadahReminders(s, at(s, day, "subuh", 20*time.Minute)); keys(got) != "dzikir:pagi" {
		t.Fatalf("dzikir pagi: %+v", got)
	}
	if got := ibadahReminders(s, at(s, day, "ashar", 20*time.Minute)); keys(got) != "dzikir:petang" {
		t.Fatalf("dzikir petang: %+v", got)
	}
}

func TestFastingReminders(t *testing.T) {
	s := jakartaSetting()
	s.FastingReminder = true
	// Rabu malam → besok Kamis.
	if got := ibadahReminders(s, time.Date(2026, 12, 9, 20, 0, 0, 0, wib)); keys(got) != "fasting:eve" || got[0].Title != "Besok Puasa Kamis" {
		t.Fatalf("malam Kamis: %+v", got)
	}
	// Selasa malam → besok Rabu, tidak ada anjuran.
	if got := ibadahReminders(s, time.Date(2026, 12, 8, 20, 0, 0, 0, wib)); len(got) != 0 {
		t.Fatalf("malam Rabu: %+v", got)
	}
	// 28 Feb 2025 malam → besok 1 Ramadhan 1446.
	if got := ibadahReminders(s, time.Date(2025, 2, 28, 20, 0, 0, 0, wib)); keys(got) != "fasting:eve" || !strings.Contains(got[0].Title, "Ramadhan") {
		t.Fatalf("malam 1 Ramadhan: %+v", got)
	}
	// Ramadhan: tidak ada pengingat malam berulang, tetapi ada sahur 60 menit sebelum imsak.
	ramadhan := time.Date(2025, 3, 5, 0, 0, 0, 0, wib)
	if got := ibadahReminders(s, time.Date(2025, 3, 5, 20, 0, 0, 0, wib)); len(got) != 0 {
		t.Fatalf("malam Ramadhan: %+v", got)
	}
	if got := ibadahReminders(s, at(s, ramadhan, "imsak", -time.Hour)); keys(got) != "fasting:sahur" {
		t.Fatalf("sahur: %+v", got)
	}
}

func TestOtherZoneUsesLocalClock(t *testing.T) {
	s := models.IbadahSetting{FamilyID: uuid.New(), City: "Makassar", Latitude: -5.1477, Longitude: 119.4327, Timezone: "Asia/Makassar", FridayReminder: true}
	// 06:30 WITA = 05:30 WIB.
	if got := ibadahReminders(s, time.Date(2026, 12, 11, 5, 30, 0, 0, wib)); keys(got) != "friday" {
		t.Fatalf("WITA: %+v", got)
	}
}

func TestMarkSentDedupesPerDay(t *testing.T) {
	n := &IbadahNotifier{sent: map[string]string{}}
	s := jakartaSetting()
	now := time.Date(2026, 12, 9, 12, 0, 0, 0, wib)
	if !n.markSent(s, "prayer:dzuhur", now) || n.markSent(s, "prayer:dzuhur", now.Add(30*time.Second)) {
		t.Fatal("harus terkirim sekali per hari")
	}
	if !n.markSent(s, "prayer:dzuhur", now.AddDate(0, 0, 1)) {
		t.Fatal("hari berikutnya harus terkirim lagi")
	}
}
